const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

function getDevToolsEndpoint() {
  return new Promise((resolve, reject) => {
    http.get('http://localhost:9222/json', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const list = JSON.parse(data);
          const page = list.find(p => p.type === 'page');
          if (page && page.webSocketDebuggerUrl) {
            resolve(page.webSocketDebuggerUrl);
          } else {
            reject(new Error('No debuggable page target found on port 9222'));
          }
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

function launchHeadlessChrome() {
  const chromePaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA + '\\Google\\Chrome\\Application\\chrome.exe'
  ];
  let chosen = chromePaths.find(p => p && fs.existsSync(p));
  if (!chosen) throw new Error('Chrome executable not found');

  const proc = spawn(chosen, [
    '--remote-debugging-port=9222',
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--window-size=1280,800',
    'http://localhost:5173/'
  ], { detached: true, stdio: 'ignore' });
  proc.unref();
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run() {
  let wsUrl;
  try {
    wsUrl = await getDevToolsEndpoint();
  } catch {
    launchHeadlessChrome();
    for (let i = 0; i < 20; i++) {
      await sleep(500);
      try {
        wsUrl = await getDevToolsEndpoint();
        if (wsUrl) break;
      } catch {}
    }
  }

  const ws = new (globalThis.WebSocket || require('ws'))(wsUrl);
  await new Promise(r => ws.onopen = r);

  let id = 1;
  const callbacks = new Map();
  const onMessage = (event) => {
    const raw = typeof event === 'string' ? event : (event.data ? event.data.toString() : event.toString());
    const msg = JSON.parse(raw);
    if (callbacks.has(msg.id)) {
      const { resolve, reject } = callbacks.get(msg.id);
      callbacks.delete(msg.id);
      if (msg.error) reject(msg.error);
      else resolve(msg.result);
    }
  };
  ws.addEventListener('message', onMessage);

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const reqId = id++;
      callbacks.set(reqId, { resolve, reject });
      ws.send(JSON.stringify({ id: reqId, method, params }));
    });
  }

  await send('Page.enable');
  await send('Runtime.enable');

  const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

  async function getMascotDetails() {
    const res = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const mascot = document.querySelector('[data-role="mascot-figure"]');
          if (!mascot) return null;
          const img = mascot.querySelector('img');
          const badge = mascot.querySelector('span');
          return {
            title: mascot.getAttribute('title') || '',
            src: img ? img.getAttribute('src') : '',
            badge: badge ? badge.innerText.trim() : ''
          };
        })()
      `,
      returnByValue: true
    });
    return res.result.value;
  }

  console.log('--- Initial Load ---');
  await send('Page.navigate', { url: 'http://localhost:5173/' });
  await sleep(1800);
  const initial = await getMascotDetails();
  console.log('Load 1 Costume:', initial);

  const shot1 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'refresh_test_1.png'), Buffer.from(shot1.data, 'base64'));

  console.log('--- Refresh 1 ---');
  await send('Page.reload');
  await sleep(1800);
  const reload1 = await getMascotDetails();
  console.log('Refresh 1 Costume:', reload1);
  if (reload1.src === initial.src) {
    throw new Error(`FAIL: Costume did not change on Refresh 1! Still ${reload1.src}`);
  }
  console.log('SUCCESS: Refresh 1 switched costume automatically!');
  const shot2 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'refresh_test_2.png'), Buffer.from(shot2.data, 'base64'));

  console.log('--- Refresh 2 ---');
  await send('Page.reload');
  await sleep(1800);
  const reload2 = await getMascotDetails();
  console.log('Refresh 2 Costume:', reload2);
  if (reload2.src === reload1.src) {
    throw new Error(`FAIL: Costume did not change on Refresh 2! Still ${reload2.src}`);
  }
  console.log('SUCCESS: Refresh 2 switched costume automatically!');
  const shot3 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'refresh_test_3.png'), Buffer.from(shot3.data, 'base64'));

  console.log('--- Refresh 3 ---');
  await send('Page.reload');
  await sleep(1800);
  const reload3 = await getMascotDetails();
  console.log('Refresh 3 Costume:', reload3);
  if (reload3.src === reload2.src) {
    throw new Error(`FAIL: Costume did not change on Refresh 3! Still ${reload3.src}`);
  }
  console.log('SUCCESS: Refresh 3 switched costume automatically!');
  const shot4 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(artifactDir, 'refresh_test_4.png'), Buffer.from(shot4.data, 'base64'));

  ws.close();
  console.log('ALL PAGE REFRESH TESTS PASSED WITH 100% SUCCESS!');
}

run().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
