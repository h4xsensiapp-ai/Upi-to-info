<?php
function e(?string $v): string { return htmlspecialchars($v ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function setting(PDO $pdo, string $key, string $default = ''): string {
    $s=$pdo->prepare("SELECT setting_value FROM settings WHERE setting_key=? LIMIT 1"); $s->execute([$key]);
    $v=$s->fetchColumn(); return $v === false ? $default : (string)$v;
}
function json_response(array $data, int $code=200): never {
    http_response_code($code); header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE); exit;
}
function csrf_token(): string { if (empty($_SESSION['csrf'])) $_SESSION['csrf']=bin2hex(random_bytes(32)); return $_SESSION['csrf']; }
function csrf_check(): void {
    if ($_SERVER['REQUEST_METHOD']==='POST' && !hash_equals($_SESSION['csrf'] ?? '', $_POST['csrf'] ?? '')) {
        http_response_code(419); exit('Invalid CSRF token');
    }
}
function admin_required(): void { if (empty($_SESSION['admin_id'])) { header('Location: login.php'); exit; } }
function client_ip(): string { return substr($_SERVER['REMOTE_ADDR'] ?? '',0,45); }
function layout_start(string $title): void { $inAdmin = str_contains($_SERVER['SCRIPT_NAME'] ?? '', '/admin/'); $p = $inAdmin ? '../' : ''; ?>
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title><?=e($title)?> · H4X DEEP API</title><link rel="stylesheet" href="<?=$p?>assets/style.css"></head><body>
<header class="top"><a class="brand" href="<?=$p?>index.php">H4X DEEP <small>API PORTAL</small></a><span class="online">● API PORTAL</span><button class="menu" onclick="document.body.classList.toggle('nav-open')">☰</button></header>
<div class="shell"><aside class="nav"><a href="<?=$p?>index.php">Home</a><a href="<?=$p?>docs.php">Documentation</a><a href="<?=$p?>admin/index.php">Admin overview</a><a href="<?=$p?>admin/keys.php">API keys</a><a href="<?=$p?>admin/logs.php">Request logs</a><a href="<?=$p?>admin/settings.php">Settings</a></aside><main class="main"><h1><?=e($title)?></h1>
<?php }
function layout_end(): void { ?></main></div><footer>H4X DEEP · Authorized integrations only</footer><script src="../assets/app.js"></script></body></html><?php }
