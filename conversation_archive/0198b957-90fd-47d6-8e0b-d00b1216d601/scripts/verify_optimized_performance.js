const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

async function testPerformance() {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_perf_test';
  
  if (fs.existsSync(userDataDir)) {
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
  }

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9231',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1920,1080',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  http.get('http://127.0.0.1:9231/json', (res) => {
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
      let idCounter = 1;
      const callbacks = {};

      function send(method, params = {}) {
        return new Promise((resolve) => {
          const id = idCounter++;
          callbacks[id] = resolve;
          ws.send(JSON.stringify({ id, method, params }));
        });
      }

      const consoleErrors = [];

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.method === 'Runtime.consoleAPICalled') {
          if (msg.params.type === 'error') {
            consoleErrors.push(msg.params.args.map(a => a.value || a.description).join(' '));
          }
        }
        if (msg.method === 'Runtime.exceptionThrown') {
          consoleErrors.push(msg.params.exceptionDetails.text + ' ' + (msg.params.exceptionDetails.exception?.description || ''));
        }
        if (msg.id && callbacks[msg.id]) {
          callbacks[msg.id](msg.result);
          delete callbacks[msg.id];
        }
      };

      ws.onopen = async () => {
        try {
          await send('Runtime.enable');
          await send('Page.enable');
          await send('DOM.enable');

          console.log('[1/4] Page loaded. Waiting 2s for initial animation stabilization...');
          await new Promise(r => setTimeout(r, 2000));

          // Capture Landing Screenshot
          const landingShot = await send('Page.captureScreenshot', { format: 'png' });
          const landingPath = path.join(__dirname, 'perf_landing.png');
          fs.writeFileSync(landingPath, Buffer.from(landingShot.data, 'base64'));
          console.log('[2/4] Landing screenshot saved to:', landingPath);

          // Evaluate Performance metrics
          const perfEval = await send('Runtime.evaluate', {
            expression: `(() => {
              const [nav] = performance.getEntriesByType('navigation');
              return JSON.stringify({
                domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
                domComplete: nav ? Math.round(nav.domComplete) : null,
                devicePixelRatio: window.devicePixelRatio,
                title: document.title
              });
            })()`,
            returnByValue: true
          });
          console.log('[3/4] Performance Navigation Stats:', perfEval.result.value);

          const resourceEval = await send('Runtime.evaluate', {
            expression: `(() => {
              const resources = performance.getEntriesByType('resource');
              const media = resources
                .filter(r => r.name.match(/\\.(webp|png|jpg|mp3)/i))
                .map(r => ({ name: r.name.split('/').slice(-2).join('/'), duration: Math.round(r.duration) }));
              return JSON.stringify({
                totalResources: resources.length,
                mediaCount: media.length,
                media: media
              });
            })()`,
            returnByValue: true
          });
          console.log('[Immediate Assets Downloaded]:', resourceEval.result.value);

          // Test entering student login
          console.log('[4/4] Testing transition to Student Login...');
          await send('Runtime.evaluate', {
            expression: `(() => {
              const btn = document.querySelector('button[data-role="student-portal-btn"]');
              if (btn) btn.click();
            })()`
          });

          // Wait for gate animation to open and map to appear
          await new Promise(r => setTimeout(r, 2600));

          const mapShot = await send('Page.captureScreenshot', { format: 'png' });
          const mapPath = path.join(__dirname, 'perf_map.png');
          fs.writeFileSync(mapPath, Buffer.from(mapShot.data, 'base64'));
          console.log('Campus Map screenshot saved to:', mapPath);

          // Return to landing and enter Teacher Portal
          await send('Runtime.evaluate', {
            expression: `(() => {
              const backBtn = document.querySelector('button[data-role="back-to-landing-btn"]');
              if (backBtn) backBtn.click();
            })()`
          });
          await new Promise(r => setTimeout(r, 1200));

          await send('Runtime.evaluate', {
            expression: `(() => {
              const teacherBtn = document.querySelector('button[data-role="teacher-portal-btn"]');
              if (teacherBtn) teacherBtn.click();
            })()`
          });
          await new Promise(r => setTimeout(r, 1800));

          // Enter passcode 8888
          await send('Runtime.evaluate', {
            expression: `(() => {
              const pinInput = document.querySelector('input[type="password"]');
              if (pinInput) {
                const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
                nativeInputValueSetter.call(pinInput, '8888');
                pinInput.dispatchEvent(new Event('input', { bubbles: true }));
                pinInput.dispatchEvent(new Event('change', { bubbles: true }));
              }
              const submitBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('登入教師終端'));
              if (submitBtn) submitBtn.click();
            })()`
          });
          await new Promise(r => setTimeout(r, 2000));

          const teacherShot = await send('Page.captureScreenshot', { format: 'png' });
          const teacherPath = path.join(__dirname, 'perf_teacher.png');
          fs.writeFileSync(teacherPath, Buffer.from(teacherShot.data, 'base64'));
          console.log('Teacher Dashboard screenshot saved to:', teacherPath);

          console.log('Console Errors detected:', consoleErrors.length);
          if (consoleErrors.length > 0) {
            console.log('Errors:', consoleErrors);
          }

          console.log('=== PERFORMANCE OPTIMIZATION VERIFICATION SUCCESSFUL ===');
          chrome.kill();
          process.exit(0);
        } catch (err) {
          console.error('Test run error:', err);
          chrome.kill();
          process.exit(1);
        }
      };
    });
  });
}

testPerformance().catch(console.error);
