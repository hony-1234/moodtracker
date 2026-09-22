const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_stamp';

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
    '--remote-debugging-port=9275',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1280,880',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2500));
  const pageTab = await getPageTab(9275);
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

  // Skip welcome card if any
  await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const skip = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('翻開心情手札'));
        if (skip) skip.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1000));

  console.log('Submitting mood stamp...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('蓋上心情印章'));
        if (btn) btn.click();
      })()
    `
  });

  await new Promise(r => setTimeout(r, 3000));

  const pngRes = await sendCommand('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\test_cartoon_stamping_actions.png', Buffer.from(pngRes.data, 'base64'));
  console.log('Saved post-stamping screenshot!');

  chrome.kill();
  process.exit(0);
}

run().catch(console.error);
