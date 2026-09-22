const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = path.join(os.tmpdir(), 'chrome_tbl_clean_' + Date.now());
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';
const port = 9933;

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
  let tab = null;
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 400));
    tab = await getTab();
    if (tab) break;
  }
  if (!tab) {
    console.error('No tab');
    chrome.kill();
    return;
  }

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

  // Wait for React to mount and assets to load
  await new Promise(r => setTimeout(r, 2000));

  let shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'tablet_verified_1_landing.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved tablet_verified_1_landing.png');

  // Click Student Portal
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('[data-role="student-portal-btn"]');
        if (btn) btn.click();
      })()
    `
  });

  // Wait 1200ms for gate opening
  await new Promise(r => setTimeout(r, 1200));
  shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'tablet_verified_2_gate.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved tablet_verified_2_gate.png');

  // Wait for map login
  await new Promise(r => setTimeout(r, 2500));
  shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'tablet_verified_3_map_login.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved tablet_verified_3_map_login.png');

  ws.close();
  chrome.kill();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
  process.exit(0);
})().catch(err => {
  console.error(err);
  chrome.kill();
  process.exit(1);
});
