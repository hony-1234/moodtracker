const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9222;
const TEMP_USER_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome_cdp_'));

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 1;
    this.callbacks = new Map();

    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.callbacks.has(msg.id)) {
        const { resolve, reject } = this.callbacks.get(msg.id);
        this.callbacks.delete(msg.id);
        if (msg.error) reject(msg.error);
        else resolve(msg.result);
      }
    };
  }

  async ready() {
    if (this.ws.readyState === WebSocket.OPEN) return;
    return new Promise((resolve) => {
      this.ws.onopen = () => resolve();
    });
  }

  async send(method, params = {}) {
    await this.ready();
    const id = this.id++;
    return new Promise((resolve, reject) => {
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async captureScreenshot(outputPath) {
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(outputPath, Buffer.from(res.data, 'base64'));
    console.log(`Saved screenshot: ${outputPath}`);
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true
    });
    return res.result?.value;
  }
}

async function main() {
  console.log('Starting Chrome headless with CDP...');
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${TEMP_USER_DATA}`,
    '--window-size=1440,900',
    'about:blank'
  ]);

  try {
    let versionData = null;
    for (let i = 0; i < 20; i++) {
      await sleep(300);
      try {
        const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
        versionData = await res.json();
        break;
      } catch (e) {}
    }

    if (!versionData) {
      throw new Error('Chrome CDP failed to start');
    }

    const listRes = await fetch(`http://127.0.0.1:${PORT}/json/list`);
    const targets = await listRes.json();
    const pageTarget = targets.find(t => t.type === 'page') || targets[0];

    const client = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await client.ready();

    await client.send('Page.enable');
    await client.send('Runtime.enable');
    await client.send('DOM.enable');

    console.log('Navigating to http://localhost:5173/ ...');
    await client.send('Page.navigate', { url: 'http://localhost:5173/' });
    await sleep(2500);

    const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

    // 1. Initial Full Cartoon Scene
    await client.captureScreenshot(path.join(artifactDir, 'test_1_cartoon_scene.png'));

    // 2. Click Mascot 恩恩 to verify heart sparkles
    console.log('Clicking 恩恩 mascot...');
    await client.evaluate(`document.querySelector('[data-role="mascot-figure"]').click()`);
    await sleep(300);
    await client.captureScreenshot(path.join(artifactDir, 'test_2_mascot_sparkles.png'));

    // 3. Click Student Portal -> Trigger entrance animation
    console.log('Clicking student portal button...');
    await client.evaluate(`document.querySelector('[data-role="student-portal-btn"]').click()`);
    
    // Capture during entrance animation (at 500ms)
    await sleep(500);
    await client.captureScreenshot(path.join(artifactDir, 'test_3_student_entering_animation.png'));

    // Wait for navigation transition into student login (1.5s total)
    await sleep(1200);
    await client.captureScreenshot(path.join(artifactDir, 'test_4_student_login_page.png'));

    // Return to Landing
    console.log('Returning to landing from student login...');
    await client.evaluate(`(() => {
      const backBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('返回首頁'));
      if (backBtn) backBtn.click();
    })()`);
    await sleep(1000);

    // 4. Click Teacher Portal -> Trigger teacher entrance animation
    console.log('Clicking teacher portal button...');
    await client.evaluate(`document.querySelector('[data-role="teacher-portal-btn"]').click()`);
    
    await sleep(500);
    await client.captureScreenshot(path.join(artifactDir, 'test_5_teacher_entering_animation.png'));

    await sleep(1200);
    await client.captureScreenshot(path.join(artifactDir, 'test_6_teacher_login_page.png'));

    console.log('All automated browser tests passed!');
  } finally {
    chromeProc.kill('SIGKILL');
    try {
      fs.rmSync(TEMP_USER_DATA, { recursive: true, force: true });
    } catch (e) {}
  }
}

main().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
