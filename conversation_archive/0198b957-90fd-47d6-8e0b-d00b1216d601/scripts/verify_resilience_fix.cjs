const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_verify_resilience';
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
  if (fs.existsSync(userDataDir)) {
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
  }

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9265',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1400,980',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2500));
  const pageTab = await getPageTab(9265);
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
  await new Promise(r => setTimeout(r, 2000));

  // Navigate: Landing -> 學生心情空間
  await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const stud = btns.find(b => b.textContent && b.textContent.includes('學生心情空間'));
        if (stud) stud.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1500));

  // Choose Option 2: 初小全班代登通道
  await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const opt2 = btns.find(b => b.textContent && b.textContent.includes('Option 2'));
        if (opt2) opt2.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1500));

  // Enter batch book
  await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const enter = btns.find(b => b.textContent && b.textContent.includes('全班心情點名手札'));
        if (enter) enter.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 2000));

  // Open book
  await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('[data-role="click-to-open-btn"]') || document.querySelector('[data-role="closed-book-cover"]');
        if (btn) btn.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1500));

  // Switch to 4R tab
  await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('header button[data-tab="CHARGING_STATION"]');
        if (btn) btn.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1500));

  // Click Resilience tab
  await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const resTab = btns.find(b => b.textContent && b.textContent.includes('Resilience'));
        if (resTab) resTab.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1500));

  // Capture before click (all front)
  await captureScreenshot(sendCommand, path.join(artifactDir, 'resilience_cards_front.png'));

  // Click all 3 cards sequentially
  const clickRes = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const cards = Array.from(document.querySelectorAll('[data-role="resilience-card"]'));
        cards.forEach(c => c.click());
        return 'Clicked ' + cards.length + ' cards';
      })()
    `,
    returnByValue: true
  });
  console.log('Click result:', clickRes.result.value);

  await new Promise(r => setTimeout(r, 1500));

  // Inspect visible text on each card
  const inspectPositive = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const cards = Array.from(document.querySelectorAll('[data-role="resilience-card"]'));
        return cards.map((c, i) => {
          const isFlippedAttr = c.getAttribute('data-card-flipped');
          const frontDiv = c.querySelector('.from-rose-50, .from-purple-50, .from-amber-50');
          const backDiv = c.querySelector('.from-emerald-50, .from-sky-50, .from-teal-50');
          
          return {
            index: i,
            isFlippedAttr,
            frontVisible: frontDiv ? window.getComputedStyle(frontDiv).opacity !== '0' : false,
            backVisible: backDiv ? window.getComputedStyle(backDiv).opacity !== '0' : false,
            backText: backDiv ? backDiv.textContent.trim().replace(/\\s+/g, ' ') : null
          };
        });
      })()
    `,
    returnByValue: true
  });
  console.log('Inspection of positive thoughts:', JSON.stringify(inspectPositive.result.value, null, 2));

  // Scroll cards into view
  await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const cards = document.querySelectorAll('[data-role="resilience-card"]');
        if (cards[0]) cards[0].scrollIntoView({ behavior: 'instant', block: 'center' });
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1000));

  // Capture screenshot of all 3 cards showing positive thoughts!
  await captureScreenshot(sendCommand, path.join(artifactDir, 'resilience_cards_positive_thoughts.png'));

  console.log('Verification completed successfully!');
  chrome.kill();
}

run().catch(console.error);
