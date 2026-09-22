const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';
const userDataDir = path.join(os.tmpdir(), 'chrome_responsive_' + Date.now());
const port = 9888;

const chrome = spawn(chromePath, [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  '--disable-gpu',
  '--no-first-run',
  '--window-size=1440,900',
  `--user-data-dir=${userDataDir}`,
  'http://localhost:5173/'
]);

function getPageTab() {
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

async function main() {
  // Wait for Chrome to start
  let pageTab = null;
  for (let i = 0; i < 25; i++) {
    await new Promise(r => setTimeout(r, 300));
    pageTab = await getPageTab();
    if (pageTab) break;
  }

  if (!pageTab) {
    console.error('Failed to connect to Chrome tab');
    chrome.kill();
    return;
  }

  const ws = new globalThis.WebSocket(pageTab.webSocketDebuggerUrl);
  let msgId = 1;
  const pending = new Map();

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(msg.error);
      else resolve(msg.result);
    }
  });

  await new Promise(r => ws.addEventListener('open', r));

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = msgId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');

  // Navigate cleanly and wait
  await send('Page.navigate', { url: 'http://localhost:5173/' });
  await new Promise(r => setTimeout(r, 2000));

  const viewports = [
    { name: 'desktop', width: 1440, height: 900, mobile: false },
    { name: 'tablet', width: 820, height: 1180, mobile: false },
    { name: 'mobile', width: 390, height: 844, mobile: true }
  ];

  for (const vp of viewports) {
    console.log(`\n========================================`);
    console.log(`Testing Viewport: ${vp.name} (${vp.width}x${vp.height})`);
    console.log(`========================================`);

    // Reset to Landing
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const homeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && (b.textContent.includes('校門') || b.textContent.includes('返回首頁')));
          if (homeBtn) homeBtn.click();
        })()
      `
    });

    // Resize viewport dynamically
    await send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 2,
      mobile: vp.mobile
    });

    await new Promise(r => setTimeout(r, 600));

    // 1. Landing Screenshot
    let shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, `final_${vp.name}_1_landing.png`), Buffer.from(shot.data, 'base64'));
    console.log(`Saved final_${vp.name}_1_landing.png`);

    // 2. Click Student Portal -> Gate sequence
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const btn = document.querySelector('[data-role="student-portal-btn"]');
          if (btn) btn.click();
        })()
      `
    });

    // Capture Gate Opening at 1.0s
    await new Promise(r => setTimeout(r, 1000));
    shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, `final_${vp.name}_2_gate.png`), Buffer.from(shot.data, 'base64'));
    console.log(`Saved final_${vp.name}_2_gate.png`);

    // 3. Wait for School Map Login Hub
    await new Promise(r => setTimeout(r, 2200));
    shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, `final_${vp.name}_3_map_login.png`), Buffer.from(shot.data, 'base64'));
    console.log(`Saved final_${vp.name}_3_map_login.png`);

    // 4. Click Option 2 (初小全班代登)
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const tabs = Array.from(document.querySelectorAll('button'));
          const tab2 = tabs.find(b => b.textContent && b.textContent.includes('初小全班代登'));
          if (tab2) tab2.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 400));
    shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, `final_${vp.name}_4_batch_mode.png`), Buffer.from(shot.data, 'base64'));
    console.log(`Saved final_${vp.name}_4_batch_mode.png`);

    // Return to Landing
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const homeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && (b.textContent.includes('校門') || b.textContent.includes('返回校門')));
          if (homeBtn) homeBtn.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 600));

    // 5. Click Teacher Portal
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const teacherBtn = document.querySelector('[data-role="teacher-portal-btn"]');
          if (teacherBtn) teacherBtn.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 1500));
    shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, `final_${vp.name}_5_teacher_login.png`), Buffer.from(shot.data, 'base64'));
    console.log(`Saved final_${vp.name}_5_teacher_login.png`);

    // Return to Landing for next device loop
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const backBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('返回首頁模式選擇'));
          if (backBtn) backBtn.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 600));
  }

  ws.close();
  chrome.kill();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
  console.log('\nAll viewports captured successfully!');
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  chrome.kill();
  process.exit(1);
});
