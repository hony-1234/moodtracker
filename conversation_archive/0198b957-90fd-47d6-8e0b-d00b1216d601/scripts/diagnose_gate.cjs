const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = path.join(os.tmpdir(), 'chrome_diag_' + Date.now());
const port = 9444;

const chrome = spawn(chromePath, [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  '--disable-gpu',
  '--no-first-run',
  '--window-size=390,844',
  `--user-data-dir=${userDataDir}`,
  'http://localhost:5173/'
]);

function getPageTab() {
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

async function main() {
  await new Promise(r => setTimeout(r, 2000));
  const pageTab = await getPageTab();
  if (!pageTab) {
    console.error('No page tab');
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

  await new Promise(r => ws.addEventListener('open', r));
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = msgId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true
  });

  await new Promise(r => setTimeout(r, 1000));

  // Click Student Portal
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const b = Array.from(document.querySelectorAll('button, div')).find(e => e.textContent && e.textContent.includes('學生心情空間'));
        if (b) b.click();
      })()
    `
  });

  await new Promise(r => setTimeout(r, 600));

  // Inspect elements
  const info = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const gateSequence = document.querySelector('[class*="bg-sky-200"]');
        if (!gateSequence) return { error: 'No gateSequence found' };
        
        const children = Array.from(gateSequence.querySelectorAll('*')).map(el => {
          const rect = el.getBoundingClientRect();
          const comp = window.getComputedStyle(el);
          return {
            tag: el.tagName,
            className: el.className ? el.className.toString().slice(0, 80) : '',
            rect: { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
            bg: comp.backgroundColor,
            bgImg: comp.backgroundImage ? comp.backgroundImage.slice(0, 60) : '',
            opacity: comp.opacity,
            transform: comp.transform
          };
        });

        return {
          windowSize: { w: window.innerWidth, h: window.innerHeight },
          gateSeqRect: gateSequence.getBoundingClientRect(),
          children: children.slice(0, 15)
        };
      })()
    `,
    returnByValue: true
  });

  console.log('DIAG INFO:\n', JSON.stringify(info.result.value, null, 2));

  ws.close();
  chrome.kill();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
}

main().catch(console.error);
