const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

const DEVICES = [
  { name: 'mobile_portrait', width: 390, height: 844, isMobile: true },
  { name: 'tablet_portrait', width: 820, height: 1180, isMobile: false },
  { name: 'desktop', width: 1440, height: 900, isMobile: false }
];

function getPageTab(port) {
  return new Promise((resolve) => {
    http.get(`http://127.0.0.1:${port}/json`, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try {
          const tabs = JSON.parse(data);
          resolve(tabs.find(t => t.type === 'page'));
        } catch (e) {
          resolve(null);
        }
      });
    }).on('error', () => resolve(null));
  });
}

async function testDevice(device) {
  console.log(`\n=== Testing Device: ${device.name} (${device.width}x${device.height}) ===`);
  const userDataDir = path.join(os.tmpdir(), `chrome_test_${device.name}_` + Date.now());
  const port = 9300 + Math.floor(Math.random() * 500);

  const chrome = spawn(chromePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    '--disable-gpu',
    '--no-first-run',
    `--window-size=${device.width},${device.height}`,
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2000));
  const pageTab = await getPageTab(port);
  if (!pageTab) {
    console.error(`No tab found for ${device.name}`);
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

  await new Promise((resolve) => ws.addEventListener('open', resolve));

  const sendCommand = (method, params = {}) => {
    return new Promise((resolve, reject) => {
      const id = msgId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  };

  await sendCommand('Page.enable');
  await sendCommand('Runtime.enable');
  await sendCommand('Emulation.setDeviceMetricsOverride', {
    width: device.width,
    height: device.height,
    deviceScaleFactor: 2,
    mobile: device.isMobile
  });

  // Wait for app mount
  for (let i = 0; i < 20; i++) {
    const check = await sendCommand('Runtime.evaluate', {
      expression: 'Boolean(document.querySelector("#root") && document.querySelector("#root").innerText.length > 5)',
      returnByValue: true
    });
    if (check && check.result && check.result.value) break;
    await new Promise(r => setTimeout(r, 300));
  }

  // 1. Capture Landing
  const resLanding = await sendCommand('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${device.name}_1_landing.png`), Buffer.from(resLanding.data, 'base64'));
  console.log(`Saved ${device.name}_1_landing.png`);

  // 2. Click Student Portal to trigger Gate
  await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const studentBtn = document.querySelector('[data-role="student-portal-btn"]') 
          || Array.from(document.querySelectorAll('button, div')).find(b => b.textContent && b.textContent.includes('學生心情空間'));
        if (studentBtn) studentBtn.click();
      })()
    `
  });

  // 3. Capture Gate Opening (550ms run animation + 650ms gate opening)
  await new Promise(r => setTimeout(r, 1200));
  const resGate = await sendCommand('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${device.name}_2_gate.png`), Buffer.from(resGate.data, 'base64'));
  console.log(`Saved ${device.name}_2_gate.png`);

  // 4. Capture School Map Login
  await new Promise(r => setTimeout(r, 2200));
  const resMap = await sendCommand('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${device.name}_3_map_login.png`), Buffer.from(resMap.data, 'base64'));
  console.log(`Saved ${device.name}_3_map_login.png`);

  ws.close();
  chrome.kill();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
}

async function runAll() {
  for (const d of DEVICES) {
    await testDevice(d);
  }
  console.log('\nAll device tests completed!');
  process.exit(0);
}

runAll().catch(e => {
  console.error(e);
  process.exit(1);
});
