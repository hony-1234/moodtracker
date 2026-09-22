const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const device = process.argv[2] || 'tablet';
const width = parseInt(process.argv[3] || '820', 10);
const height = parseInt(process.argv[4] || '1180', 10);
const isMobile = process.argv[5] === 'true';

const port = 9600 + Math.floor(Math.random() * 300);
const userDataDir = path.join(os.tmpdir(), `c_clean_${device}_${Date.now()}`);
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

console.log(`Starting capture for ${device} (${width}x${height}, isMobile=${isMobile}) on port ${port}...`);

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  '--remote-allow-origins=*',
  '--disable-gpu',
  '--no-first-run',
  `--window-size=${Math.max(width, 1280)},${Math.max(height, 800)}`,
  `--user-data-dir=${userDataDir}`,
  'http://127.0.0.1:5173/'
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
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 250));
    tab = await getTab();
    if (tab) break;
  }
  if (!tab) throw new Error('Could not connect to Chrome debugging port');

  const ws = new globalThis.WebSocket(tab.webSocketDebuggerUrl);
  let id = 1;
  const pending = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data.toString());
    if (m.id && pending.has(m.id)) {
      const cb = pending.get(m.id);
      pending.delete(m.id);
      cb(m.result);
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
    deviceScaleFactor: 1,
    mobile: isMobile
  });

  console.log('Waiting for App to mount (detecting student-portal-btn)...');
  let ready = false;
  for (let i = 0; i < 50; i++) {
    const res = await send('Runtime.evaluate', {
      expression: `(() => {
        const btn = document.querySelector('[data-role="student-portal-btn"]');
        return Boolean(btn);
      })()`,
      returnByValue: true
    });
    if (res && res.result && res.result.value) {
      ready = true;
      console.log(`DOM ready at attempt ${i}!`);
      break;
    }
    await new Promise(r => setTimeout(r, 500));
  }

  console.log('Waiting for images to complete loading...');
  await send('Runtime.evaluate', {
    expression: `(async () => {
      const imgs = Array.from(document.images);
      await Promise.all(imgs.map(img => {
        if (img.complete && img.naturalHeight !== 0) return Promise.resolve();
        return new Promise(r => {
          img.onload = () => r();
          img.onerror = () => r();
          setTimeout(r, 4000);
        });
      }));
    })()`,
    awaitPromise: true
  });
  await new Promise(r => setTimeout(r, 1000));

  // 1. Landing
  console.log('Taking landing screenshot...');
  let shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${device}_verified_1_landing.png`), Buffer.from(shot.data, 'base64'));
  console.log(`Saved ${device}_verified_1_landing.png`);

  // 2. Click Student Portal
  console.log('Clicking student portal button...');
  await send('Runtime.evaluate', {
    expression: `(() => {
      const btn = document.querySelector('[data-role="student-portal-btn"]');
      if (btn) btn.click();
    })()`
  });

  // 3. Gate sequence (1.8s for doors to swing open)
  await new Promise(r => setTimeout(r, 1800));
  await send('Runtime.evaluate', {
    expression: `(async () => {
      const imgs = Array.from(document.images);
      await Promise.all(imgs.map(img => {
        if (img.complete && img.naturalHeight !== 0) return Promise.resolve();
        return new Promise(r => {
          img.onload = () => r();
          img.onerror = () => r();
          setTimeout(r, 3000);
        });
      }));
    })()`,
    awaitPromise: true
  });
  console.log('Taking gate screenshot...');
  shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${device}_verified_2_gate.png`), Buffer.from(shot.data, 'base64'));
  console.log(`Saved ${device}_verified_2_gate.png`);

  // 4. Map Login Hub
  console.log('Waiting for login hub map to mount...');
  await new Promise(r => setTimeout(r, 2600));
  await send('Runtime.evaluate', {
    expression: `(async () => {
      const imgs = Array.from(document.images);
      await Promise.all(imgs.map(img => {
        if (img.complete && img.naturalHeight !== 0) return Promise.resolve();
        return new Promise(r => {
          img.onload = () => r();
          img.onerror = () => r();
          setTimeout(r, 3000);
        });
      }));
    })()`,
    awaitPromise: true
  });
  console.log('Taking map login screenshot...');
  shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${device}_verified_3_map_login.png`), Buffer.from(shot.data, 'base64'));
  console.log(`Saved ${device}_verified_3_map_login.png`);

  ws.close();
  chrome.kill();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
  console.log(`Done capturing ${device}!`);
  process.exit(0);
})().catch(e => {
  console.error(e);
  chrome.kill();
  process.exit(1);
});
