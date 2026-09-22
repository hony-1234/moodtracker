const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\cprofile';
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';
const port = 9977;

const chrome = spawn(chromePath, [
  '--headless=new',
  '--remote-debugging-port=' + port,
  '--remote-allow-origins=*',
  '--disable-gpu',
  '--no-first-run',
  '--no-default-browser-check',
  '--window-size=820,1180',
  '--user-data-dir=' + userDataDir,
  'http://localhost:5173/'
]);

let wsUrl = null;

chrome.stderr.on('data', (d) => {
  const str = d.toString();
  const match = str.match(/DevTools listening on (ws:\/\/[^\s]+)/);
  if (match) {
    wsUrl = match[1];
    runTests(wsUrl);
  }
});

async function runTests(browserWsUrl) {
  console.log('Connected to browser ws:', browserWsUrl);
  const ws = new globalThis.WebSocket(browserWsUrl);
  let id = 1;
  const pending = new Map();
  ws.onmessage = (e) => {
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

  // Get pages
  const targets = await send('Target.getTargets');
  const pageTarget = targets.targetInfos.find(t => t.type === 'page');
  const session = await send('Target.attachToTarget', { targetId: pageTarget.targetId, flatten: true });
  const sessionId = session.sessionId;

  const sendSession = (method, params = {}) => new Promise(res => {
    const curId = id++;
    pending.set(curId, res);
    ws.send(JSON.stringify({ id: curId, sessionId, method, params }));
  });

  await sendSession('Page.enable');
  await sendSession('Runtime.enable');

  // Set Tablet
  await sendSession('Emulation.setDeviceMetricsOverride', {
    width: 820,
    height: 1180,
    deviceScaleFactor: 2,
    mobile: false
  });

  await new Promise(r => setTimeout(r, 2000));
  let shot = await sendSession('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'tablet_verified_1_landing.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved tablet_verified_1_landing.png');

  // Click Student Portal
  await sendSession('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('[data-role="student-portal-btn"]');
        if (btn) btn.click();
      })()
    `
  });

  await new Promise(r => setTimeout(r, 1200));
  shot = await sendSession('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'tablet_verified_2_gate.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved tablet_verified_2_gate.png');

  await new Promise(r => setTimeout(r, 2200));
  shot = await sendSession('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'tablet_verified_3_map_login.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved tablet_verified_3_map_login.png');

  // Switch to Desktop
  console.log('Switching to desktop');
  await sendSession('Runtime.evaluate', {
    expression: `
      (() => {
        const homeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && (b.textContent.includes('校門') || b.textContent.includes('返回首頁')));
        if (homeBtn) homeBtn.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 500));

  await sendSession('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 2,
    mobile: false
  });
  await new Promise(r => setTimeout(r, 800));

  shot = await sendSession('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'desktop_verified_1_landing.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved desktop_verified_1_landing.png');

  await sendSession('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('[data-role="student-portal-btn"]');
        if (btn) btn.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1200));
  shot = await sendSession('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'desktop_verified_2_gate.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved desktop_verified_2_gate.png');

  await new Promise(r => setTimeout(r, 2200));
  shot = await sendSession('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'desktop_verified_3_map_login.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved desktop_verified_3_map_login.png');

  ws.close();
  chrome.kill();
  console.log('ALL DONE SUCCESS!');
  process.exit(0);
}
