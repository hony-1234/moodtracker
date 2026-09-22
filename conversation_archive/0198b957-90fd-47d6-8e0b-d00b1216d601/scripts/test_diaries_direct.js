const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_diaries';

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
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9270',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1280,880',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2500));
  const pageTab = await getPageTab(9270);
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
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
    if (msg.method === 'Runtime.consoleAPICalled') {
      console.log('BROWSER LOG:', msg.params.args.map(a => a.value || a.description).join(' '));
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      console.error('BROWSER EXCEPTION:', JSON.stringify(msg.params.exceptionDetails));
    }
    if (msg.id && pending.has(msg.id)) {
      const resolve = pending.get(msg.id);
      pending.delete(msg.id);
      resolve(msg.result);
    }
  };

  await new Promise(r => ws.onopen = r);
  await sendCommand('Page.enable');
  await sendCommand('Runtime.enable');

  await sendCommand('Runtime.evaluate', {
    expression: `
      localStorage.setItem('student_token_session', JSON.stringify({
        cls: 'TEST',
        view: 'STUDENT_DASHBOARD',
        studentNo: '1',
        email: 'hony@mail.gccps.edu.hk'
      }));
      window.location.href = 'http://localhost:5173/';
    `
  });

  await new Promise(r => setTimeout(r, 3000));

  console.log('Directly clicking DIARIES tab...');
  const res = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('button[data-tab="DIARIES"]');
        if (!btn) return 'NO_BUTTON';
        btn.click();
        return 'CLICKED: ' + btn.innerText;
      })()
    `,
    returnByValue: true
  });
  console.log('Click result:', res.result.value);

  await new Promise(r => setTimeout(r, 2000));

  const content = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        return {
          h2: document.querySelector('h2')?.innerText,
          bodySnippet: document.body.innerText.slice(0, 300)
        };
      })()
    `,
    returnByValue: true
  });
  console.log('Content after DIARIES click:', content.result.value);

  const pngRes = await sendCommand('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\test_cartoon_tab_diaries_verified.png', Buffer.from(pngRes.data, 'base64'));
  console.log('Saved verified DIARIES screenshot.');

  chrome.kill();
  process.exit(0);
}

run().catch(console.error);
