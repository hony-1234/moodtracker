const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_test_cartoon_tabs';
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
    '--remote-debugging-port=9250',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1280,880',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  console.log('Chrome spawned on port 9250, waiting...');
  await new Promise(r => setTimeout(r, 2500));

  const pageTab = await getPageTab(9250);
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
    if (msg.method === 'Runtime.consoleAPICalled') {
      console.log('BROWSER LOG:', msg.params.args.map(a => a.value || a.description).join(' '));
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      console.error('BROWSER EXCEPTION:', JSON.stringify(msg.params.exceptionDetails));
    }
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

  // Step 1: Open app with test session
  console.log('Setting test session for hony@mail.gccps.edu.hk...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      localStorage.setItem('student_token_session', JSON.stringify({
        cls: 'TEST',
        view: 'STUDENT_DASHBOARD',
        studentNo: '1',
        email: 'hony@mail.gccps.edu.hk'
      }));
      window.location.href = 'http://localhost:5173/';
    `
  });

  await new Promise(r => setTimeout(r, 3000));

  // Step 2: In Cartoon Mode - skip opening animation if present
  console.log('Skipping any opening welcome to get to journal...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      const skipBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('直接翻開') || b.innerText.includes('點擊翻開'));
      if (skipBtn) skipBtn.click();
    `
  });
  await new Promise(r => setTimeout(r, 1500));

  console.log('Capturing Cartoon Tab 1: Mood Journal (☀️ 今日心情手札)...');
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_cartoon_tab_mood.png'));

  // Step 3: Switch to Tab 2: 4R 心靈充電站
  console.log('Switching to Cartoon Tab 2: 4R Charging Station...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      const btn = document.querySelector('button[data-tab="CHARGING_STATION"]');
      if (btn) btn.click();
    `
  });
  await new Promise(r => setTimeout(r, 1500));
  console.log('Capturing Cartoon Tab 2: 4R Charging Station (🔋 4R 心靈充電站)...');
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_cartoon_tab_charging_station.png'));

  // Step 4: Switch to Tab 3: 個人情緒進度與報告
  console.log('Switching to Cartoon Tab 3: Mood Report...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      const btn = document.querySelector('button[data-tab="REPORT"]');
      if (btn) btn.click();
    `
  });
  await new Promise(r => setTimeout(r, 1500));
  console.log('Capturing Cartoon Tab 3: Mood Report (📈 個人情緒進度與報告)...');
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_cartoon_tab_mood_report.png'));

  // Step 5: Switch to Tab 4: 我的 4Rs 心靈日記
  console.log('Switching to Cartoon Tab 4: Diaries...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      const btn = document.querySelector('button[data-tab="DIARIES"]');
      if (btn) btn.click();
    `
  });
  await new Promise(r => setTimeout(r, 1500));
  console.log('Capturing Cartoon Tab 4: Diaries (📖 我的 4Rs 心靈日記)...');
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_cartoon_tab_diaries.png'));

  // Step 6: Return to Mood Tab and test post-submission STAMPING buttons
  console.log('Returning to Mood Tab and submitting mood...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      const btn = document.querySelector('button[data-tab="MOOD"]');
      if (btn) btn.click();
    `
  });
  await new Promise(r => setTimeout(r, 1000));

  await sendCommand('Runtime.evaluate', {
    expression: `
      const submitBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('蓋上心情印章'));
      if (submitBtn) submitBtn.click();
    `
  });
  await new Promise(r => setTimeout(r, 2000));

  console.log('Capturing Post-Stamp Sealing screen in Cartoon Mode...');
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_cartoon_stamping_actions.png'));

  console.log('All tests completed successfully!');
  chrome.kill();
  process.exit(0);
}

runTest().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
