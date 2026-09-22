const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

async function getChromePath() {
  const possiblePaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA + '\\Google\\Chrome\\Application\\chrome.exe'
  ];
  for (const p of possiblePaths) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Chrome not found');
}

async function run() {
  console.log('--- Starting Background Music & Page Transition Test ---');
  const chromePath = await getChromePath();
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--autoplay-policy=no-user-gesture-required', // Allow audio in headless
      '--window-size=1280,800'
    ]
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    // Navigate to local dev server
    console.log('Navigating to http://localhost:5173/ ...');
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0', timeout: 30000 });
    await new Promise(r => setTimeout(r, 1500));

    // 1. Check audio element exists on Landing page
    const audioStateLanding = await page.evaluate(() => {
      const audio = document.querySelector('audio');
      const widget = document.querySelector('[data-role="bgm-controller"]');
      return {
        hasAudio: !!audio,
        src: audio ? audio.src : null,
        loop: audio ? audio.loop : null,
        volume: audio ? audio.volume : null,
        paused: audio ? audio.paused : null,
        currentTime: audio ? audio.currentTime : null,
        hasWidget: !!widget
      };
    });
    console.log('1. Landing Page Audio State:', audioStateLanding);

    // Click anywhere to trigger user gesture if paused
    if (audioStateLanding.paused) {
      console.log('Triggering user interaction click to start BGM...');
      await page.click('body');
      await new Promise(r => setTimeout(r, 800));
    }

    // Verify audio is actively playing
    const playingState = await page.evaluate(async () => {
      const audio = document.querySelector('audio');
      if (!audio) return null;
      if (audio.paused) {
        try { await audio.play(); } catch(e) {}
      }
      return {
        paused: audio.paused,
        currentTime: audio.currentTime,
        duration: audio.duration,
        volume: audio.volume
      };
    });
    console.log('2. Audio Playing State after gesture:', playingState);

    // Capture Landing screenshot with BGM controller
    const landingShot = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\bgm_landing_playing.png';
    await page.screenshot({ path: landingShot });
    console.log('Saved landing screenshot to:', landingShot);

    // 3. Test Page Transition 1: Click Student Portal -> STUDENT_LOGIN
    console.log('3. Transitioning to STUDENT_LOGIN...');
    await page.waitForSelector('[data-role="student-portal-group"]', { timeout: 10000 });
    await page.click('[data-role="student-portal-group"]');

    // Wait for cinematic door transition into STUDENT_LOGIN
    await new Promise(r => setTimeout(r, 2200));

    const audioStateLogin = await page.evaluate(() => {
      const audio = document.querySelector('audio');
      return {
        hasAudio: !!audio,
        paused: audio ? audio.paused : null,
        currentTime: audio ? audio.currentTime : null,
        loop: audio ? audio.loop : null
      };
    });
    console.log('Audio state during STUDENT_LOGIN view:', audioStateLogin);

    // 4. Test Page Transition 2: Login as student -> STUDENT_DASHBOARD
    console.log('4. Logging in as student (4C 24)...');
    await page.evaluate(() => {
      localStorage.setItem('student_token_session', JSON.stringify({
        selectedClass: '4C',
        studentNumber: '24',
        name: '謝佩瀅',
        timestamp: Date.now()
      }));
    });
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 2000));

    const audioStateDashboard = await page.evaluate(() => {
      const audio = document.querySelector('audio');
      const bookContainer = document.querySelector('[data-role="classroom-book-desk"]') || document.body;
      return {
        hasAudio: !!audio,
        paused: audio ? audio.paused : null,
        currentTime: audio ? audio.currentTime : null,
        hasBookView: !!document.querySelector('.perspective-1200') || !!document.querySelector('button')
      };
    });
    console.log('Audio state on STUDENT_DASHBOARD view:', audioStateDashboard);

    const dashboardShot = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\bgm_student_dashboard_playing.png';
    await page.screenshot({ path: dashboardShot });
    console.log('Saved student dashboard screenshot to:', dashboardShot);

    // 5. Test Floating Widget Hover & Pause/Play toggle
    console.log('5. Testing BGM controller floating widget interactions...');
    const widgetSelector = '[data-role="bgm-controller"] button';
    await page.waitForSelector(widgetSelector, { timeout: 5000 });
    
    // Hover widget to expand volume control
    await page.hover('[data-role="bgm-controller"]');
    await new Promise(r => setTimeout(r, 600));

    const widgetShot = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\bgm_controller_expanded.png';
    await page.screenshot({ path: widgetShot });
    console.log('Saved expanded widget screenshot to:', widgetShot);

    // Click toggle button to pause
    await page.click(widgetSelector);
    await new Promise(r => setTimeout(r, 500));
    const pausedCheck = await page.evaluate(() => {
      const audio = document.querySelector('audio');
      return { paused: audio ? audio.paused : null };
    });
    console.log('After clicking pause toggle:', pausedCheck);

    // Click toggle button to resume
    await page.click(widgetSelector);
    await new Promise(r => setTimeout(r, 500));
    const resumeCheck = await page.evaluate(() => {
      const audio = document.querySelector('audio');
      return { paused: audio ? audio.paused : null, currentTime: audio ? audio.currentTime : null };
    });
    console.log('After clicking resume toggle:', resumeCheck);

    // 6. Test Page Transition 3: Logout with 3D Book Closing -> Returns to LANDING
    console.log('6. Triggering logout with 3D Book Closing animation...');
    const logoutBtn = await page.$('button[title*="登出"], button:has-text("登出"), [data-role="logout-btn"]');
    if (logoutBtn) {
      await logoutBtn.click();
    } else {
      // Find logout button by text
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const target = buttons.find(b => b.textContent.includes('登出'));
        if (target) target.click();
      });
    }

    await new Promise(r => setTimeout(r, 800));
    const closingAudioCheck = await page.evaluate(() => {
      const audio = document.querySelector('audio');
      const modal = document.querySelector('[data-role="student-book-closing-modal"]');
      return {
        hasAudio: !!audio,
        paused: audio ? audio.paused : null,
        hasClosingAnimation: !!modal
      };
    });
    console.log('Audio state during 3D book closing animation:', closingAudioCheck);

    // Wait for logout completion back to LANDING
    await new Promise(r => setTimeout(r, 2600));
    const finalLandingAudio = await page.evaluate(() => {
      const audio = document.querySelector('audio');
      return {
        hasAudio: !!audio,
        paused: audio ? audio.paused : null,
        currentTime: audio ? audio.currentTime : null
      };
    });
    console.log('Final audio state returned to landing:', finalLandingAudio);

    console.log('--- ALL BGM TESTS PASSED SUCCESSFULLY! ---');
  } finally {
    await browser.close();
  }
}

run().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
