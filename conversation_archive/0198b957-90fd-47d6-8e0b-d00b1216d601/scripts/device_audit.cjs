const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

function getDevToolsEndpoint() {
  return new Promise((resolve, reject) => {
    http.get('http://localhost:9222/json', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const list = JSON.parse(data);
          const page = list.find(p => p.type === 'page');
          if (page && page.webSocketDebuggerUrl) {
            resolve(page.webSocketDebuggerUrl);
          } else {
            reject(new Error('No debuggable page target found on port 9222'));
          }
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

function launchHeadlessChrome() {
  const chromePaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA + '\\Google\\Chrome\\Application\\chrome.exe'
  ];
  let chosen = chromePaths.find(p => p && fs.existsSync(p));
  if (!chosen) throw new Error('Chrome executable not found');

  const proc = spawn(chosen, [
    '--remote-debugging-port=9222',
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--window-size=1280,800',
    'http://localhost:5173/'
  ], { detached: true, stdio: 'ignore' });
  proc.unref();
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run() {
  let wsUrl;
  try {
    wsUrl = await getDevToolsEndpoint();
  } catch {
    launchHeadlessChrome();
    for (let i = 0; i < 20; i++) {
      await sleep(500);
      try {
        wsUrl = await getDevToolsEndpoint();
        if (wsUrl) break;
      } catch {}
    }
  }

  const ws = new (globalThis.WebSocket || require('ws'))(wsUrl);
  await new Promise(r => ws.onopen = r);

  let id = 1;
  const callbacks = new Map();
  const onMessage = (event) => {
    const raw = typeof event === 'string' ? event : (event.data ? event.data.toString() : event.toString());
    const msg = JSON.parse(raw);
    if (callbacks.has(msg.id)) {
      const { resolve, reject } = callbacks.get(msg.id);
      callbacks.delete(msg.id);
      if (msg.error) reject(msg.error);
      else resolve(msg.result);
    }
  };
  ws.addEventListener('message', onMessage);

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const reqId = id++;
      callbacks.set(reqId, { resolve, reject });
      ws.send(JSON.stringify({ id: reqId, method, params }));
    });
  }

  await send('Page.enable');
  const artifactDir = 'C:/Users/Jerry/.gemini/antigravity/brain/0198b957-90fd-47d6-8e0b-d00b1216d601';

  const viewports = [
    { name: 'pc_desktop_1920x1080', width: 1920, height: 1080, dsf: 1, mobile: false },
    { name: 'pc_laptop_1366x768', width: 1366, height: 768, dsf: 1, mobile: false },
    { name: 'ipad_portrait_768x1024', width: 768, height: 1024, dsf: 2, mobile: true },
    { name: 'ipad_landscape_1024x768', width: 1024, height: 768, dsf: 2, mobile: true },
    { name: 'mobile_iphone_390x844', width: 390, height: 844, dsf: 3, mobile: true },
    { name: 'mobile_compact_375x667', width: 375, height: 667, dsf: 2, mobile: true }
  ];

  console.log('Testing Landing Page across viewports...');
  for (const vp of viewports) {
    console.log(`Setting device metrics: ${vp.name} (${vp.width}x${vp.height})...`);
    await send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 1,
      mobile: vp.mobile
    });

    await send('Page.navigate', { url: 'http://localhost:5173/' });

    // Wait for React to mount
    for (let i = 0; i < 40; i++) {
      const check = await send('Runtime.evaluate', {
        expression: `Boolean(document.querySelector('#root')?.firstElementChild && document.querySelector('img[alt*="校園全景"]')?.complete)`
      });
      if (check.result && check.result.value) {
        break;
      }
      await sleep(250);
    }
    await sleep(1500);

    const evalRes = await send('Runtime.evaluate', {
      expression: `(() => {
        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          hasHorizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
          bodyScrollHeight: document.body.scrollHeight,
          windowHeight: window.innerHeight,
          windowWidth: window.innerWidth
        };
      })()`,
      returnByValue: true
    });

    console.log(`Landing Viewport ${vp.name}:`, JSON.stringify(evalRes.result.value));

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, `audit_landing_${vp.name}.png`), Buffer.from(shot.data, 'base64'));
  }

  // Next, test Student Login page across viewports
  console.log('\nTesting Student Login Page across viewports...');
  for (const vp of [viewports[0], viewports[2], viewports[3], viewports[4]]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 1,
      mobile: vp.mobile
    });
    await send('Page.navigate', { url: 'http://localhost:5173/' });

    for (let i = 0; i < 40; i++) {
      const check = await send('Runtime.evaluate', {
        expression: `Boolean(document.querySelector('#root')?.firstElementChild && document.querySelector('img[alt*="校園全景"]')?.complete)`
      });
      if (check.result && check.result.value) break;
      await sleep(250);
    }
    await sleep(800);

    // Click Student button
    await send('Runtime.evaluate', {
      expression: `(() => {
        const btn = document.querySelector('[data-role="student-portal-btn"]');
        if (btn) btn.click();
      })()`
    });
    await sleep(2000);

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, `audit_login_${vp.name}.png`), Buffer.from(shot.data, 'base64'));
  }

  // Next, test Classroom Book Experience across viewports
  console.log('\nTesting Classroom Book Experience across viewports...');
  for (const vp of [viewports[0], viewports[2], viewports[3], viewports[4]]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 1,
      mobile: vp.mobile
    });

    await send('Runtime.evaluate', {
      expression: `(() => {
        localStorage.setItem('student_token_session', JSON.stringify({
          studentNumber: '1',
          selectedClass: '4C',
          timestamp: Date.now()
        }));
        window.location.reload();
      })()`
    });
    await sleep(2200);

    // If on cover, click to open
    await send('Runtime.evaluate', {
      expression: `(() => {
        const openBtn = document.querySelector('[data-role="click-to-open-btn"]') || document.querySelector('img[alt*="心情"]');
        if (openBtn) openBtn.click();
      })()`
    });
    await sleep(1500);

    const evalRes = await send('Runtime.evaluate', {
      expression: `(() => {
        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          hasHorizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
          bodyScrollHeight: document.body.scrollHeight,
          windowHeight: window.innerHeight
        };
      })()`,
      returnByValue: true
    });

    console.log(`Classroom Book Viewport ${vp.name}:`, JSON.stringify(evalRes.result.value));
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, `audit_classroom_${vp.name}.png`), Buffer.from(shot.data, 'base64'));
  }

  // Clean up localStorage session so state is clean
  await send('Runtime.evaluate', { expression: `localStorage.removeItem('student_token_session');` });

  ws.close();
  console.log('\nDevice audit completed successfully!');
}

run().catch(err => {
  console.error('Error in device audit:', err);
  process.exit(1);
});
