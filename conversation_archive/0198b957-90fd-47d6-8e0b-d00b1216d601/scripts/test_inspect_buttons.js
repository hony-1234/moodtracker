const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_btn_check';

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
    '--remote-debugging-port=9260',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1280,880',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2500));
  const pageTab = await getPageTab(9260);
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
      console.log('LOG:', msg.params.args.map(a => a.value || a.description).join(' '));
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

  console.log('1. Click CHARGING_STATION');
  const res1 = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('button[data-tab="CHARGING_STATION"]');
        return { found: !!btn, text: btn ? btn.innerText : null };
      })()
    `,
    returnByValue: true
  });
  console.log('Charging station btn:', res1.result.value);

  await sendCommand('Runtime.evaluate', {
    expression: `document.querySelector('button[data-tab="CHARGING_STATION"]').click()`
  });

  await new Promise(r => setTimeout(r, 1000));

  console.log('2. Click REPORT btn');
  await sendCommand('Runtime.evaluate', {
    expression: `
      const btn = document.querySelector('button[data-tab="REPORT"]');
      if (btn) btn.click();
    `
  });
  await new Promise(r => setTimeout(r, 1500));

  const repRes = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        return {
          hasReportCardTitle: document.body.innerText.includes('個人情緒進度與報告'),
          headingText: document.querySelector('h2')?.innerText
        };
      })()
    `,
    returnByValue: true
  });
  console.log('After clicking REPORT:', repRes.result.value);

  const resReportPng = await sendCommand('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\test_cartoon_tab_report_verified.png', Buffer.from(resReportPng.data, 'base64'));

  console.log('3. Click DIARIES btn');
  await sendCommand('Runtime.evaluate', {
    expression: `
      const btn = document.querySelector('button[data-tab="DIARIES"]');
      if (btn) btn.click();
    `
  });
  await new Promise(r => setTimeout(r, 1500));

  const diaryRes = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        return {
          hasDiariesTitle: document.body.innerText.includes('心靈日記簿'),
          headingText: document.querySelector('h2')?.innerText
        };
      })()
    `,
    returnByValue: true
  });
  console.log('After clicking DIARIES:', diaryRes.result.value);

  const resDiaryPng = await sendCommand('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:\\Users\\Jerry\\.gemini\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\test_cartoon_tab_diaries_verified.png', Buffer.from(resDiaryPng.data, 'base64'));

  chrome.kill();
  process.exit(0);
}

run().catch(console.error);
