const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_batch_entrance_test';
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
    '--remote-debugging-port=9261',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1400,980',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  console.log('Chrome spawned on port 9261, waiting...');
  await new Promise(r => setTimeout(r, 2500));

  const pageTab = await getPageTab(9261);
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

  // Step 1: Click "學生心情空間"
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
  console.log('Step 2 (Select Option 2):', opt2Res);
  await new Promise(r => setTimeout(r, 1500));

  // Step 3: Click enter button to enter Option 2
  const enterRes = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const enterBtn = buttons.find(b => b.textContent && (b.textContent.includes('全班心情點名手札') || b.textContent.includes('全班批次登分')));
        if (enterBtn) {
          enterBtn.click();
          return 'Clicked enter Option 2 button';
        }
        return 'Enter button not found: ' + buttons.map(b => b.textContent.trim()).join(' | ');
      })()
    `
  });
  console.log('Step 3 (Enter Option 2):', enterRes);

  // Wait for entrance animation and book drop onto desk
  await new Promise(r => setTimeout(r, 2000));

  // Step 4: Verify closed book on desk
  const closedBookCheck = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const closedCover = document.querySelector('[data-role="closed-book-cover"]');
        const openBtn = document.querySelector('[data-role="click-to-open-btn"]');
        const bgImg = document.querySelector('img[src*="classroom_cartoon_backdrop.png"]');
        return {
          hasClosedCover: !!closedCover,
          hasOpenBtn: !!openBtn,
          hasClassroomBg: !!bgImg,
          btnText: openBtn ? openBtn.textContent.trim() : null
        };
      })()
    `,
    returnByValue: true
  });
  console.log('Step 4 (Closed Book Inspection):', closedBookCheck.result ? closedBookCheck.result.value : closedBookCheck);

  // Capture screenshot of closed book on desk
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_batch_closed_book.png'));

  // Step 5: Click the "點擊翻開全班手札 📖 (Click to Open)" button
  const clickOpenRes = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const openBtn = document.querySelector('[data-role="click-to-open-btn"]');
        if (openBtn) {
          openBtn.click();
          return 'Clicked open book button';
        }
        const cover = document.querySelector('[data-role="closed-book-cover"]');
        if (cover) {
          cover.click();
          return 'Clicked closed book cover';
        }
        return 'Not found';
      })()
    `
  });
  console.log('Step 5 (Click to Open Book):', clickOpenRes);

  // Wait for 3D unfolding animation
  await new Promise(r => setTimeout(r, 1800));

  // Step 6: Verify open batch spread
  const openBookCheck = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const openSpread = document.querySelector('[data-role="open-batch-journal-spread"]');
        const fill7Btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('一鍵填 7 分'));
        return {
          hasOpenSpread: !!openSpread,
          hasFill7Btn: !!fill7Btn
        };
      })()
    `,
    returnByValue: true
  });
  console.log('Step 6 (Open Spread Inspection):', openBookCheck.result ? openBookCheck.result.value : openBookCheck);

  // Capture screenshot of opened roster book
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_batch_opened_book.png'));

  // Step 7: Switch to 4R Charging Station via Header Tab
  const click4R = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('header button[data-tab="CHARGING_STATION"]');
        if (btn) {
          btn.click();
          return 'Clicked 4R tab in header';
        }
        return '4R tab not found';
      })()
    `
  });
  console.log('Step 7 (Switch to 4R Tab):', click4R);
  await new Promise(r => setTimeout(r, 1200));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_batch_4r_tab.png'));

  // Step 8: Switch to Analytics via Header Tab
  const clickAnalytics = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('header button[data-tab="ANALYTICS"]');
        if (btn) {
          btn.click();
          return 'Clicked Analytics tab in header';
        }
        return 'Analytics tab not found';
      })()
    `
  });
  console.log('Step 8 (Switch to Analytics Tab):', clickAnalytics);
  await new Promise(r => setTimeout(r, 1200));
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_batch_analytics_tab.png'));

  console.log('Test completed successfully!');
  chrome.kill();
}

runTest().catch(console.error);
