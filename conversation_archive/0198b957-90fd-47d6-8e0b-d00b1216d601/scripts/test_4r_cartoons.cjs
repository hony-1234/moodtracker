const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_student_test_4r';
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

function getPageTab(port, maxRetries = 12) {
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
    '--remote-debugging-port=9258',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1400,1050',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  console.log('Chrome spawned on port 9258, waiting...');
  await new Promise(r => setTimeout(r, 2000));

  const pageTab = await getPageTab(9258);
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

  // Click Student entrance from landing
  console.log('Navigating to student login...');
  await clickElement('[data-role="student-portal-btn"]');

  // Wait for student login screen
  console.log('Waiting for student login screen...');
  await waitForSelector('[data-role="test-account-btn"]');

  // Click test account button in StudentLogin
  console.log('Clicking test account button in StudentLogin...');
  await clickElement('[data-role="test-account-btn"]');

  // Wait for header to appear
  console.log('Waiting for header tabs...');
  await waitForSelector('header [data-tab="CHARGING_STATION"]');
  await new Promise(r => setTimeout(r, 1000));

  // Click header 4R station tab
  console.log('Opening 4R station from header...');
  await clickElement('header [data-tab="CHARGING_STATION"]');
  await new Promise(r => setTimeout(r, 1200));

  // 1. REST TAB TEST
  console.log('Testing REST Tab (休息)...');
  // Click 21:00 bedtime button
  await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find(b => b.innerText.includes('21:00'));
      if (btn) btn.click();
    })()`
  });
  await new Promise(r => setTimeout(r, 800));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_4r_rest_tab.png'));

  // 2. RELAX TAB TEST
  console.log('Testing RELAX Tab (放鬆)...');
  await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const tabs = Array.from(document.querySelectorAll('button'));
      const relaxTab = tabs.find(b => b.innerText.includes('Relax 放鬆') || b.innerText.includes('放鬆'));
      if (relaxTab) relaxTab.click();
    })()`
  });
  await new Promise(r => setTimeout(r, 800));

  // Start breathing exercise
  await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const startBtn = btns.find(b => b.innerText.includes('開始 2 分鐘深呼吸練習'));
      if (startBtn) startBtn.click();
    })()`
  });
  await new Promise(r => setTimeout(r, 2000));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_4r_relax_tab.png'));

  // 3. RELATION TAB TEST
  console.log('Testing RELATION Tab (關係)...');
  await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const tabs = Array.from(document.querySelectorAll('button'));
      const relationTab = tabs.find(b => b.innerText.includes('Relation 關係') || b.innerText.includes('關係'));
      if (relationTab) relationTab.click();
    })()`
  });
  await new Promise(r => setTimeout(r, 800));

  // Pop bubbles 0, 1, 2
  await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const popBtns = Array.from(document.querySelectorAll('button')).filter(b => b.innerText.includes('點我戳破'));
      if (popBtns[0]) popBtns[0].click();
      if (popBtns[1]) popBtns[1].click();
      if (popBtns[2]) popBtns[2].click();
    })()`
  });
  await new Promise(r => setTimeout(r, 800));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_4r_relation_tab.png'));

  // 4. RESILIENCE TAB TEST
  console.log('Testing RESILIENCE Tab (抗逆)...');
  await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const tabs = Array.from(document.querySelectorAll('button'));
      const resilienceTab = tabs.find(b => b.innerText.includes('Resilience 抗逆') || b.innerText.includes('抗逆'));
      if (resilienceTab) resilienceTab.click();
    })()`
  });
  await new Promise(r => setTimeout(r, 800));

  // Flip cards 0, 1, 2
  await sendCommand('Runtime.evaluate', {
    expression: `(() => {
      const cards = Array.from(document.querySelectorAll('div')).filter(d => d.innerText.includes('點擊翻轉'));
      cards.forEach(c => c.click());
    })()`
  });
  await new Promise(r => setTimeout(r, 1200));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_4r_resilience_tab.png'));

  console.log('All 4R tests and screenshots captured successfully!');
  ws.close();
  chrome.kill();
  process.exit(0);
}

runTest().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
