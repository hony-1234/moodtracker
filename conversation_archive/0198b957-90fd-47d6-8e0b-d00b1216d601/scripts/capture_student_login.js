const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

async function run() {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const userDataDir = path.join(__dirname, 'chrome_screenshot_stud');
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--window-size=1280,1100',
    '--remote-debugging-port=9230',
    '--disable-gpu',
    '--no-first-run',
    '--user-data-dir=' + userDataDir,
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  http.get('http://127.0.0.1:9230/json', (res) => {
    let data = '';
    res.on('data', c => data += c);
    res.on('end', () => {
      const tabs = JSON.parse(data);
      const pageTab = tabs.find(t => t.type === 'page');
      if (!pageTab) {
        console.error('No page tab found');
        chrome.kill();
        process.exit(1);
      }
      const ws = new WebSocket(pageTab.webSocketDebuggerUrl);

      ws.onopen = () => {
        ws.send(JSON.stringify({ id: 1, method: 'Runtime.enable' }));
        ws.send(JSON.stringify({ id: 2, method: 'Page.enable' }));
        
        setTimeout(() => {
          ws.send(JSON.stringify({
            id: 3,
            method: 'Runtime.evaluate',
            params: {
              expression: `
                const btns = Array.from(document.querySelectorAll('button'));
                const studBtn = btns.find(b => b.textContent && (b.textContent.includes('學生') || b.textContent.includes('心情登記')));
                if (studBtn) studBtn.click();
                setTimeout(() => {
                  const tabs = Array.from(document.querySelectorAll('button'));
                  const batchTab = tabs.find(b => b.textContent && b.textContent.includes('初小全班代登'));
                  if (batchTab) batchTab.click();
                }, 400);
                true;
              `
            }
          }));

          setTimeout(() => {
            ws.send(JSON.stringify({
              id: 4,
              method: 'Page.captureScreenshot',
              params: { format: 'png' }
            }));
          }, 2000);
        }, 1500);
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id === 4 && msg.result && msg.result.data) {
          const buffer = Buffer.from(msg.result.data, 'base64');
          const outPath = path.join(__dirname, 'student_login_ui.png');
          fs.writeFileSync(outPath, buffer);
          console.log('SUCCESSFULLY SAVED SCREENSHOT:', outPath);
          chrome.kill();
          process.exit(0);
        }
      };
    });
  });
}
run().catch(console.error);
