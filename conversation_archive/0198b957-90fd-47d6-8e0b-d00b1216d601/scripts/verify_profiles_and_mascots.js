const http = require('http');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_profiles_test';
const port = 9228;

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch(e) { resolve(data); }
      });
    }).on('error', reject);
  });
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function run() {
  const chromeProcess = spawn(chromePath, [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--headless=new',
    '--window-size=1280,1024',
    'about:blank'
  ]);

  console.log(`Chrome launched on port ${port}`);
  await sleep(1500);

  const targets = await get(`http://localhost:${port}/json`);
  const pageTarget = targets.find(t => t.type === 'page');
  const wsUrl = pageTarget.webSocketDebuggerUrl;

  const WebSocket = require('C:\\Users\\Jerry\\.gemini\\antigravity\\scratch\\moodtracker\\node_modules\\ws');
  const ws = new WebSocket(wsUrl);

  await new Promise(r => ws.on('open', r));

  let idSeq = 1;
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = idSeq++;
      const msgHandler = (data) => {
        const resp = JSON.parse(data);
        if (resp.id === id) {
          ws.off('message', msgHandler);
          if (resp.error) reject(resp.error);
          else resolve(resp.result);
        }
      };
      ws.on('message', msgHandler);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await send('Page.enable');
  await send('Runtime.enable');

  console.log('1. Navigating to http://localhost:5173...');
  await send('Page.navigate', { url: 'http://localhost:5173' });
  await sleep(2500);

  // Check landing page mascots
  const landingMascotCheck = await send('Runtime.evaluate', {
    expression: `(() => {
      const imgs = Array.from(document.querySelectorAll('img')).map(img => img.src);
      return {
        hasOldGenMascots: imgs.some(src => src.includes('enen_graduation') || src.includes('enen_music')),
        hasOldPreviousYearMascots: imgs.some(src => src.includes('些些') || src.includes('堅堅') || src.includes('尊重鳥')),
        authenticMascots: imgs.filter(src => src.includes('enen_') || src.includes('學校圖檔'))
      };
    })()`,
    returnByValue: true
  });
  console.log('Landing page mascot audit:', landingMascotCheck.result.value);

  // Click on Teacher Portal
  console.log('2. Clicking Teacher Portal...');
  await send('Runtime.evaluate', {
    expression: `document.getElementById('portal-teacher').click()`
  });
  await sleep(1000);

  // Select 4A and enter password
  console.log('3. Logging into Class 4A...');
  await send('Runtime.evaluate', {
    expression: `(() => {
      function setReactVal(el, val, evtType) {
        const proto = el instanceof HTMLSelectElement ? window.HTMLSelectElement.prototype : window.HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, val);
        el.dispatchEvent(new Event(evtType, { bubbles: true }));
      }
      const select = document.querySelector('select');
      setReactVal(select, '4A', 'change');
      const pwd = document.querySelector('input[type="password"]');
      setReactVal(pwd, '4a4a', 'input');
      document.querySelector('button[type="submit"]').click();
    })()`
  });
  await sleep(3000);

  // Click on 學生檔案 tab
  console.log('4. Clicking 學生檔案 tab in Class 4A dashboard...');
  const clickTabRes = await send('Runtime.evaluate', {
    expression: `(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const profileBtn = btns.find(b => b.textContent && b.textContent.includes('學生檔案'));
      if (profileBtn) {
        profileBtn.click();
        return { found: true, text: profileBtn.textContent.trim() };
      }
      return { found: false, allBtns: btns.map(b => b.textContent.trim()) };
    })()`,
    returnByValue: true
  });
  console.log('Found & clicked Profiles Tab:', clickTabRes.result.value);
  await sleep(2000);

  // Audit Class 4A Profiles View
  const class4aAudit = await send('Runtime.evaluate', {
    expression: `(() => {
      const body = document.body.innerText;
      return {
        has4aHeader: body.includes('4A 班學生身心成長檔案'),
        hasWholeSchoolSelectorPill: body.includes('全校 (572人)'),
        cardsCount: document.querySelectorAll('.grid > div').length,
        hasSearchInput: !!document.querySelector('input[placeholder*="搜尋"]')
      };
    })()`,
    returnByValue: true
  });
  console.log('Class 4A Profiles view result:', class4aAudit.result.value);

  // Take screenshot of Class 4A profiles
  const scr4a = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\class4a_profiles.png', Buffer.from(scr4a.data, 'base64'));
  console.log('Saved screenshot of 4A Profiles to scratch/class4a_profiles.png');

  // Logout
  console.log('\n5. Logging out of 4A and logging into Safety Centre (GCCPS)...');
  await send('Runtime.evaluate', {
    expression: `(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const logoutBtn = btns.find(b => b.textContent && (b.textContent.includes('登出') || b.textContent.includes('切換')));
      if (logoutBtn) logoutBtn.click();
    })()`
  });
  await sleep(1500);

  // Click Teacher Portal again
  await send('Runtime.evaluate', {
    expression: `document.getElementById('portal-teacher').click()`
  });
  await sleep(1500);

  // Login as GCCPS
  await send('Runtime.evaluate', {
    expression: `(() => {
      function setReactVal(el, val, evtType) {
        const proto = el instanceof HTMLSelectElement ? window.HTMLSelectElement.prototype : window.HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, val);
        el.dispatchEvent(new Event(evtType, { bubbles: true }));
      }
      const select = document.querySelector('select');
      setReactVal(select, 'GCCPS', 'change');
      const pwd = document.querySelector('input[type="password"]');
      setReactVal(pwd, 'gccpsgccps', 'input');
      document.querySelector('button[type="submit"]').click();
    })()`
  });
  await sleep(3000);

  // Click 學生檔案 tab in Safety Centre
  console.log('6. Clicking 學生檔案 in Safety Centre...');
  const clickTabGccpsRes = await send('Runtime.evaluate', {
    expression: `(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const profileBtn = btns.find(b => b.textContent && b.textContent.includes('學生檔案'));
      if (profileBtn) {
        profileBtn.click();
        return { found: true, text: profileBtn.textContent.trim() };
      }
      return { found: false, allBtns: btns.map(b => b.textContent.trim()) };
    })()`,
    returnByValue: true
  });
  console.log('Found & clicked Profiles Tab in Safety Centre:', clickTabGccpsRes.result.value);
  await sleep(2000);

  // Scroll to Profiles root
  await send('Runtime.evaluate', {
    expression: `document.getElementById('student-profiles-root')?.scrollIntoView({ behavior: 'instant', block: 'start' })`
  });
  await sleep(1000);

  // Audit Safety Centre Profiles View
  const gccpsAudit = await send('Runtime.evaluate', {
    expression: `(() => {
      const body = document.body.innerText;
      const classPills = Array.from(document.querySelectorAll('button')).filter(b => /^[1-6][A-D]\s*\(\d+\)/.test(b.textContent.trim()));
      return {
        hasWholeSchoolHeader: body.includes('全校學生名冊') || body.includes('全校各級學生之個人檔案'),
        hasWholeSchoolPill: body.includes('全校總名冊 (572人)'),
        classPillsCount: classPills.length,
        classPillSample: classPills.slice(0, 5).map(b => b.textContent.trim())
      };
    })()`,
    returnByValue: true
  });
  console.log('Safety Centre Profiles view result:', gccpsAudit.result.value);

  // Test clicking class pill '2A' in Safety Centre
  console.log('7. Clicking class pill 2A in Safety Centre...');
  const click2ARes = await send('Runtime.evaluate', {
    expression: `(() => {
      const pills = Array.from(document.querySelectorAll('button')).filter(b => b.textContent.includes('2A'));
      if (pills.length > 0) {
        pills[0].click();
        return { clicked: true, text: pills[0].textContent.trim() };
      }
      return { clicked: false };
    })()`,
    returnByValue: true
  });
  console.log('Clicked 2A filter:', click2ARes.result.value);
  await sleep(1000);

  // Take screenshot of Safety Centre profiles scrolled into view
  const scrGccps = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\gccps_profiles.png', Buffer.from(scrGccps.data, 'base64'));
  console.log('Saved screenshot of Safety Centre Profiles to scratch/gccps_profiles.png');

  // Test opening a student modal drawer
  console.log('8. Clicking first student card to open detailed profile modal...');
  const openModalRes = await send('Runtime.evaluate', {
    expression: `(() => {
      const card = document.querySelector('[data-testid="student-profile-card"]');
      if (card) {
        card.click();
        return { clicked: true, title: card.innerText.slice(0, 40) };
      }
      return { clicked: false };
    })()`,
    returnByValue: true
  });
  console.log('Card clicked:', openModalRes.result.value);
  await sleep(1500);

  // Check modal content
  const modalAudit = await send('Runtime.evaluate', {
    expression: `(() => {
      const body = document.body.innerText;
      return {
        hasModal: body.includes('學生個人身心成長檔案') || body.includes('官方電子郵件'),
        hasComprehensiveReportBtn: body.includes('開啟雙軌式全人報告')
      };
    })()`,
    returnByValue: true
  });
  console.log('Student Modal Drawer Audit:', modalAudit.result.value);

  const scrModal = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\student_modal.png', Buffer.from(scrModal.data, 'base64'));
  console.log('Saved screenshot of Student Modal to scratch/student_modal.png');

  console.log('\n✅ ALL PROFILE & MASCOT CHECKS COMPLETED!');

  ws.close();
  chromeProcess.kill();
}

run().catch(err => {
  console.error('Error running test:', err);
  process.exit(1);
});
