const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_screenshot_stud2';
const targetUrl = 'http://localhost:5173/';
const scratchDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch';

async function main() {
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9225',
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--window-size=1280,1080',
    targetUrl
  ]);

  console.log('Chrome launched on port 9225');
  await new Promise(r => setTimeout(r, 2500));

  const pageTarget = await new Promise((resolve, reject) => {
    http.get('http://127.0.0.1:9225/json', res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const list = JSON.parse(data);
          resolve(list.find(t => t.type === 'page'));
        } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });

  const wsUrl = pageTarget.webSocketDebuggerUrl;
  const ws = new WebSocket(wsUrl);

  await new Promise(r => { ws.onopen = r; });
  let msgId = 1;

  function sendCmd(method, params = {}) {
    return new Promise(resolve => {
      const id = msgId++;
      const handler = (evt) => {
        const msg = JSON.parse(evt.data);
        if (msg.id === id) {
          ws.removeEventListener('message', handler);
          resolve(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await sendCmd('Page.enable');
  await sendCmd('Runtime.enable');

  async function takeScreenshot(filename) {
    const res = await sendCmd('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(res.data, 'base64');
    fs.writeFileSync(path.join(scratchDir, filename), buf);
    console.log(`Saved screenshot: ${filename} (${buf.length} bytes)`);
  }

  async function evalJs(expr) {
    return await sendCmd('Runtime.evaluate', { expression: expr, returnByValue: true });
  }

  // 1. Clear session and reload
  await evalJs(`
    localStorage.clear();
    window.location.reload();
  `);
  await new Promise(r => setTimeout(r, 2000));

  // Click Student Portal from Landing
  await evalJs(`
    const btn = document.getElementById('portal-student');
    if (btn) {
      btn.click();
    } else {
      console.error('portal-student not found');
    }
  `);
  await new Promise(r => setTimeout(r, 1500));

  // Screenshot 1: Student Terminal Option 1 (Student Login)
  await takeScreenshot('student_terminal_opt1.png');

  // Switch to Option 2 (Teacher Insert)
  await evalJs(`
    const buttons = Array.from(document.querySelectorAll('button'));
    const opt2 = buttons.find(b => b.innerText && b.innerText.includes('Option 2: 老師代登記'));
    if (opt2) opt2.click();
  `);
  await new Promise(r => setTimeout(r, 800));

  // Screenshot 2: Student Terminal Option 2 (Teacher Insert)
  await takeScreenshot('student_terminal_opt2.png');

  // Select class 1A and click "進入 1A 班單一頁面快速登分"
  await evalJs(`
    const sel = document.getElementById('teacher-batch-class-select');
    if (sel) {
      sel.value = '1A';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
  `);
  await new Promise(r => setTimeout(r, 500));

  await evalJs(`
    const submitBtn = Array.from(document.querySelectorAll('button[type="submit"]')).find(b => b.innerText && b.innerText.includes('單一頁面快速登分'));
    if (submitBtn) submitBtn.click();
  `);
  await new Promise(r => setTimeout(r, 2000));

  // Screenshot 3: Single Page Teacher Insert (Class 1A with real student names)
  await takeScreenshot('teacher_single_page_1A.png');

  // Switch class to 4A (senior form) on the single page!
  await evalJs(`
    const classSel = document.querySelector('select');
    if (classSel) {
      classSel.value = '4A';
      classSel.dispatchEvent(new Event('change', { bubbles: true }));
    }
  `);
  await new Promise(r => setTimeout(r, 2000));

  // Screenshot 4: Single Page Teacher Insert for senior class 4A
  await takeScreenshot('teacher_single_page_4A.png');

  ws.close();
  chrome.kill();
  console.log('Verification finished successfully.');
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
