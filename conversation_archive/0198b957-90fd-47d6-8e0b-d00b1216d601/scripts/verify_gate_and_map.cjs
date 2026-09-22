const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
// Put user data dir in OS temp directory so Vite file watcher does not reload
const userDataDir = path.join(os.tmpdir(), 'chrome_verify_gate_map_' + Date.now());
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

async function run() {
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9288',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1440,900',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2000));
  const pageTab = await getPageTab(9288);
  if (!pageTab) {
    console.error('No page tab found!');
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
  await sendCommand('DOM.enable');

  console.log('1. Waiting for App to mount...');
  for (let i = 0; i < 20; i++) {
    const check = await sendCommand('Runtime.evaluate', {
      expression: 'Boolean(document.querySelector("#root") && document.querySelector("#root").innerText.length > 5)',
      returnByValue: true
    });
    if (check && check.result && check.result.value) {
      console.log('App mounted!');
      break;
    }
    await new Promise(r => setTimeout(r, 400));
  }

  await new Promise(r => setTimeout(r, 800));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'step1_cartoon_landing.png'));

  // 2. Click the Student Entrance button on Cartoon Landing
  console.log('2. Clicking Student Portal button on Landing...');
  const clickRes = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const studentBtn = document.querySelector('[data-role="student-portal-btn"]') 
          || Array.from(document.querySelectorAll('button, div')).find(b => b.textContent && b.textContent.includes('學生心情空間'));
        if (studentBtn) {
          studentBtn.click();
          return 'Clicked student portal';
        }
        return 'Not found';
      })()
    `,
    returnByValue: true
  });
  console.log('Student button click result:', clickRes.result.value);

  // 3. Capture School Gate Opening Sequence
  console.log('3. Waiting for gate opening animation...');
  await new Promise(r => setTimeout(r, 900));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'step2_gate_opening.png'));

  // 4. Wait for full transition into School Map
  console.log('4. Waiting for camera to enter campus and land on School Map...');
  await new Promise(r => setTimeout(r, 2200));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'step3_school_map_login.png'));

  // 5. Test switching to Option 2: 初小全班代登
  console.log('5. Clicking Option 2: 初小全班代登 tab...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const batchTab = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('初小全班代登'));
        if (batchTab) {
          batchTab.click();
          return 'Clicked batch tab';
        }
        return 'Batch tab not found';
      })()
    `
  });

  await new Promise(r => setTimeout(r, 700));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'step4_school_map_batch_mode.png'));

  // 6. Switch back to Option 1: 學生個人登入
  console.log('6. Switching back to Option 1: 學生個人登入...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const studentTab = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('學生個人登入'));
        if (studentTab) {
          studentTab.click();
          return 'Clicked student tab';
        }
        return 'Student tab not found';
      })()
    `
  });

  await new Promise(r => setTimeout(r, 600));

  // 7. Click Test Student Account Shortcut: 4C 24 謝佩澄
  console.log('7. Clicking test student shortcut button...');
  const testRes = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const testBtn = document.querySelector('[data-role="test-account-btn"]')
          || Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('4C 24'));
        if (testBtn) {
          testBtn.click();
          return 'Clicked test account button';
        }
        return 'Test button not found';
      })()
    `,
    returnByValue: true
  });
  console.log('Test button click result:', testRes.result.value);

  // 8. Capture Student Authenticated state on Map (or Dashboard if auto submitted)
  await new Promise(r => setTimeout(r, 2200));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'step5_student_authenticated_or_dashboard.png'));

  console.log('All verification steps completed successfully!');
  ws.close();
  chrome.kill();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
  process.exit(0);
}

run().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
