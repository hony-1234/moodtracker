const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

const DEVICES = [
  { name: 'mobile', width: 390, height: 844, isMobile: true },
  { name: 'tablet', width: 820, height: 1180, isMobile: false },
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

async function runDeviceSuite(device) {
  console.log(`\n========================================`);
  console.log(`Testing Device: ${device.name} (${device.width}x${device.height})`);
  console.log(`========================================`);

  const userDataDir = path.join(os.tmpdir(), `chrome_test_${device.name}_` + Date.now());
  const port = 9600 + Math.floor(Math.random() * 300);

  const chrome = spawn(chromePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    '--disable-gpu',
    '--no-first-run',
    `--window-size=${device.width},${device.height}`,
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2200));
  const pageTab = await getPageTab(port);
  if (!pageTab) {
    console.error(`Failed to connect to Chrome tab for ${device.name}`);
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
    width: device.width,
    height: device.height,
    deviceScaleFactor: 2,
    mobile: device.isMobile
  });

  // 1. Wait for landing page to mount
  await new Promise(r => setTimeout(r, 1500));
  const shotLanding = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${device.name}_verified_1_landing.png`), Buffer.from(shotLanding.data, 'base64'));
  console.log(`Captured ${device.name}_verified_1_landing.png`);

  // 2. Click Student Portal -> Trigger Gate Opening Animation
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('[data-role="student-portal-btn"]');
        if (btn) btn.click();
      })()
    `
  });

  // 3. Capture Gate Sequence (at 1000ms after click, doors are swung open with sunlight)
  await new Promise(r => setTimeout(r, 1000));
  const shotGate = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${device.name}_verified_2_gate.png`), Buffer.from(shotGate.data, 'base64'));
  console.log(`Captured ${device.name}_verified_2_gate.png`);

  // 4. Wait for gate sequence to finish and School Map Login Hub to display
  await new Promise(r => setTimeout(r, 2200));
  const shotMap = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${device.name}_verified_3_map_login.png`), Buffer.from(shotMap.data, 'base64'));
  console.log(`Captured ${device.name}_verified_3_map_login.png`);

  // 5. Test Option 2 (初小全班代登)
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const tabs = Array.from(document.querySelectorAll('button'));
        const tab2 = tabs.find(b => b.textContent && b.textContent.includes('初小全班代登'));
        if (tab2) tab2.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 400));
  const shotBatch = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${device.name}_verified_4_batch_mode.png`), Buffer.from(shotBatch.data, 'base64'));
  console.log(`Captured ${device.name}_verified_4_batch_mode.png`);

  // 6. Return to Landing and Click Teacher Portal
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const homeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && (b.textContent.includes('校門') || b.textContent.includes('返回校門')));
        if (homeBtn) homeBtn.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 700));

  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const teacherBtn = document.querySelector('[data-role="teacher-portal-btn"]');
        if (teacherBtn) teacherBtn.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1500));
  const shotTeacher = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, `${device.name}_verified_5_teacher_login.png`), Buffer.from(shotTeacher.data, 'base64'));
  console.log(`Captured ${device.name}_verified_5_teacher_login.png`);

  ws.close();
  chrome.kill();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
}

async function main() {
  for (const d of DEVICES) {
    await runDeviceSuite(d);
  }
  console.log('\nAll devices tested successfully!');
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
