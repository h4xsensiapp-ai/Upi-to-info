<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../config/Resolver.php';

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = array_filter(array_map('trim', explode(',', setting($pdo,'cors_origins',''))));
if ($origin && (in_array('*',$allowed,true) || in_array($origin,$allowed,true))) header("Access-Control-Allow-Origin: ".$origin);
header('Vary: Origin');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD']==='OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD']!=='GET') json_response(['ok'=>false,'error'=>'method_not_allowed'],405);
if (setting($pdo,'maintenance_mode','0')==='1') json_response(['ok'=>false,'error'=>'maintenance'],503);

$key = trim($_GET['key'] ?? '');
$upi = strtolower(trim($_GET['upi_id'] ?? ''));
if ($key==='' || $upi==='') json_response(['ok'=>false,'error'=>'missing_parameters','required'=>['key','upi_id']],400);
if (!preg_match('/^[a-zA-Z0-9._-]{2,100}@[a-zA-Z0-9.-]{2,60}$/',$upi)) json_response(['ok'=>false,'error'=>'invalid_upi_format'],400);

$start = microtime(true);
$q=$pdo->prepare("SELECT * FROM api_keys WHERE api_key_hash=? LIMIT 1");
$q->execute([hash('sha256',$key)]); $apiKey=$q->fetch();
if (!$apiKey) json_response(['ok'=>false,'error'=>'invalid_api_key'],401);
if ($apiKey['status']!=='active') json_response(['ok'=>false,'error'=>'key_disabled'],403);
if ($apiKey['expires_at'] && strtotime($apiKey['expires_at']) < time()) json_response(['ok'=>false,'error'=>'key_expired'],403);

$ip=client_ip(); $host=parse_url($_SERVER['HTTP_ORIGIN'] ?? '',PHP_URL_HOST) ?: ($_SERVER['HTTP_HOST'] ?? '');
if ($apiKey['allowed_ip'] && !hash_equals($apiKey['allowed_ip'],$ip)) json_response(['ok'=>false,'error'=>'ip_not_allowed'],403);
if ($apiKey['allowed_domain'] && !hash_equals(strtolower($apiKey['allowed_domain']),strtolower($host))) json_response(['ok'=>false,'error'=>'domain_not_allowed'],403);

// Lock the key row to prevent concurrent requests exceeding quotas.
try {
    $pdo->beginTransaction();
    $lock=$pdo->prepare("SELECT daily_limit,total_limit,daily_used,total_used,daily_reset,status FROM api_keys WHERE id=? FOR UPDATE");
    $lock->execute([$apiKey['id']]); $usage=$lock->fetch();
    if (!$usage || $usage['status']!=='active') { $pdo->rollBack(); json_response(['ok'=>false,'error'=>'key_unavailable'],403); }
    $today=date('Y-m-d');
    $dailyUsed = ($usage['daily_reset']===$today) ? (int)$usage['daily_used'] : 0;
    if (($usage['daily_limit']>0 && $dailyUsed >= $usage['daily_limit']) ||
        ($usage['total_limit']>0 && (int)$usage['total_used'] >= $usage['total_limit'])) {
        $pdo->rollBack(); json_response(['ok'=>false,'error'=>'quota_exceeded'],429);
    }
    $upd=$pdo->prepare("UPDATE api_keys SET daily_used=?, daily_reset=?, total_used=total_used+1 WHERE id=?");
    $upd->execute([$dailyUsed+1,$today,$apiKey['id']]);
    $pdo->commit();
} catch (Throwable $ex) { if($pdo->inTransaction()) $pdo->rollBack(); json_response(['ok'=>false,'error'=>'internal_error'],500); }

try {
    $result=(new Resolver())->lookup($upi);
    $elapsed=(int)round((microtime(true)-$start)*1000);
    $log=$pdo->prepare("INSERT INTO api_logs(api_key_id,upi_id,status_code,ip_address,user_agent,response_time_ms) VALUES(?,?,?,?,?,?)");
    $log->execute([$apiKey['id'],$upi,200,$ip,substr($_SERVER['HTTP_USER_AGENT']??'',0,500),$elapsed]);
    json_response(['ok'=>true,'data'=>$result,'meta'=>['response_time_ms'=>$elapsed,'mode'=>'sandbox']]);
} catch(Throwable $ex) {
    $elapsed=(int)round((microtime(true)-$start)*1000);
    $log=$pdo->prepare("INSERT INTO api_logs(api_key_id,upi_id,status_code,ip_address,user_agent,response_time_ms) VALUES(?,?,?,?,?,?)");
    $log->execute([$apiKey['id'],$upi,500,$ip,substr($_SERVER['HTTP_USER_AGENT']??'',0,500),$elapsed]);
    json_response(['ok'=>false,'error'=>'provider_error'],500);
}
