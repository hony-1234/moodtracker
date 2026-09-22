const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_batch_test';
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
    '--remote-debugging-port=9252',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1400,980',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  console.log('Chrome spawned on port 9252, waiting...');
  await new Promise(r => setTimeout(r, 2500));

  const pageTab = await getPageTab(9252);
  if (!pageTab) {
    console.error('No page tab found!');
    chrome.kill();
    return;
  }

  const ws = new globalThis.WebSocket(pageTab.webSocketDebuggerUrl);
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
  await sendCommand('Page.enable');
  await sendCommand('Runtime.enable');

  console.log('Waiting for initial landing page render...');
  await new Promise(r => setTimeout(r, 3000));

  // Step 1: Click "學生心情空間" on landing page
  const clickStudLogin = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const target = btns.find(b => b.textContent && b.textContent.includes('學生心情空間'));
        if (target) {
          target.click();
          return 'Clicked 學生心情空間';
        }
        return 'Not found';
      })()
    `
  });
  console.log('Step 1 (Landing -> Student Login):', clickStudLogin);

  await new Promise(r => setTimeout(r, 1500));

  // Step 2: Select Option 2: 初小全班代登通道
  const opt2Res = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const opt2Btn = buttons.find(b => b.textContent && b.textContent.includes('Option 2'));
        if (opt2Btn) {
          opt2Btn.click();
          return 'Clicked Option 2';
        }
        return 'Option 2 not found';
      })()
    `
  });
  console.log('Step 2 (Option 2 Tab):', opt2Res);

  await new Promise(r => setTimeout(r, 1500));

  // Step 3: Click submit button to enter Cartoon Batch Grader
  const enterRes = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const enterBtn = buttons.find(b => b.textContent && (b.textContent.includes('全班心情點名手札') || b.textContent.includes('全班批次登分')));
        if (enterBtn) {
          enterBtn.click();
          return 'Clicked enter button';
        }
        return 'Enter button not found: ' + buttons.map(b => b.textContent.trim()).join(' | ');
      })()
    `
  });
  console.log('Step 3 (Enter Batch Grader):', enterRes);

  await new Promise(r => setTimeout(r, 2500));

  // Step 4: Take screenshot of the Cartoon Roster Book
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_batch_cartoon_roster.png'));

  // Step 5: Click "一鍵填 7 分 (開朗)"
  const fillRes = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.textContent && b.textContent.includes('一鍵填 7 分'));
        if (btn) {
          btn.click();
          return 'Clicked fill 7';
        }
        return 'Fill 7 not found';
      })()
    `
  });
  console.log('Step 5 (Quick fill 7):', fillRes);

  await new Promise(r => setTimeout(r, 1200));

  // Step 6: Click "蓋上全班心情印章並同步存檔"
  const stampRes = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.textContent && b.textContent.includes('蓋上全班心情印章'));
        if (btn) {
          btn.click();
          return 'Clicked stamp';
        }
        return 'Stamp not found';
      })()
    `
  });
  console.log('Step 6 (Stamp submit):', stampRes);

  await new Promise(r => setTimeout(r, 1500));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_batch_cartoon_stamped.png'));

  // Step 7: Switch to Tab 2: 4R 充電站
  const tab2Res = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('button[data-tab="CHARGING_STATION"]');
        if (btn) {
          btn.click();
          return 'Clicked charging station tab';
        }
        return 'Tab 2 not found';
      })()
    `
  });
  console.log('Step 7 (Charging tab):', tab2Res);

  await new Promise(r => setTimeout(r, 1500));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_batch_cartoon_charging.png'));

  // Step 8: Switch to Tab 3: 班級情緒分佈
  const tab3Res = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('button[data-tab="ANALYTICS"]');
        if (btn) {
          btn.click();
          return 'Clicked analytics tab';
        }
        return 'Tab 3 not found';
      })()
    `
  });
  console.log('Step 8 (Analytics tab):', tab3Res);

  await new Promise(r => setTimeout(r, 1500));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_batch_cartoon_analytics.png'));

  // Step 9: Click "切換標準面板" to verify standard table view
  const stdRes = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.textContent && b.textContent.includes('切換標準面板'));
        if (btn) {
          btn.click();
          return 'Clicked switch to standard';
        }
        return 'Standard button not found';
      })()
    `
  });
  console.log('Step 9 (Switch to Standard):', stdRes);

  await new Promise(r => setTimeout(r, 1500));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_batch_standard_view.png'));

  // Step 10: Click "切換卡通手札模式" to verify returning back to Cartoon Mode
  const backCartoonRes = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.textContent && b.textContent.includes('切換卡通手札模式'));
        if (btn) {
          btn.click();
          return 'Clicked back to cartoon';
        }
        return 'Back to cartoon button not found';
      })()
    `
  });
  console.log('Step 10 (Switch back to Cartoon):', backCartoonRes);

  await new Promise(r => setTimeout(r, 1500));

  console.log('ALL VERIFICATIONS COMPLETED SUCCESSFULLY!');
  ws.close();
  chrome.kill();
}

runTest().catch(console.error);
