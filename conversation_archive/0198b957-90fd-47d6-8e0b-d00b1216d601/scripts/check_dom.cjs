const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const os = require('os');

const port = 9333;
const userDataDir = path.join(os.tmpdir(), 'chrome_dom_' + Date.now());

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=' + port,
  '--remote-allow-origins=*',
  '--disable-gpu',
  '--no-first-run',
  '--window-size=1440,900',
  '--user-data-dir=' + userDataDir,
  'http://localhost:5173/'
]);

function getTab() {
  return new Promise((res) => {
    http.get('http://127.0.0.1:' + port + '/json', (r) => {
      let d = '';
      r.on('data', c => d += c);
      r.on('end', () => {
        try { res(JSON.parse(d)); } catch (e) { res(null); }
      });
    }).on('error', () => res(null));
  });
}

(async () => {
  let tabs = null;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 200));
    tabs = await getTab();
    if (tabs && tabs.length > 0) break;
  }
  console.log('All tabs:', tabs.map(t => ({ id: t.id, url: t.url, type: t.type })));
  const pageTab = tabs.find(t => t.type === 'page' && t.url.includes('5173')) || tabs.find(t => t.type === 'page');
  console.log('Chosen tab:', pageTab.url);

  const ws = new globalThis.WebSocket(pageTab.webSocketDebuggerUrl);
  let id = 1;
  const pending = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data.toString());
    if (m.method === 'Runtime.consoleAPICalled') {
      console.log('[BROWSER CONSOLE]', m.params.type, m.params.args.map(a => a.value || a.description).join(' '));
    }
    if (m.method === 'Runtime.exceptionThrown') {
      console.log('[BROWSER EXCEPTION]', m.params.exceptionDetails?.text, m.params.exceptionDetails?.exception?.description);
    }
    if (m.id && pending.has(m.id)) {
      const cb = pending.get(m.id);
      pending.delete(m.id);
      cb(m);
    }
  };
  await new Promise(r => ws.onopen = r);

  const send = (method, params = {}) => new Promise(res => {
    const curId = id++;
    pending.set(curId, res);
    ws.send(JSON.stringify({ id: curId, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.reload');

  // Poll for 10s
  for (let i = 0; i < 20; i++) {
    const res = await send('Runtime.evaluate', {
      expression: '({ url: window.location.href, title: document.title, rootLen: document.getElementById("root")?.innerHTML?.length || 0, buttons: Array.from(document.querySelectorAll("button")).map(b => b.innerText.trim()).filter(Boolean) })',
      returnByValue: true
    });
    console.log(`Attempt ${i}:`, res.result?.result?.value);
    if (res.result?.result?.value?.rootLen > 100) break;
    await new Promise(r => setTimeout(r, 500));
  }

  ws.close();
  chrome.kill();
  process.exit(0);
})().catch(e => {
  console.error(e);
  chrome.kill();
  process.exit(1);
});
