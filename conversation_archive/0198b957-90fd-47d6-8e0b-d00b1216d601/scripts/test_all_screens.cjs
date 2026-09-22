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
  await send('Runtime.enable');

  const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

  const viewports = [
    { name: 'pc_desktop_1920x1080', width: 1920, height: 1080, mobile: false },
    { name: 'ipad_portrait_768x1024', width: 768, height: 1024, mobile: true },
    { name: 'mobile_iphone_390x844', width: 390, height: 844, mobile: true }
  ];

  // Test 1: Student Login (MAP_VIEW) with skip animation
  console.log('Testing Student Login Page (MAP_VIEW)...');
  for (const vp of viewports) {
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

    const shotLanding = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, `audit_landing_${vp.name}.png`), Buffer.from(shotLanding.data, 'base64'));
    console.log(`Captured landing page for ${vp.name}`);

    // Click Student button
    await send('Runtime.evaluate', {
      expression: `(() => {
        const btn = document.querySelector('[data-role="student-portal-btn"]');
        if (btn) btn.click();
      })()`
    });
    await sleep(800);

    // Click skip animation if present
    await send('Runtime.evaluate', {
      expression: `(() => {
        const skip = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('跳過'));
        if (skip) skip.click();
      })()`
    });
    await sleep(1500);

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, `audit_login_map_${vp.name}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`Captured login map for ${vp.name}`);
  }

  // Test 2: Student Dashboard
  console.log('\nTesting Student Dashboard...');
  for (const vp of viewports) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 1,
      mobile: vp.mobile
    });

    await send('Runtime.evaluate', {
      expression: `(() => {
        localStorage.setItem('student_token_session', JSON.stringify({
          cls: '3A',
          studentNo: '1',
          view: 'STUDENT_DASHBOARD',
          timestamp: Date.now()
        }));
        window.location.reload();
      })()`
    });
    await sleep(2500);

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, `audit_dashboard_${vp.name}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`Captured dashboard for ${vp.name}`);
  }

  // Test 3: Teacher Dashboard
  console.log('\nTesting Teacher Dashboard...');
  for (const vp of viewports) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 1,
      mobile: vp.mobile
    });

    await send('Runtime.evaluate', {
      expression: `(() => {
        localStorage.removeItem('student_token_session');
        localStorage.setItem('teacher_token_session', JSON.stringify({
          cls: '3A',
          view: 'TEACHER_DASHBOARD',
          role: 'TEACHER'
        }));
        window.location.reload();
      })()`
    });
    await sleep(2500);

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, `audit_teacher_${vp.name}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`Captured teacher dashboard for ${vp.name}`);
  }

  // Clean up session
  await send('Runtime.evaluate', {
    expression: `(() => {
      localStorage.removeItem('student_token_session');
      localStorage.removeItem('teacher_token_session');
      window.location.reload();
    })()`
  });

  console.log('All screens tested successfully!');
  ws.close();
}

run().catch(console.error);
