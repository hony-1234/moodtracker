const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = path.join(os.tmpdir(), `c_book_closing_test_${Date.now()}`);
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
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9388',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1280,820',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  console.log('Chrome spawned on port 9388...');
  await new Promise(r => setTimeout(r, 1500));

  const pageTab = await getPageTab(9388);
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
  console.log('Setting student session in localStorage and navigating...');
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

  // Check if we are inside student terminal
  const checkInitial = await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const hasClosed = !!document.querySelector('[data-role="closed-book-cover"]');
      const hasOpen = !!document.querySelector('[data-role="open-journal-spread"]');
      const hasLogoutBtn = Array.from(document.querySelectorAll('button')).some(b => b.innerText.includes('登出'));
      return { hasClosed, hasOpen, hasLogoutBtn };
    })()`,
    returnByValue: true
  });
  console.log('Initial terminal state:', checkInitial.result.value);

  // If closed book, click to open it first so we see the full open experience
  await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const openBtn = document.querySelector('[data-role="click-to-open-btn"]') || document.querySelector('[data-role="closed-book-cover"]');
      if (openBtn) openBtn.click();
    })()`
  });
  await new Promise(r => setTimeout(r, 1000));

  // Screenshot 1: Student Terminal in open state
  await captureScreenshot(sendCommand, path.join(artifactDir, 'student_terminal_open_before_logout.png'));

  // Now, locate and click the Logout button
  console.log('Clicking student Logout button...');
  const clickLogoutRes = await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const logoutBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('登出'));
      if (logoutBtn) {
        logoutBtn.click();
        return { clicked: true, text: logoutBtn.innerText.trim() };
      }
      return { clicked: false };
    })()`,
    returnByValue: true
  });
  console.log('Logout button click result:', clickLogoutRes.result.value);

  // Check immediately if student-book-closing-modal appeared
  await new Promise(r => setTimeout(r, 200));
  const modalCheck1 = await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const modal = document.querySelector('[data-role="student-book-closing-modal"]');
      return { hasModal: !!modal };
    })()`,
    returnByValue: true
  });
  console.log('Book Closing Modal detected immediately after logout click:', modalCheck1.result.value);

  // Wait 700ms to capture the closed book impact & En En waving farewell
  await new Promise(r => setTimeout(r, 700));
  const modalCheck2 = await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const modal = document.querySelector('[data-role="student-book-closing-modal"]');
      const text = modal ? modal.innerText : '';
      return { hasModal: !!modal, textSample: text.slice(0, 100) };
    })()`,
    returnByValue: true
  });
  console.log('Book Closing Modal state during impact:', modalCheck2.result.value);

  // Screenshot 2: Book Closing Animation with En En Farewell
  await captureScreenshot(sendCommand, path.join(artifactDir, 'student_book_closing_animation.png'));

  // Wait for animation to finish and check final landing state
  console.log('Waiting for animation completion and return to landing...');
  await new Promise(r => setTimeout(r, 2200));

  const finalCheck = await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const studentSession = localStorage.getItem('student_token_session');
      const hasLanding = !!document.querySelector('[data-role="student-portal-btn"]');
      return {
        sessionCleared: !studentSession,
        hasLandingPage: hasLanding
      };
    })()`,
    returnByValue: true
  });
  console.log('Final Post-Logout State:', finalCheck.result.value);

  // Screenshot 3: Returned safely to landing
  await captureScreenshot(sendCommand, path.join(artifactDir, 'returned_to_landing_after_logout.png'));

  ws.close();
  chrome.kill();
  console.log('Test completed successfully!');
}

runTest().catch(console.error);
