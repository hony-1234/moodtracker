const http = require('http');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_teacher_test';
const port = 9227;

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch(e) { resolve(data); }
      });
    }).on('error', reject);
  });
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function run() {
  const chromeProcess = spawn(chromePath, [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--headless=new',
    '--window-size=1280,1024',
    'about:blank'
  ]);

  console.log(`Chrome launched on port ${port}`);
  await sleep(1500);

  const targets = await get(`http://localhost:${port}/json`);
  const pageTarget = targets.find(t => t.type === 'page');
  const wsUrl = pageTarget.webSocketDebuggerUrl;

  const WebSocket = require('C:\\Users\\Jerry\\.gemini\\antigravity\\scratch\\moodtracker\\node_modules\\ws');
  const ws = new WebSocket(wsUrl);

  await new Promise(r => ws.on('open', r));

  let idSeq = 1;
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = idSeq++;
      const msgHandler = (data) => {
        const resp = JSON.parse(data);
        if (resp.id === id) {
          ws.off('message', msgHandler);
          if (resp.error) reject(resp.error);
          else resolve(resp.result);
        }
      };
      ws.on('message', msgHandler);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await send('Page.enable');
  await send('Runtime.enable');

  async function evaluate(expression) {
    const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    return res.result ? res.result.value : null;
  }

  async function capture(filename) {
    const res = await send('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(res.data, 'base64');
    const outPath = path.join(__dirname, filename);
    fs.writeFileSync(outPath, buffer);
    console.log(`Saved screenshot: ${filename} (${buffer.length} bytes)`);
  }

  // 1. Navigate to localhost:5173
  await send('Page.navigate', { url: 'http://localhost:5173/' });
  await sleep(2500);

  // Clear any existing localStorage session
  await evaluate(`
    localStorage.clear();
    location.reload();
  `);
  await sleep(2500);

  // 2. Click on Teacher Portal button
  console.log("Navigating to Teacher Terminal...");
  await evaluate(`
    const btn = document.querySelector('#portal-teacher');
    if (btn) btn.click();
  `);
  await sleep(1500);

  // Capture Teacher Login terminal
  await capture('teacher_terminal_class_login.png');

  // 3. Select class 4A and enter password 4a4a
  console.log("Selecting Class 4A and typing pw: 4a4a...");
  await evaluate(`
    const select = document.querySelector('#teacher-class-select');
    if (select) {
      select.value = '4A';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  `);
  await sleep(500);

  await evaluate(`
    const passInput = document.querySelector('#teacher-password-input');
    if (passInput) {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(passInput, '4a4a');
      passInput.dispatchEvent(new Event('input', { bubbles: true }));
      passInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
  `);
  await sleep(500);

  await capture('teacher_terminal_4a_filled.png');

  // 4. Click Submit
  console.log("Submitting login...");
  await evaluate(`
    const submitBtn = document.querySelector('#btn-teacher-submit');
    if (submitBtn) submitBtn.click();
  `);
  await sleep(3500);

  // 5. Capture Teacher Dashboard
  await capture('teacher_dashboard_4a.png');

  ws.close();
  chromeProcess.kill();
  console.log("Teacher login verification script completed.");
}

run().catch(console.error);
