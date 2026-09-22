const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const os = require('os');
const fs = require('fs');

const port = 9777;
const userDataDir = path.join(os.tmpdir(), 'chrome_cdp_' + Date.now());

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

async function main() {
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await new Promise(res => {
    http.get('http://127.0.0.1:' + port + '/json', r => {
      let d = '';
      r.on('data', c => d += c);
      r.on('end', () => res(JSON.parse(d)));
    });
  });
  console.log('Tabs:', tabs.map(t => ({ url: t.url, type: t.type })));
  const pageTab = tabs.find(t => t.type === 'page');
  const ws = new globalThis.WebSocket(pageTab.webSocketDebuggerUrl);

  await new Promise(r => ws.onopen = r);
  console.log('WS opened');

  let id = 1;
  const send = (method, params = {}) => new Promise((res, rej) => {
    const curId = id++;
    const onMsg = (e) => {
      const msg = JSON.parse(e.data.toString());
      if (msg.id === curId) {
        ws.removeEventListener('message', onMsg);
        if (msg.error) console.error('CDP Error for', method, msg.error);
        res(msg.result);
      }
    };
    ws.addEventListener('message', onMsg);
    ws.send(JSON.stringify({ id: curId, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');

  const evalRes = await send('Runtime.evaluate', {
    expression: 'document.title + " | " + document.body.innerText.slice(0, 100)'
  });
  console.log('Page content:', evalRes);

  const shot = await send('Page.captureScreenshot', { format: 'png' });
  console.log('Shot data length:', shot ? (shot.data ? shot.data.length : 'no data') : 'no shot');
  if (shot && shot.data) {
    fs.writeFileSync('C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\desktop_verified_1_landing.png', Buffer.from(shot.data, 'base64'));
    console.log('Saved desktop_verified_1_landing.png successfully!');
  }

  ws.close();
  chrome.kill();
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  chrome.kill();
  process.exit(1);
});
