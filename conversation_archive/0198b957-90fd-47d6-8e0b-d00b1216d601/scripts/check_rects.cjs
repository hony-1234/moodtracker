const http = require('http');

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

const { spawn } = require('child_process');
const fs = require('fs');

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
  await send('Console.enable');
  await send('Runtime.enable');
  ws.addEventListener('message', (event) => {
    const raw = typeof event === 'string' ? event : (event.data ? event.data.toString() : event.toString());
    const msg = JSON.parse(raw);
    if (msg.method === 'Console.messageAdded' || msg.method === 'Runtime.consoleAPICalled') {
      console.log('BROWSER CONSOLE:', JSON.stringify(msg.params));
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      console.error('BROWSER EXCEPTION:', JSON.stringify(msg.params));
    }
  });
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1024,
    height: 768,
    deviceScaleFactor: 1,
    mobile: true
  });
  await send('Page.navigate', { url: 'http://localhost:5173/' });

  // Wait for React app to mount
  for (let i = 0; i < 40; i++) {
    const check = await send('Runtime.evaluate', {
      expression: `Boolean(document.querySelector('#root')?.firstElementChild)`
    });
    if (check.result && check.result.value) {
      console.log('React app mounted after', i * 300, 'ms');
      break;
    }
    await sleep(300);
  }
  await sleep(1500);

  const res = await send('Runtime.evaluate', {
    expression: `(() => {
      const backdrop = document.querySelector('img[alt*="校園全景"]');
      const studentGroup = document.querySelector('[data-role="student-portal-group"]');
      const mascotGroup = document.querySelector('[data-role="mascot-portal-group"]');
      const teacherGroup = document.querySelector('[data-role="teacher-portal-group"]');
      const stage = studentGroup ? studentGroup.parentElement : null;

      const getRect = el => el ? el.getBoundingClientRect() : null;

      return {
        window: { w: window.innerWidth, h: window.innerHeight },
        backdrop: getRect(backdrop),
        stage: getRect(stage),
        studentGroup: getRect(studentGroup),
        mascotGroup: getRect(mascotGroup),
        teacherGroup: getRect(teacherGroup)
      };
    })()`,
    returnByValue: true
  });

  console.log('DOM Rects on 1024x768:', JSON.stringify(res.result.value, null, 2));

  // Take a fresh screenshot after 2.5s
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const fs = require('fs');
  const path = require('path');
  fs.writeFileSync('C:/Users/Jerry/.gemini/antigravity/brain/0198b957-90fd-47d6-8e0b-d00b1216d601/scratch/test_1024_after_delay.png', Buffer.from(shot.data, 'base64'));

  ws.close();
}

run().catch(console.error);
