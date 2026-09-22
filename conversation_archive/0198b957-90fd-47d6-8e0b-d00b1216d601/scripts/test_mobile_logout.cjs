const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = path.join(os.tmpdir(), `c_mobile_closing_test_${Date.now()}`);
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

function getPageTab(port, maxRetries = 15) {
  return new Promise((resolve) => {
    let attempts = 0;
    const tryConnect = () => {
      attempts++;
      http.get(`http://127.0.0.1:${port}/json`, (res) => {
        let data = '';
        res.on('data', c => data += c);
        res.on('end', () => {
          try {
            const tabs = JSON.parse(data);
            const page = tabs.find(t => t.type === 'page');
            if (page) return resolve(page);
          } catch (e) {}
          if (attempts < maxRetries) {
            setTimeout(tryConnect, 300);
          } else {
            resolve(null);
          }
        });
      }).on('error', () => {
        if (attempts < maxRetries) {
          setTimeout(tryConnect, 300);
        } else {
          resolve(null);
        }
      });
    };
    tryConnect();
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
  // Mobile portrait viewport: 390 x 844 (iPhone 12/13/14)
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9499',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=390,844',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  console.log('Chrome spawned on port 9499 in mobile mode...');
  await new Promise(r => setTimeout(r, 1500));

  const pageTab = await getPageTab(9499);
  if (!pageTab) {
    console.error('No page tab found!');
    chrome.kill();
    return;
  }

  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  let msgId = 1;
  const callbacks = new Map();

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.id && callbacks.has(data.id)) {
      const cb = callbacks.get(data.id);
      callbacks.delete(data.id);
      cb(data.result);
    }
  };

  function sendCommand(method, params = {}) {
    return new Promise((resolve) => {
      const id = msgId++;
      callbacks.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });

  await sendCommand('Page.enable');
  await sendCommand('Runtime.enable');

  // Set student token session directly into localStorage and reload
  await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      localStorage.setItem('student_token_session', JSON.stringify({
        cls: '4C',
        view: 'STUDENT_DASHBOARD',
        studentNo: '24'
      }));
      location.reload();
    })()`
  });

  await new Promise(r => setTimeout(r, 2000));

  // Click Logout
  console.log('Clicking Logout on mobile...');
  await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const logoutBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('登出'));
      if (logoutBtn) logoutBtn.click();
    })()`
  });

  await new Promise(r => setTimeout(r, 700));

  // Capture screenshot on mobile
  await captureScreenshot(sendCommand, path.join(artifactDir, 'mobile_student_book_closing_animation.png'));

  ws.close();
  chrome.kill();
  console.log('Mobile test completed!');
}

runTest().catch(console.error);
