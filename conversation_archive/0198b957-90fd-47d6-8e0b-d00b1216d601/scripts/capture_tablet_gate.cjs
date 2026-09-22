const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = path.join(os.tmpdir(), 'chrome_dbg_tab_' + Date.now());
const port = 9566;

const chrome = spawn(chromePath, [
  '--headless=new',
  '--remote-debugging-port=' + port,
  '--remote-allow-origins=*',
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
    width: 820,
    height: 1180,
    deviceScaleFactor: 2,
    mobile: false
  });

  await new Promise(r => setTimeout(r, 1000));

  // 1. Tablet Landing
  let shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/Users/Jerry/.gemini/antigravity/brain/0198b957-90fd-47d6-8e0b-d00b1216d601/verified_tablet_1_landing.png', Buffer.from(shot.data, 'base64'));
  console.log('Saved verified_tablet_1_landing.png');
  
  // Click student portal
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('[data-role="student-portal-btn"]');
        if (btn) btn.click();
      })()
    `
  });

  // Wait 1.0s
  await new Promise(r => setTimeout(r, 1000));

  const domInfo = await send('Runtime.evaluate', {
    expression: `(() => {
      const imgs = Array.from(document.querySelectorAll('img')).map(img => ({
        src: img.src.slice(-50),
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        rect: {
          top: img.getBoundingClientRect().top,
          left: img.getBoundingClientRect().left,
          width: img.getBoundingClientRect().width,
          height: img.getBoundingClientRect().height
        }
      }));

      return { imgs, w: window.innerWidth, h: window.innerHeight };
    })()`,
    returnByValue: true
  });

  console.log('Tablet DOM Info:', JSON.stringify(domInfo.result.value, null, 2));

  shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/Users/Jerry/.gemini/antigravity/brain/0198b957-90fd-47d6-8e0b-d00b1216d601/verified_tablet_2_gate.png', Buffer.from(shot.data, 'base64'));
  console.log('Saved verified_tablet_2_gate.png');

  // Wait 2.2s for Map Login
  await new Promise(r => setTimeout(r, 2200));
  shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/Users/Jerry/.gemini/antigravity/brain/0198b957-90fd-47d6-8e0b-d00b1216d601/verified_tablet_3_map_login.png', Buffer.from(shot.data, 'base64'));
  console.log('Saved verified_tablet_3_map_login.png');

  ws.close();
  chrome.kill();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
  process.exit(0);
})().catch(console.error);
