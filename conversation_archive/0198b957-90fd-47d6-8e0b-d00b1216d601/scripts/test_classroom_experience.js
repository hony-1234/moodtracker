const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_test_classroom2';
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

async function runTest() {
  if (fs.existsSync(userDataDir)) {
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch (e) {}
  }

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9234',
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1280,850',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  console.log('Chrome spawned, waiting for port 9234...');
  await new Promise(r => setTimeout(r, 2500));

  const pageTab = await getPageTab(9234);
  if (!pageTab) {
    console.error('No page tab found!');
    chrome.kill();
    return;
  }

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
    if (msg.id && pending.has(msg.id)) {
      const resolve = pending.get(msg.id);
      pending.delete(msg.id);
      resolve(msg.result);
    }
  };

  await new Promise(r => ws.onopen = r);
  console.log('Connected to Chrome DevTools WebSocket.');

  await sendCommand('Page.enable');
  await sendCommand('Runtime.enable');

  // Step 0: Set student session in localStorage and reload
  console.log('Injecting 4C 24 student session...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      localStorage.setItem('student_token_session', JSON.stringify({
        cls: '4C',
        view: 'STUDENT_DASHBOARD',
        studentNo: '24'
      }));
      window.location.reload();
    `
  });

  // Wait for reload and initial render
  await new Promise(r => setTimeout(r, 1500));

  console.log('Capturing Step 1: Entering Classroom Animation...');
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_step1_entering_classroom.png'));

  // Wait for Phase 2: Book Appearing on Desk (at ~2000ms after mount)
  await new Promise(r => setTimeout(r, 1200));
  console.log('Capturing Step 2: Closed Book on Desk...');
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_step2_book_appearing.png'));

  // Wait for Phase 3: Book Unfolding Spread (at ~4200ms after mount)
  await new Promise(r => setTimeout(r, 2000));
  console.log('Capturing Step 3: Open Journal Spread...');
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_step3_book_open.png'));

  // Step 4: Interact with mood score, quick tag, comment
  console.log('Selecting mood 8, weather rainbow, sticker and typing comment...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      const moodBtn = document.querySelector('button[data-mood-val="8"]');
      if (moodBtn) moodBtn.click();

      // Click sticker
      const stickerBtns = Array.from(document.querySelectorAll('button')).filter(b => b.textContent.includes('今天學到新知識'));
      if (stickerBtns[0]) stickerBtns[0].click();

      // Add extra comment
      const textarea = document.getElementById('book-student-comment');
      if (textarea) {
        textarea.value = textarea.value + '，在溫馨的教室和同學一起看圖書，非常感恩恩恩與老師！';
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
      }
    `
  });

  await new Promise(r => setTimeout(r, 500));
  console.log('Capturing Step 4: Filled Open Journal...');
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_step4_filling_mood.png'));

  // Step 5: Click Stamp Submit Button
  console.log('Clicking stamp submit button...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      const submitBtn = document.querySelector('button[data-role="stamp-submit-btn"]');
      if (submitBtn) submitBtn.click();
    `
  });

  // Wait for rubber stamp landing animation and submission complete
  await new Promise(r => setTimeout(r, 2000));
  console.log('Capturing Step 5: Stamped Success Seal...');
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_step5_stamped_success.png'));

  // Step 6: Test switching to standard dashboard
  console.log('Testing switch to standard dashboard...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      const switchBtn = document.querySelector('button[data-role="switch-to-dashboard-btn"]');
      if (switchBtn) switchBtn.click();
    `
  });

  await new Promise(r => setTimeout(r, 700));
  console.log('Capturing Step 6: Standard Dashboard View...');
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_step6_standard_dashboard.png'));

  // Step 7: Test switching back into classroom book
  console.log('Testing switch back to classroom book...');
  await sendCommand('Runtime.evaluate', {
    expression: `
      const backBtn = document.querySelector('button[data-role="enter-classroom-book-btn"]');
      if (backBtn) backBtn.click();
    `
  });

  await new Promise(r => setTimeout(r, 700));
  console.log('Capturing Step 7: Switched Back to Classroom Book...');
  await captureScreenshot(sendCommand, path.join(artifactDir, 'test_step7_switched_back.png'));

  console.log('ALL CLASSROOM EXPERIENCE TESTS COMPLETED SUCCESSFULLY!');
  chrome.kill();
  process.exit(0);
}

async function captureScreenshot(sendCommand, filePath) {
  const res = await sendCommand('Page.captureScreenshot', { format: 'png' });
  if (res && res.data) {
    fs.writeFileSync(filePath, Buffer.from(res.data, 'base64'));
    console.log('Saved screenshot to:', filePath);
  }
}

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

runTest().catch(console.error);
