const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

async function testViewport(name, width, height, isMobile) {
  console.log(`\nTesting ${name}: ${width}x${height}`);
  const userDataDir = path.join(os.tmpdir(), `chrome_tb_dt_${name}_` + Date.now());
  const port = 9800 + Math.floor(Math.random() * 100);

  const chrome = spawn(chromePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    '--disable-gpu',
    '--no-first-run',
    `--window-size=${width},${height}`,
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  // Poll until Chrome devtools port is ready
  let pageTab = null;
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 400));
    try {
      const tabs = await new Promise((resolve, reject) => {
        http.get(`http://127.0.0.1:${port}/json`, (res) => {
          let data = '';
          res.on('data', c => data += c);
          res.on('end', () => resolve(JSON.parse(data)));
        }).on('error', reject);
      });
      pageTab = tabs.find(t => t.type === 'page');
      if (pageTab) break;
    } catch (e) {}
  }

  if (!pageTab) {
    console.error(`Could not connect to Chrome for ${name}`);
    chrome.kill();
    return;
  }

  const ws = new globalThis.WebSocket(pageTab.webSocketDebuggerUrl);
  let msgId = 1;
  const pending = new Map();

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(msg.error);
      else resolve(msg.result);
    }
  });

  await new Promise(r => ws.addEventListener('open', r));

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = msgId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 2,
    mobile: isMobile
  });

  // 1. Landing
  await new Promise(r => setTimeout(r, 1200));
  let shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${name}_verified_1_landing.png`), Buffer.from(shot.data, 'base64'));
  console.log(`Saved ${name}_verified_1_landing.png`);

  // 2. Click Student Portal -> Gate sequence
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('[data-role="student-portal-btn"]');
        if (btn) btn.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1000));
  shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${name}_verified_2_gate.png`), Buffer.from(shot.data, 'base64'));
  console.log(`Saved ${name}_verified_2_gate.png`);

  // 3. School map login
  await new Promise(r => setTimeout(r, 2200));
  shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${name}_verified_3_map_login.png`), Buffer.from(shot.data, 'base64'));
  console.log(`Saved ${name}_verified_3_map_login.png`);

  ws.close();
  chrome.kill();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
}

async function main() {
  await testViewport('tablet', 820, 1180, false);
  await testViewport('desktop', 1440, 900, false);
  console.log('All tablet & desktop tests completed!');
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
