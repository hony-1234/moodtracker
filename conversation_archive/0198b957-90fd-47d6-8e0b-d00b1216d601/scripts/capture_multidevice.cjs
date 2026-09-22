const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';
const port = 9188;
const userDataDir = path.join(os.tmpdir(), 'chrome_mdev_' + Date.now());

const chrome = spawn(chromePath, [
  '--headless=new',
  '--remote-debugging-port=' + port,
  '--remote-allow-origins=*',
  '--disable-gpu',
  '--no-first-run',
  '--no-default-browser-check',
  '--window-size=1920,1200',
  '--user-data-dir=' + userDataDir,
  'about:blank'
]);

function getTab() {
  return new Promise((res) => {
    http.get('http://127.0.0.1:' + port + '/json', (r) => {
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

async function run() {
  let tab = null;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 200));
    tab = await getTab();
    if (tab) break;
  }
  if (!tab) {
    console.error('No tab available');
    chrome.kill();
    process.exit(1);
  }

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
  const send = (method, params = {}, timeoutMs = 8000) => new Promise(res => {
    const curId = id++;
    const timer = setTimeout(() => {
      if (pending.has(curId)) {
        pending.delete(curId);
        console.warn(`[WARN] ${method} timed out after ${timeoutMs}ms`);
        res({});
      }
    }, timeoutMs);
    pending.set(curId, (result) => {
      clearTimeout(timer);
      res(result);
    });
    ws.send(JSON.stringify({ id: curId, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');

  const captureDevice = async (name, w, h, isMobile) => {
    console.log(`\n=== Capturing ${name} (${w}x${h}) ===`);
    await send('Emulation.setDeviceMetricsOverride', {
      width: w,
      height: h,
      deviceScaleFactor: 2,
      mobile: isMobile
    });

    await send('Page.navigate', { url: 'http://localhost:5173/' });

    // Wait for student-portal-btn
    for (let i = 0; i < 40; i++) {
      const ready = await send('Runtime.evaluate', {
        expression: `Boolean(document.querySelector('[data-role="student-portal-btn"]'))`,
        returnByValue: true
      });
      if (ready && ready.result && ready.result.value) {
        console.log(`Landing ready for ${name}`);
        break;
      }
      await new Promise(r => setTimeout(r, 200));
    }
    await new Promise(r => setTimeout(r, 1200));

    // 1. Landing
    let shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    if (shot && shot.data) {
      fs.writeFileSync(path.join(artifactDir, `${name}_verified_1_landing.png`), Buffer.from(shot.data, 'base64'));
      console.log(`Saved ${name}_verified_1_landing.png`);
    }

    // 2. Click Student Portal
    await send('Runtime.evaluate', {
      expression: `(() => {
        const btn = document.querySelector('[data-role="student-portal-btn"]');
        if (btn) btn.click();
      })()`
    });

    // 3. Gate sequence
    await new Promise(r => setTimeout(r, 1200));
    shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    if (shot && shot.data) {
      fs.writeFileSync(path.join(artifactDir, `${name}_verified_2_gate.png`), Buffer.from(shot.data, 'base64'));
      console.log(`Saved ${name}_verified_2_gate.png`);
    }

    // 4. Map Login Hub
    for (let i = 0; i < 30; i++) {
      const mapReady = await send('Runtime.evaluate', {
        expression: `Boolean(document.body.innerText.includes('GCCPS') || document.body.innerText.includes('心情空間'))`,
        returnByValue: true
      });
      if (mapReady && mapReady.result && mapReady.result.value) break;
      await new Promise(r => setTimeout(r, 200));
    }
    await new Promise(r => setTimeout(r, 1000));
    shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    if (shot && shot.data) {
      fs.writeFileSync(path.join(artifactDir, `${name}_verified_3_map_login.png`), Buffer.from(shot.data, 'base64'));
      console.log(`Saved ${name}_verified_3_map_login.png`);
    }
  };

  // Run mobile phone (iPhone 14 / modern phone 390x844)
  await captureDevice('mobile_phone', 390, 844, true);

  // Run tablet (iPad Air 820x1180)
  await captureDevice('tablet_ipad', 820, 1180, true);

  // Run desktop (1440x900)
  await captureDevice('desktop_pc', 1440, 900, false);

  ws.close();
  chrome.kill();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
  console.log('\nALL DEVICE CAPTURES COMPLETED SUCCESSFULLY!');
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  chrome.kill();
  process.exit(1);
});
