const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_student_test';
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

function getPageTab(port, maxRetries = 10) {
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
            setTimeout(tryConnect, 500);
          } else {
            resolve(null);
          }
        });
      }).on('error', () => {
        if (attempts < maxRetries) {
          setTimeout(tryConnect, 500);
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
  if (fs.existsSync(userDataDir)) {
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch (e) {}
  }

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9256',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1400,980',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  console.log('Chrome spawned on port 9256, waiting...');
  await new Promise(r => setTimeout(r, 2000));

  const pageTab = await getPageTab(9256);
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

  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  console.log('Connected to CDP websocket');

  await sendCommand('Page.enable');
  await sendCommand('Runtime.enable');

  async function waitForSelector(selector, timeoutMs = 8000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const res = await sendCommand('Runtime.evaluate', {
        expression: `!!document.querySelector('${selector}')`,
        returnByValue: true
      });
      if (res && res.result && res.result.value) {
        return true;
      }
      await new Promise(r => setTimeout(r, 250));
    }
    return false;
  }

  async function clickElement(selector) {
    const found = await waitForSelector(selector);
    if (!found) {
      console.warn('Selector not found to click:', selector);
      return false;
    }
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const el = document.querySelector('${selector}');
        if (el) el.click();
      })()`
    });
    return true;
  }

  // Wait for initial landing load
  console.log('Waiting for landing page...');
  await waitForSelector('[data-role="student-portal-btn"]');

  // Click Student entrance from landing
  console.log('Navigating to student login...');
  await clickElement('[data-role="student-portal-btn"]');

  // Wait for student login screen
  console.log('Waiting for student login screen...');
  await waitForSelector('[data-role="test-account-btn"]');

  // Click test account button in StudentLogin
  console.log('Clicking test account button in StudentLogin...');
  await clickElement('[data-role="test-account-btn"]');

  // Wait for student dashboard / cartoon book to load
  console.log('Waiting for cartoon book cover...');
  await waitForSelector('[data-role="closed-book-cover"]');
  
  // Wait for all images in DOM to fully load
  await sendCommand('Runtime.evaluate', {
    expression: `Promise.all(Array.from(document.images).map(img => img.complete ? Promise.resolve() : new Promise(r => { img.onload = img.onerror = r; })))`,
    awaitPromise: true
  });
  await new Promise(r => setTimeout(r, 600));

  // Verify: Closed book is visible, and NO desk bookmark tabs above book!
  const checkState1 = await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const closedCover = document.querySelector('[data-role="closed-book-cover"]');
      const clickOpenBtn = document.querySelector('[data-role="click-to-open-btn"]');
      const openSpread = document.querySelector('[data-role="open-journal-spread"]');
      const deskTabs = document.querySelector('main > div.flex.items-end');
      return {
        hasClosedCover: !!closedCover,
        hasClickOpenBtn: !!clickOpenBtn,
        hasOpenSpread: !!openSpread,
        hasDeskTabsOnTopOfBook: !!deskTabs,
        openBtnText: clickOpenBtn ? clickOpenBtn.innerText.trim() : ''
      };
    })()`,
    returnByValue: true
  });

  console.log('Initial Book State Check:', checkState1.result.value);

  // Take screenshot of closed book on desk
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_student_closed_book.png'));

  // Click on the closed book or the click-to-open button to flip it open!
  console.log('Clicking to open the book...');
  await clickElement('[data-role="click-to-open-btn"]');

  // Wait for open spread to appear
  console.log('Waiting for open journal spread...');
  await waitForSelector('[data-role="open-journal-spread"]');
  await new Promise(r => setTimeout(r, 1000));

  const checkState2 = await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const openSpread = document.querySelector('[data-role="open-journal-spread"]');
      return {
        hasOpenSpread: !!openSpread
      };
    })()`,
    returnByValue: true
  });

  console.log('Opened Book State Check:', checkState2.result.value);

  // Take screenshot of opened double-page journal
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_student_opened_book.png'));

  // Test header quick tabs: click 4R station
  console.log('Testing header 4R station tab...');
  await clickElement('header [data-tab="CHARGING_STATION"]');
  await new Promise(r => setTimeout(r, 1000));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_student_4r_tab.png'));

  // Click back to Mood Diary tab
  console.log('Testing header Mood Diary tab...');
  await clickElement('header [data-tab="MOOD"]');
  await new Promise(r => setTimeout(r, 1000));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_student_mood_tab_return.png'));

  console.log('Test completed successfully!');
  ws.close();
  chrome.kill();
  process.exit(0);
}

runTest().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
