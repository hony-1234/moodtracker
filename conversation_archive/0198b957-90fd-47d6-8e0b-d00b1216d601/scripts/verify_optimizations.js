const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9225;
const USER_DATA = path.join(__dirname, 'chrome_verify_profile_direct');

async function getPageWsUrl() {
  for (let i = 0; i < 20; i++) {
    try {
      const data = await new Promise((resolve, reject) => {
        http.get(`http://127.0.0.1:${PORT}/json/list`, res => {
          let body = '';
          res.on('data', chunk => body += chunk);
          res.on('end', () => resolve(JSON.parse(body)));
        }).on('error', reject);
      });
      if (data && data.length > 0 && data[0].webSocketDebuggerUrl) {
        return data[0].webSocketDebuggerUrl;
      }
    } catch {
      await new Promise(r => setTimeout(r, 400));
    }
  }
  throw new Error("Could not connect to Chrome page");
}

async function run() {
  console.log("Launching Chrome...");
  const chrome = spawn(CHROME_PATH, [
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${USER_DATA}`,
    '--no-first-run',
    '--headless=new',
    '--disable-gpu',
    '--window-size=1280,800',
    'about:blank'
  ]);

  try {
    const wsUrl = await getPageWsUrl();
    console.log("Connected directly to page CDP:", wsUrl);

    const ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    let msgId = 1;
    const callbacks = new Map();
    const networkResponses = [];

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && callbacks.has(msg.id)) {
        const { resolve, reject } = callbacks.get(msg.id);
        callbacks.delete(msg.id);
        if (msg.error) reject(msg.error);
        else resolve(msg.result);
      } else if (msg.method === 'Network.responseReceived') {
        networkResponses.push({
          url: msg.params.response.url,
          mimeType: msg.params.response.mimeType,
          status: msg.params.response.status
        });
      }
    };

    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const id = msgId++;
        callbacks.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    await send('Page.enable');
    await send('Network.enable');
    await send('Runtime.enable');

    console.log("Navigating to http://localhost:5173/...");
    const navStart = Date.now();
    await send('Page.navigate', { url: 'http://localhost:5173/' });

    // Wait 4 seconds for full load and animations
    await new Promise(r => setTimeout(r, 4000));
    console.log("Landing page rendered in", Date.now() - navStart, "ms");

    // Capture screenshot of Landing Page
    const screenshot = await send('Page.captureScreenshot', { format: 'png' });
    const landingShotPath = path.join(__dirname, 'verified_landing.png');
    fs.writeFileSync(landingShotPath, Buffer.from(screenshot.data, 'base64'));
    console.log("Saved landing screenshot to:", landingShotPath);

    // Inspect network requests
    const imageRequests = networkResponses.filter(r => r.mimeType && r.mimeType.includes('image'));
    console.log("\nImage Assets loaded on initial Landing:");
    imageRequests.forEach(r => {
      const name = r.url.split('/').pop().split('?')[0];
      console.log(` - ${name} (${r.mimeType}, status: ${r.status})`);
    });

    const webpLoaded = imageRequests.some(r => r.url.includes('.webp'));
    console.log(`\nWebP assets utilized on Landing: ${webpLoaded ? 'YES ✓' : 'NO'}`);

    const bgmLoaded = networkResponses.some(r => r.url.includes('bgm.mp3'));
    console.log(`BGM 4MB auto-downloaded on initial load: ${bgmLoaded ? 'YES (eager - bad)' : 'NO (properly deferred) ✓'}`);

    // Check js chunks loaded
    const jsRequests = networkResponses.filter(r => r.url.includes('.js') || r.url.includes('.tsx'));
    const chartsLoaded = jsRequests.some(r => r.url.includes('recharts') || r.url.includes('vendor-charts'));
    console.log(`Heavy charts library downloaded on landing: ${chartsLoaded ? 'YES (un-split)' : 'NO (properly split & lazy) ✓'}`);

    // Test transition to Student Portal
    console.log("\nSimulating click on Student Portal button...");
    await send('Runtime.evaluate', {
      expression: `document.querySelector('[data-role="student-portal-btn"]')?.click();`
    });

    await new Promise(r => setTimeout(r, 2000));

    // Capture Student Gate / Map screenshot
    const gateScreenshot = await send('Page.captureScreenshot', { format: 'png' });
    const gateShotPath = path.join(__dirname, 'verified_student_gate.png');
    fs.writeFileSync(gateShotPath, Buffer.from(gateScreenshot.data, 'base64'));
    console.log("Saved student portal screenshot to:", gateShotPath);

    console.log("\nOptimization verification complete!");
  } finally {
    chrome.kill();
  }
}

run().catch(err => {
  console.error("Verification failed:", err);
  process.exit(1);
});
