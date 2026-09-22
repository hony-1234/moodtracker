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
    '--remote-debugging-port=9232',
    '--disable-gpu',
    '--no-first-run',
    '--user-data-dir=' + userDataDir,
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  http.get('http://127.0.0.1:9232/json', (res) => {
    let data = '';
    res.on('data', c => data += c);
    res.on('end', () => {
      const tabs = JSON.parse(data);
      const pageTab = tabs.find(t => t.type === 'page');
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
                const diaryTab = btns.find(b => b.textContent && b.textContent.includes('4Rs 心靈日記'));
                if (diaryTab) {
                  diaryTab.click();
                  'CLICKED';
                } else {
                  'NOT_FOUND';
                }
              `
            }
          }));

          setTimeout(() => {
            ws.send(JSON.stringify({
              id: 4,
              method: 'Page.captureScreenshot',
              params: { format: 'png' }
            }));
          }, 1500);
        }, 1500);
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id === 4 && msg.result && msg.result.data) {
          const buffer = Buffer.from(msg.result.data, 'base64');
          const outPath = path.join(__dirname, 'student_dashboard_ui.png');
          fs.writeFileSync(outPath, buffer);
          console.log('SAVED DASHBOARD SCREENSHOT:', outPath);
          chrome.kill();
          process.exit(0);
        }
      };
    });
  });
}
run().catch(console.error);
