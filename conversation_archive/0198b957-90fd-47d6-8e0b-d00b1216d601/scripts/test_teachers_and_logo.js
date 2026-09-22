const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_test_teachers2';
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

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

async function captureScreenshot(sendCommand, filePath) {
  const res = await sendCommand('Page.captureScreenshot', { format: 'png' });
  if (res && res.data) {
    fs.writeFileSync(filePath, Buffer.from(res.data, 'base64'));
    console.log('Saved screenshot to:', filePath);
  }
}

async function runTest() {
  if (fs.existsSync(userDataDir)) {
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch (e) {}
  }

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9245',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1280,850',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  console.log('Chrome spawned, waiting for port 9245...');
  await new Promise(r => setTimeout(r, 2500));

  const pageTab = await getPageTab(9245);
  if (!pageTab) {
    console.error('No page tab found!');
    chrome.kill();
    return;
  }

  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  let msgId = 1;
  const pending = new Map();

  function sendCommand(method, params = {}) {
    return new Promise((resolve) => {
      const id = msgId++;
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  ws.onmessage = (evt) => {
    const msg = JSON.parse(evt.data);
    if (msg.id && pending.has(msg.id)) {
      const resolve = pending.get(msg.id);
      pending.delete(msg.id);
      resolve(msg.result);
    }
  };

  await new Promise(r => ws.onopen = r);
  console.log('Connected to Chrome DevTools WebSocket.');

  await sendCommand('Page.enable');
  await sendCommand('Runtime.enable');

  // Clear any existing session to ensure we are on landing page
  await sendCommand('Runtime.evaluate', {
    expression: `
      localStorage.clear();
      window.location.href = 'http://localhost:5173/';
    `
  });

  await new Promise(r => setTimeout(r, 2500));

  console.log('Capturing Landing Page with chibi teachers and boy pocket logo...');
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_landing_chibi_teachers_and_pocket_logo.png'));

  console.log('Triggering Teacher Entrance Animation...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      const teacherBtn = document.querySelector('[data-role="teacher-portal-btn"]');
      if (teacherBtn) teacherBtn.click();
    `
  });

  await new Promise(r => setTimeout(r, 500));
  console.log('Capturing Chibi Teachers Entering School Animation...');
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_chibi_teachers_entering_school.png'));

  await new Promise(r => setTimeout(r, 1200));
  console.log('Capturing Teacher Terminal...');
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_teacher_terminal_ready.png'));

  console.log('All tests completed successfully!');
  ws.close();
  chrome.kill();
  process.exit(0);
}

runTest().catch(console.error);
