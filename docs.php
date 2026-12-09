<?php require __DIR__.'/config/bootstrap.php'; layout_start('API documentation'); ?>
<section class="card"><h2>Overview</h2><p>Use the endpoint below to test authorized UPI identifier verification. The bundled resolver is sandbox-only and contains fictional fixtures.</p><p><b>Base URL:</b> <code><?=e(rtrim($config['app']['base_url'],'/'))?></code></p><p><b>Endpoint:</b> <code>GET /api/upi</code></p></section>
<section class="card"><h2>Parameters</h2><table><tr><th>Name</th><th>Type</th><th>Required</th><th>Example</th></tr><tr><td>key</td><td>string</td><td>Yes</td><td>your_api_key</td></tr><tr><td>upi_id</td><td>string</td><td>Yes</td><td>demo@upi</td></tr></table></section>
<section class="card"><h2>cURL</h2><pre>curl -G "https://example.com/api/upi" \\
  --data-urlencode "key=YOUR_KEY" \\
  --data-urlencode "upi_id=demo@upi"</pre><button onclick="copyText(this.previousElementSibling.textContent)">Copy</button></section>
<section class="card"><h2>PHP (cURL)</h2><pre>$ch = curl_init("https://example.com/api/upi?key=YOUR_KEY&amp;upi_id=demo%40upi");
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
echo $response;</pre><button onclick="copyText(this.previousElementSibling.textContent)">Copy</button></section>
<section class="card"><h2>PHP (file_get_contents)</h2><pre>$url = "https://example.com/api/upi?key=YOUR_KEY&amp;upi_id=demo%40upi";
echo file_get_contents($url);</pre><button onclick="copyText(this.previousElementSibling.textContent)">Copy</button></section>
<section class="card"><h2>JavaScript</h2><pre>const url = new URL("https://example.com/api/upi");
url.search = new URLSearchParams({key: "YOUR_KEY", upi_id: "demo@upi"});
const response = await fetch(url);
console.log(response.status, await response.json());</pre><button onclick="copyText(this.previousElementSibling.textContent)">Copy</button></section>
<section class="card"><h2>Python</h2><pre>import requests
r = requests.get("https://example.com/api/upi",
    params={"key": "YOUR_KEY", "upi_id": "demo@upi"}, timeout=10)
print(r.status_code, r.json())</pre><button onclick="copyText(this.previousElementSibling.textContent)">Copy</button></section>
<section class="card"><h2>Example responses</h2><pre>200 OK
{"ok":true,"data":{"verified":true,"display_name":"Demo Merchant","account_type":"merchant","source":"sandbox"}}

400 Bad Request: {"ok":false,"error":"invalid_upi_format"}
401 Unauthorized: {"ok":false,"error":"invalid_api_key"}
403 Forbidden: {"ok":false,"error":"key_disabled"}
429 Too Many Requests: {"ok":false,"error":"quota_exceeded"}</pre></section>
<?php layout_end(); ?>
