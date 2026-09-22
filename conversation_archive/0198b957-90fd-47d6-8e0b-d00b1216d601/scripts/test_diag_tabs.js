const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_diag';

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

async function runDiag() {
  if (fs.existsSync(userDataDir)) {
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
  }

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9255',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1280,880',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2500));
  const pageTab = await getPageTab(9255);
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
      console.log('BROWSER CONSOLE:', msg.params.args.map(a => a.value || a.description).join(' '));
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

  const checkTabs = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const buttons = Array.from(document.querySelectorAll('button[data-tab]')).map(b => ({
          tab: b.getAttribute('data-tab'),
          text: b.innerText,
          visible: b.offsetParent !== null
        }));
        return JSON.stringify(buttons);
      })()
    `
  });
  console.log('Found buttons:', checkTabs.result.value);

  console.log('Clicking REPORT...');
  const clickResult = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('button[data-tab="REPORT"]');
        if (!btn) return 'NO_BTN';
        btn.click();
        return 'CLICKED';
      })()
    `
  });
  console.log('Click result:', clickResult.result.value);

  await new Promise(r => setTimeout(r, 1000));

  const contentCheck = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        return {
          hasReportHeading: document.body.innerText.includes('個人情緒進度與報告'),
          hasChargingStationHeading: document.body.innerText.includes('4R 心靈充電站'),
          hasDiariesHeading: document.body.innerText.includes('心靈日記')
        };
      })()
    `
  });
  console.log('After REPORT click content check:', contentCheck.result.value);

  console.log('Clicking DIARIES...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      const btn = document.querySelector('button[data-tab="DIARIES"]');
      if (btn) btn.click();
    `
  });
  await new Promise(r => setTimeout(r, 1000));

  const diariesCheck = await sendCommand('Runtime.evaluate', {
    expression: `
      (() => {
        return {
          hasReportHeading: document.body.innerText.includes('個人情緒進度與報告'),
          hasChargingStationHeading: document.body.innerText.includes('4R 心靈充電站'),
          hasDiariesHeading: document.body.innerText.includes('心靈日記簿')
        };
      })()
    `
  });
  console.log('After DIARIES click content check:', diariesCheck.result.value);

  chrome.kill();
  process.exit(0);
}

runDiag().catch(e => {
  console.error(e);
  process.exit(1);
});
