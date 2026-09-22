const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_diag_flip';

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

async function run() {
  if (fs.existsSync(userDataDir)) {
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
  }

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9262',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1400,980',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2500));
  const pageTab = await getPageTab(9262);
  if (!pageTab) return chrome.kill();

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

  // Navigate to Option 2 or Student Login -> 4R Station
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

  // Click 4R tab in header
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

  // Click first card
  const clickCard = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const cardHeaders = Array.from(document.querySelectorAll('h6'));
        const cardH6 = cardHeaders.find(h => h.textContent && h.textContent.includes('功課與成績挑戰'));
        if (cardH6) {
          const cardContainer = cardH6.closest('.group');
          if (cardContainer) {
            cardContainer.click();
            return 'Clicked cardContainer';
          }
        }
        return 'Card not found';
      })()
    `,
    returnByValue: true
  });
  console.log('Click card result:', clickCard);

  await new Promise(r => setTimeout(r, 1000));

  // Inspect the styles on motion.div and its children
  const inspection = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const cardHeaders = Array.from(document.querySelectorAll('h6'));
        const cardH6 = cardHeaders.find(h => h.textContent && h.textContent.includes('功課與成績挑戰'));
        if (!cardH6) return 'No cardH6';
        const cardContainer = cardH6.closest('.group');
        const motionDiv = cardContainer.querySelector('div');
        const children = Array.from(motionDiv.children);
        
        return {
          cardContainerStyle: cardContainer.getAttribute('style'),
          motionDivStyle: motionDiv.getAttribute('style'),
          motionDivComputedTransform: window.getComputedStyle(motionDiv).transform,
          motionDivComputedPreserve3d: window.getComputedStyle(motionDiv).transformStyle,
          child0: {
            classes: children[0] ? children[0].className : '',
            style: children[0] ? children[0].getAttribute('style') : '',
            computedTransform: children[0] ? window.getComputedStyle(children[0]).transform : '',
            computedBackface: children[0] ? window.getComputedStyle(children[0]).backfaceVisibility : '',
            computedZIndex: children[0] ? window.getComputedStyle(children[0]).zIndex : '',
            rect: children[0] ? children[0].getBoundingClientRect() : null,
          },
          child1: {
            classes: children[1] ? children[1].className : '',
            style: children[1] ? children[1].getAttribute('style') : '',
            computedTransform: children[1] ? window.getComputedStyle(children[1]).transform : '',
            computedBackface: children[1] ? window.getComputedStyle(children[1]).backfaceVisibility : '',
            computedZIndex: children[1] ? window.getComputedStyle(children[1]).zIndex : '',
            rect: children[1] ? children[1].getBoundingClientRect() : null,
          }
        };
      })()
    `,
    returnByValue: true
  });
  console.log('Inspection:', JSON.stringify(inspection, null, 2));

  chrome.kill();
}

run().catch(console.error);
