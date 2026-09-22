const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = path.join(os.tmpdir(), 'chrome_tbl_' + Date.now());
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';
const port = 9911;

const chrome = spawn(chromePath, [
  '--headless=new',
  '--remote-debugging-port=' + port,
  '--disable-gpu',
  '--no-first-run',
  '--window-size=820,1180',
  '--user-data-dir=' + userDataDir,
  'http://localhost:5173/'
]);

function getTab() {
  return new Promise((res) => {
    http.get('http://127.0.0.1:' + port + '/json', (r) => {
      let d = '';
      r.on('data', c => d += c);
      r.on('end', () => {
        try { res(JSON.parse(d).find(t => t.type === 'page')); } catch (e) { res(null); }
      });
    }).on('error', () => res(null));
  });
}

(async () => {
  await new Promise(r => setTimeout(r, 2000));
  const tab = await getTab();
  const ws = new globalThis.WebSocket(tab.webSocketDebuggerUrl);
  let id = 1;
  const pending = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m.result);
      pending.delete(m.id);
    }
  };
  await new Promise(r => ws.onopen = r);
  const send = (method, params = {}) => new Promise(res => {
    const curId = id++;
    pending.set(curId, res);
    ws.send(JSON.stringify({ id: curId, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 820,
    height: 1180,
    deviceScaleFactor: 2,
    mobile: false
  });

  await new Promise(r => setTimeout(r, 1200));

  // 1. Landing
  let shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'tablet_verified_1_landing.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved tablet_verified_1_landing.png');

  // 2. Click Student Portal
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('[data-role="student-portal-btn"]');
        if (btn) btn.click();
      })()
    `
  });

  // 3. Gate sequence
  await new Promise(r => setTimeout(r, 1000));
  shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'tablet_verified_2_gate.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved tablet_verified_2_gate.png');

  // 4. Map Login
  await new Promise(r => setTimeout(r, 2200));
  shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'tablet_verified_3_map_login.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved tablet_verified_3_map_login.png');

  // ================= DESKTOP (1440x900) =================
  console.log('\n--- Switching to Desktop Viewport (1440x900) ---');
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const homeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && (b.textContent.includes('校門') || b.textContent.includes('返回首頁')));
        if (homeBtn) homeBtn.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 600));

  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 2,
    mobile: false
  });
  await new Promise(r => setTimeout(r, 800));

  // Desktop Landing
  shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'desktop_verified_1_landing.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved desktop_verified_1_landing.png');

  // Desktop Gate Sequence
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
  fs.writeFileSync(path.join(artifactDir, 'desktop_verified_2_gate.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved desktop_verified_2_gate.png');

  // Desktop Map Login
  await new Promise(r => setTimeout(r, 2200));
  shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'desktop_verified_3_map_login.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved desktop_verified_3_map_login.png');

  ws.close();
  chrome.kill();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
  process.exit(0);
})().catch(console.error);
