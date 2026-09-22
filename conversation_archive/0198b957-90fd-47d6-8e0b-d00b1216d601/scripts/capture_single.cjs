const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const name = process.argv[2] || 'desktop';
const width = parseInt(process.argv[3] || '1440', 10);
const height = parseInt(process.argv[4] || '900', 10);
const port = 9500 + Math.floor(Math.random() * 400);
const userDataDir = path.join(os.tmpdir(), `c_shot_${name}_${Date.now()}`);
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  '--remote-allow-origins=*',
  '--disable-gpu',
  '--no-first-run',
  `--window-size=${width},${height}`,
  `--user-data-dir=${userDataDir}`,
  'http://localhost:5173/'
]);

function getTab() {
  return new Promise((res) => {
    http.get(`http://127.0.0.1:${port}/json`, (r) => {
      let d = '';
      r.on('data', c => d += c);
      r.on('end', () => {
        try {
          const list = JSON.parse(d);
          res(list.find(t => t.type === 'page'));
        } catch (e) {
          res(null);
        }
      });
    }).on('error', () => res(null));
  });
}

(async () => {
  let tab = null;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 200));
    tab = await getTab();
    if (tab) break;
  }
  if (!tab) throw new Error('No tab');

  const ws = new globalThis.WebSocket(tab.webSocketDebuggerUrl);
  let id = 1;
  const pending = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const cb = pending.get(m.id);
      pending.delete(m.id);
      cb(m.result);
    }
  };
  await new Promise(r => ws.onopen = r);

  const send = (method, params = {}) => new Promise((res) => {
    const curId = id++;
    pending.set(curId, res);
    ws.send(JSON.stringify({ id: curId, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 2,
    mobile: width < 1000
  });

  // Wait 1.8s for initial render and styles
  await new Promise(r => setTimeout(r, 1800));

  // 1. Landing
  let shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${name}_verified_1_landing.png`), Buffer.from(shot.data, 'base64'));
  console.log(`Saved ${name}_verified_1_landing.png`);

  // 2. Click Student Portal
  await send('Runtime.evaluate', {
    expression: `(() => {
      const btn = document.querySelector('[data-role="student-portal-btn"]');
      if (btn) btn.click();
    })()`
  });

  // 3. Gate sequence (1.2s)
  await new Promise(r => setTimeout(r, 1200));
  shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${name}_verified_2_gate.png`), Buffer.from(shot.data, 'base64'));
  console.log(`Saved ${name}_verified_2_gate.png`);

  // 4. Map Login Hub (2.4s)
  await new Promise(r => setTimeout(r, 2400));
  shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${name}_verified_3_map_login.png`), Buffer.from(shot.data, 'base64'));
  console.log(`Saved ${name}_verified_3_map_login.png`);

  ws.close();
  chrome.kill();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
  console.log(`Done ${name}!`);
  process.exit(0);
})().catch(e => {
  console.error(e);
  chrome.kill();
  process.exit(1);
});
