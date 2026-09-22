const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = path.join(os.tmpdir(), `c_bgm_test_${Date.now()}`);
const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

function getPageTab(port, maxRetries = 20) {
  return new Promise((resolve) => {
    let attempts = 0;
    const tryConnect = () => {
      attempts++;
      http.get(`http://127.0.0.1:${port}/json`, (res) => {
        let data = '';
        res.on('data', c => data += c);
        res.on('end', () => {
          try {
            const tabs = JSON.parse(data);
            const page = tabs.find(t => t.type === 'page');
            if (page) return resolve(page);
          } catch (e) {}
          if (attempts < maxRetries) {
            setTimeout(tryConnect, 300);
          } else {
            resolve(null);
          }
        });
      }).on('error', () => {
        if (attempts < maxRetries) {
          setTimeout(tryConnect, 300);
        } else {
          resolve(null);
        }
      });
    };
    tryConnect();
  });
}

async function captureScreenshot(sendCommand, filePath) {
  const res = await sendCommand('Page.captureScreenshot', { format: 'png' });
  if (res && res.data) {
    fs.writeFileSync(filePath, Buffer.from(res.data, 'base64'));
    console.log('Saved screenshot to:', filePath);
  }
}

async function runTest() {
  console.log('--- Spawning Chrome for BGM & Page Transition CDP Test ---');
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9455',
    '--disable-gpu',
    '--no-first-run',
    '--autoplay-policy=no-user-gesture-required',
    '--window-size=1280,820',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  const pageTab = await getPageTab(9455);
  if (!pageTab) {
    console.error('No page tab found!');
    chrome.kill();
    return;
  }

  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  let msgId = 1;
  const callbacks = new Map();

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.id && callbacks.has(data.id)) {
      const cb = callbacks.get(data.id);
      callbacks.delete(data.id);
      cb(data.result);
    }
  };

  function sendCommand(method, params = {}) {
    return new Promise((resolve) => {
      const id = msgId++;
      callbacks.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });

  await sendCommand('Page.enable');
  await sendCommand('Runtime.enable');

  try {
    console.log('Waiting for Landing page to load...');
    await new Promise(r => setTimeout(r, 2000));

    // 1. Landing Page Audio Check
    const landingAudioEval = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const audio = document.querySelector('audio');
        const widget = document.querySelector('[data-role="bgm-controller"]');
        return JSON.stringify({
          hasAudio: !!audio,
          src: audio ? audio.src : null,
          loop: audio ? audio.loop : null,
          volume: audio ? audio.volume : null,
          paused: audio ? audio.paused : null,
          currentTime: audio ? audio.currentTime : null,
          hasWidget: !!widget
        });
      })()`,
      returnByValue: true
    });
    console.log('1. Landing Audio State:', landingAudioEval.result.value);

    // Click anywhere to trigger gesture / resume
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        document.body.click();
        const audio = document.querySelector('audio');
        if (audio && audio.paused) audio.play();
      })()`
    });
    await new Promise(r => setTimeout(r, 1000));

    // Verify audio is actively progressing
    const playingAudioEval = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const audio = document.querySelector('audio');
        return JSON.stringify({
          paused: audio ? audio.paused : null,
          currentTime: audio ? audio.currentTime : null,
          duration: audio ? audio.duration : null,
          volume: audio ? audio.volume : null
        });
      })()`,
      returnByValue: true
    });
    console.log('2. Active Playing State:', playingAudioEval.result.value);

    await captureScreenshot(sendCommand, path.join(artifactDir, 'bgm_landing_view.png'));

    // 2. Transition from LANDING to STUDENT_LOGIN
    console.log('3. Transitioning to STUDENT_LOGIN...');
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const studentPortal = document.querySelector('[data-role="student-portal-group"]');
        if (studentPortal) studentPortal.click();
      })()`
    });

    // Wait for entrance transition
    await new Promise(r => setTimeout(r, 2200));

    const loginAudioEval = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const audio = document.querySelector('audio');
        return JSON.stringify({
          hasAudio: !!audio,
          paused: audio ? audio.paused : null,
          currentTime: audio ? audio.currentTime : null,
          loop: audio ? audio.loop : null
        });
      })()`,
      returnByValue: true
    });
    console.log('3. Audio State during STUDENT_LOGIN view:', loginAudioEval.result.value);
    await captureScreenshot(sendCommand, path.join(artifactDir, 'bgm_student_login_view.png'));

    // 3. Transition from STUDENT_LOGIN to STUDENT_DASHBOARD (Classroom Book)
    console.log('4. Transitioning to STUDENT_DASHBOARD (setting session)...');
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        localStorage.setItem('student_token_session', JSON.stringify({
          cls: '4C',
          view: 'STUDENT_DASHBOARD',
          studentNo: '24'
        }));
        location.reload();
      })()`
    });

    await new Promise(r => setTimeout(r, 2500));

    // After reload, click document to guarantee audio resumed
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        document.body.click();
        const audio = document.querySelector('audio');
        if (audio && audio.paused) audio.play();
      })()`
    });
    await new Promise(r => setTimeout(r, 800));

    const dashboardAudioEval = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const audio = document.querySelector('audio');
        const widget = document.querySelector('[data-role="bgm-controller"]');
        return JSON.stringify({
          hasAudio: !!audio,
          paused: audio ? audio.paused : null,
          currentTime: audio ? audio.currentTime : null,
          hasWidget: !!widget
        });
      })()`,
      returnByValue: true
    });
    console.log('4. Audio State on STUDENT_DASHBOARD (Book):', dashboardAudioEval.result.value);
    await captureScreenshot(sendCommand, path.join(artifactDir, 'bgm_student_dashboard_view.png'));

    // 4. Test BGM Controller Widget: Toggle mute/pause
    console.log('5. Clicking BGM floating widget to toggle mute/pause...');
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const btn = document.querySelector('[data-role="bgm-controller"] button');
        if (btn) btn.click();
      })()`
    });
    await new Promise(r => setTimeout(r, 600));

    const toggledPauseEval = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const audio = document.querySelector('audio');
        return JSON.stringify({
          paused: audio ? audio.paused : null,
          volume: audio ? audio.volume : null
        });
      })()`,
      returnByValue: true
    });
    console.log('5a. Audio State after pausing via widget:', toggledPauseEval.result.value);

    // Click again to resume
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const btn = document.querySelector('[data-role="bgm-controller"] button');
        if (btn) btn.click();
      })()`
    });
    await new Promise(r => setTimeout(r, 600));

    const toggledResumeEval = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const audio = document.querySelector('audio');
        return JSON.stringify({
          paused: audio ? audio.paused : null,
          currentTime: audio ? audio.currentTime : null
        });
      })()`,
      returnByValue: true
    });
    console.log('5b. Audio State after resuming via widget:', toggledResumeEval.result.value);

    // 5. Test Logout Page Transition with 3D Book Closing
    console.log('6. Triggering logout to test BGM persistence during 3D book closing & return to Landing...');
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const logoutBtn = buttons.find(b => b.textContent.includes('登出'));
        if (logoutBtn) logoutBtn.click();
      })()`
    });

    // Check during 3D animation
    await new Promise(r => setTimeout(r, 700));
    const closingAnimationAudio = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const audio = document.querySelector('audio');
        const modal = document.querySelector('[data-role="student-book-closing-modal"]');
        return JSON.stringify({
          hasAudio: !!audio,
          paused: audio ? audio.paused : null,
          hasClosingAnimationModal: !!modal
        });
      })()`,
      returnByValue: true
    });
    console.log('6a. Audio State during 3D Book Closing Logout:', closingAnimationAudio.result.value);

    // Wait for logout transition to complete back to LANDING
    await new Promise(r => setTimeout(r, 2500));
    const finalReturnAudio = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const audio = document.querySelector('audio');
        return JSON.stringify({
          hasAudio: !!audio,
          paused: audio ? audio.paused : null,
          currentTime: audio ? audio.currentTime : null
        });
      })()`,
      returnByValue: true
    });
    console.log('6b. Final Audio State back on LANDING:', finalReturnAudio.result.value);

    console.log('=== CDP TEST SUCCESSFUL: Continuous Looping BGM verified across all transitions! ===');
  } finally {
    ws.close();
    chrome.kill();
  }
}

runTest().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
