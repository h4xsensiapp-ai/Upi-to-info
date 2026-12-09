<?php require __DIR__.'/../config/bootstrap.php'; admin_required();
$stats=[
 'Total Keys'=>(int)$pdo->query("SELECT COUNT(*) FROM api_keys")->fetchColumn(),
 'Active Keys'=>(int)$pdo->query("SELECT COUNT(*) FROM api_keys WHERE status='active'")->fetchColumn(),
 'Requests Today'=>(int)$pdo->query("SELECT COUNT(*) FROM api_logs WHERE DATE(created_at)=CURDATE()")->fetchColumn(),
 'Total Requests'=>(int)$pdo->query("SELECT COUNT(*) FROM api_logs")->fetchColumn(),
 'Error Rate'=>(int)$pdo->query("SELECT COUNT(*) FROM api_logs WHERE status_code>=400")->fetchColumn()
];
layout_start('Admin overview'); ?><div class="grid three"><?php foreach($stats as $k=>$v):?><div class="card"><p class="muted"><?=e($k)?></p><h2><?=$v?></h2></div><?php endforeach;?></div><div class="grid three"><a class="card" href="logs.php"><h3>Overview &amp; Logs</h3><p>Review requests and failures.</p></a><a class="card" href="keys.php"><h3>API Keys &amp; Access</h3><p>Create keys and configure quotas.</p></a><a class="card" href="settings.php"><h3>API &amp; System Config</h3><p>Manage maintenance and CORS.</p></a></div><p><a href="logout.php">Sign out</a></p><?php layout_end(); ?>
