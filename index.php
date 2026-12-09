<?php require __DIR__.'/config/bootstrap.php';
$total=(int)$pdo->query("SELECT COUNT(*) FROM api_keys")->fetchColumn();
$active=(int)$pdo->query("SELECT COUNT(*) FROM api_keys WHERE status='active'")->fetchColumn();
layout_start('UPI Verification API'); ?>
<section class="hero"><span class="pill">● ONLINE · SANDBOX MODE</span><h2>UPI verification API, built for responsible integrations.</h2><p>Manage access keys, test your integration and review API activity from one simple portal.</p>
<div class="endpoint"><code><?=e(rtrim($config['app']['base_url'],'/'))?>/api/upi?key=YOUR_KEY&amp;upi_id=demo@upi</code><button onclick="copyText(this.previousElementSibling.textContent)">Copy URL</button></div></section>
<div class="grid three">
<a class="card" href="admin/keys.php"><span class="icon">⌘</span><h3>API &amp; Keys</h3><p>Create and manage access keys, quotas and expiry.</p><b><?=$total?> total · <?=$active?> active</b></a>
<a class="card" href="docs.php"><span class="icon">▤</span><h3>Docs &amp; Integration</h3><p>Endpoint reference and ready-to-use code examples.</p><b>View documentation →</b></a>
<a class="card" href="admin/logs.php"><span class="icon">⌁</span><h3>Control &amp; Logs</h3><p>Monitor API requests, errors and system settings.</p><b>Open activity logs →</b></a>
</div>
<section class="card"><h2>Live API tester</h2><p class="muted">Uses sandbox fixtures. Try <code>demo@upi</code> or <code>shop@upi</code>.</p>
<div class="formrow"><input id="testKey" placeholder="Your API key"><input id="testUpi" value="demo@upi" placeholder="name@provider"><button onclick="testApi()">Run test</button></div><pre id="testOutput">Response will appear here…</pre></section>
<?php layout_end(); ?>
