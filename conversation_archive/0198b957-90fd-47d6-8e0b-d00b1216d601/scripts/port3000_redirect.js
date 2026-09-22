const http = require('http');

const server = http.createServer((req, res) => {
  // Instruct Chrome to purge all caches, storage, and service workers registered on port 3000
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Clear-Site-Data': '"cache", "storage"',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
  });

  res.end(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>正在轉移至全新連接埠...</title>
  <script>
    // Force unregister all legacy service workers and clear cache
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(function(regs) {
        regs.forEach(function(r) { r.unregister(); });
      });
    }
    if ('caches' in window) {
      caches.keys().then(function(keys) {
        keys.forEach(function(k) { caches.delete(k); });
      });
    }
    localStorage.clear();
    sessionStorage.clear();
    // Redirect to port 5173
    window.location.replace('http://' + window.location.hostname + ':5173/');
  </script>
</head>
<body style="font-family:system-ui, sans-serif; display:flex; flex-direction:column; align-items:center; justify-content:center; height:80vh; text-align:center;">
  <div style="font-size:32px; margin-bottom:12px;">🌱</div>
  <h2 style="color:#1e293b;">已成功清除舊版暫存！</h2>
  <p style="color:#64748b;">正在自動為您跳轉至全新連接埠 <a href="http://localhost:5173/" style="color:#4f46e5; font-weight:bold;">http://localhost:5173/</a> ...</p>
</body>
</html>`);
});

server.listen(3000, '0.0.0.0', () => {
  console.log('Port 3000 redirect and SW-cleanup server running on http://0.0.0.0:3000');
});
