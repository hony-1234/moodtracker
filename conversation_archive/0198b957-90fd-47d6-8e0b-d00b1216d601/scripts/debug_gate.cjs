const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const deviceName = process.argv[2] || 'tablet';
const width = parseInt(process.argv[3] || '820', 10);
const height = parseInt(process.argv[4] || '1180', 10);
const isMobile = process.argv[5] === 'true';

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const port = 9100 + Math.floor(Math.random() * 800);
const userDataDir = path.join(os.tmpdir(), 'chrome_dbg_' + Math.floor(Math.random() * 1000000));
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

const chrome = spawn(chromePath, [
  '--headless=new',
  '--remote-debugging-port=' + port,
  '--disable-gpu',
  '--no-first-run',
  '--window-size=' + Math.max(width, 1280) + ',' + Math.max(height, 900),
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
  for (let i = 0; i < 25; i++) {
    await new Promise(r => setTimeout(r, 250));
    tab = await getTab();
    if (tab) break;
  }
  if (!tab) {
    console.error('No tab found!');
    chrome.kill();
    process.exit(1);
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
    width,
    height,
    deviceScaleFactor: 2,
    mobile: isMobile
  });

  // 1. Landing - wait until student-portal-btn exists
  console.log('Waiting for DOM readiness...');
  for (let i = 0; i < 40; i++) {
    const ready = await send('Runtime.evaluate', {
      expression: `(() => {
        const btn = document.querySelector('[data-role="student-portal-btn"]');
        return Boolean(btn);
      })()`,
      returnByValue: true
    });
    if (ready && ready.result && ready.result.value) {
      console.log('DOM ready!');
      break;
    }
    await new Promise(r => setTimeout(r, 200));
  }
  await new Promise(r => setTimeout(r, 800));

  let shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  fs.writeFileSync(path.join(artifactDir, `${deviceName}_verified_1_landing.png`), Buffer.from(shot.data, 'base64'));
  console.log(`Saved ${deviceName}_verified_1_landing.png`);

  // 2. Click Student Portal
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('[data-role="student-portal-btn"]');
        if (btn) btn.click();
      })()
    `
  });

  // 3. Gate sequence (550ms run + 650ms gate swing)
  await new Promise(r => setTimeout(r, 1200));
  shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  fs.writeFileSync(path.join(artifactDir, `${deviceName}_verified_2_gate.png`), Buffer.from(shot.data, 'base64'));
  console.log(`Saved ${deviceName}_verified_2_gate.png`);

  // 4. Map Login Hub
  for (let i = 0; i < 30; i++) {
    const mapReady = await send('Runtime.evaluate', {
      expression: `(() => {
        return Boolean(document.body.innerText.includes('GCCPS') || document.body.innerText.includes('心情空間'));
      })()`,
      returnByValue: true
    });
    if (mapReady && mapReady.result && mapReady.result.value) {
      break;
    }
    await new Promise(r => setTimeout(r, 200));
  }
  await new Promise(r => setTimeout(r, 800));
  shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  fs.writeFileSync(path.join(artifactDir, `${deviceName}_verified_3_map_login.png`), Buffer.from(shot.data, 'base64'));
  console.log(`Saved ${deviceName}_verified_3_map_login.png`);

  ws.close();
  chrome.kill();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
  console.log(`Finished ${deviceName}!`);
  process.exit(0);
})().catch(err => {
  console.error(err);
  chrome.kill();
  process.exit(1);
});
