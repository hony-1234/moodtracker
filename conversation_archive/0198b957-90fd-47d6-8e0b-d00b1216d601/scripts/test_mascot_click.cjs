const { spawn } = require('child_process');
const http = require('http');
const os = require('os');
const path = require('path');

const port = 9758;
const userDataDir = path.join(os.tmpdir(), `c_mascot_only_test_${Date.now()}`);

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  '--remote-allow-origins=*',
  '--disable-gpu',
  '--no-first-run',
  '--window-size=1280,800',
  `--user-data-dir=${userDataDir}`,
  'http://127.0.0.1:5173/'
]);

function getTab() {
  return new Promise((res) => {
    http.get(`http://127.0.0.1:${port}/json`, (r) => {
      let d = '';
      r.on('data', c => d += c);
      r.on('end', () => {
        try {
          const list = JSON.parse(d);
          res(list.find(t => t.type === 'page'));
        } catch (e) {
          res(null);
        }
      });
    }).on('error', () => res(null));
  });
}

async function run() {
  let tab = null;
  for (let i = 0; i < 30; i++) {
    tab = await getTab();
    if (tab && tab.webSocketDebuggerUrl) break;
    await new Promise(r => setTimeout(r, 200));
  }

  if (!tab) {
    console.error('Failed to get chrome tab');
    chrome.kill();
    return;
  }

  const ws = new globalThis.WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(res => ws.onopen = res);

  let id = 1;
  const send = (method, params = {}) => new Promise(res => {
    const curId = id++;
    const handler = (evt) => {
      const data = JSON.parse(evt.data);
      if (data.id === curId) {
        ws.removeEventListener('message', handler);
        res(data.result);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id: curId, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');

  // Wait for mascot element to appear in DOM
  for (let i = 0; i < 30; i++) {
    const check = await send('Runtime.evaluate', {
      expression: '!!document.querySelector(\'[data-role="mascot-figure"]\')',
      returnByValue: true
    });
    if (check.result.value) break;
    await new Promise(r => setTimeout(r, 200));
  }

  // 1. Test clicking the central mascot figure
  const centralMascotResult = await send('Runtime.evaluate', {
    expression: `
      (() => {
        let openedUrl = null;
        let originalOpen = window.open;
        window.open = function(url) {
          openedUrl = url;
          return null;
        };

        const mascot = document.querySelector('[data-role="mascot-figure"]');
        if (!mascot) return { success: false, reason: 'central mascot not found' };

        mascot.click();
        const res = { success: true, openedUrl };
        window.open = originalOpen;
        return res;
      })()
    `,
    returnByValue: true
  });

  console.log('Central mascot click result:', JSON.stringify(centralMascotResult.result.value));

  // 2. Test clicking the sky/flying mascot (should NOT link)
  const skyMascotResult = await send('Runtime.evaluate', {
    expression: `
      (() => {
        let openedUrl = null;
        let originalOpen = window.open;
        window.open = function(url) {
          openedUrl = url;
          return null;
        };

        const flyingMascot = document.querySelector('div.pointer-events-none');
        if (flyingMascot) {
          flyingMascot.click();
        }
        const res = { openedUrl };
        window.open = originalOpen;
        return res;
      })()
    `,
    returnByValue: true
  });

  console.log('Sky mascot click result (should be null):', JSON.stringify(skyMascotResult.result.value));

  ws.close();
  chrome.kill();
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  chrome.kill();
  process.exit(1);
});
