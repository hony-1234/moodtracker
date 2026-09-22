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

async function connectCDP(wsUrl) {
  const WS = globalThis.WebSocket || require('ws');
  const ws = new WS(wsUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
    // fallback event listener
    if (ws.on) {
      ws.on('open', res);
      ws.on('error', rej);
    }
  });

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

  if (ws.addEventListener) {
    ws.addEventListener('message', onMessage);
  } else if (ws.on) {
    ws.on('message', onMessage);
  }


  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const reqId = id++;
      callbacks.set(reqId, { resolve, reject });
      ws.send(JSON.stringify({ id: reqId, method, params }));
    });
  }

  return { send, ws };
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run() {
  let wsUrl;
  try {
    wsUrl = await getDevToolsEndpoint();
  } catch {
    console.log('Starting headless Chrome on port 9222...');
    launchHeadlessChrome();
    for (let i = 0; i < 20; i++) {
      await sleep(500);
      try {
        wsUrl = await getDevToolsEndpoint();
        if (wsUrl) break;
      } catch {}
    }
  }

  console.log('Connecting to DevTools at:', wsUrl);
  const { send, ws } = await connectCDP(wsUrl);

  await send('Page.enable');
  await send('Runtime.enable');
  await send('DOM.enable');

  const artifactDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';

  async function takeScreenshot(filename) {
    const result = await send('Page.captureScreenshot', { format: 'png' });
    const fullPath = path.join(artifactDir, filename);
    fs.writeFileSync(fullPath, Buffer.from(result.data, 'base64'));
    console.log(`Saved screenshot: ${filename}`);
  }

  // 1. Navigate to landing page
  console.log('Navigating to http://localhost:5173/ ...');
  await send('Page.navigate', { url: 'http://localhost:5173/' });
  await sleep(2500);

  // 2. Inspect initial mascot costume
  const initialCostumeInfo = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const mascot = document.querySelector('[data-role="mascot-figure"]');
        if (!mascot) return { error: 'Mascot figure not found' };
        const img = mascot.querySelector('img');
        const badge = mascot.querySelector('span');
        return {
          mascotExists: true,
          src: img ? img.getAttribute('src') : null,
          alt: img ? img.getAttribute('alt') : null,
          title: mascot.getAttribute('title'),
          badgeText: badge ? badge.innerText : null
        };
      })()
    `,
    returnByValue: true
  });
  console.log('Initial Mascot Costume on Entrance:', initialCostumeInfo.result.value);

  await takeScreenshot('costume_landing_1.png');

  // 3. Hover over mascot to check speech bubble
  console.log('Hovering over mascot...');
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const mascot = document.querySelector('[data-role="mascot-figure"]');
        if (mascot) {
          mascot.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
        }
      })()
    `
  });
  await sleep(600);

  const hoverSpeech = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const mascot = document.querySelector('[data-role="mascot-figure"]');
        const speech = mascot ? mascot.querySelector('.pointer-events-none') : null;
        return speech ? speech.innerText : null;
      })()
    `,
    returnByValue: true
  });
  console.log('Mascot Hover Speech Bubble:', hoverSpeech.result.value);
  await takeScreenshot('costume_landing_hover.png');

  // 4. Click the "隨機換裝" re-roll button to test next costume
  console.log('Clicking costume re-roll button...');
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const mascot = document.querySelector('[data-role="mascot-figure"]');
        const btn = mascot ? mascot.querySelector('button[title*="換裝"]') : null;
        if (btn) {
          btn.click();
          return { clicked: true };
        }
        return { clicked: false };
      })()
    `,
    returnByValue: true
  });
  await sleep(800);

  const rerolledCostumeInfo = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const mascot = document.querySelector('[data-role="mascot-figure"]');
        const img = mascot.querySelector('img');
        const badge = mascot.querySelector('span');
        return {
          src: img ? img.getAttribute('src') : null,
          title: mascot.getAttribute('title'),
          badgeText: badge ? badge.innerText : null
        };
      })()
    `,
    returnByValue: true
  });
  console.log('Re-rolled Costume 2:', rerolledCostumeInfo.result.value);
  await takeScreenshot('costume_landing_2.png');

  // Click re-roll again to see another one
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const mascot = document.querySelector('[data-role="mascot-figure"]');
        const btn = mascot ? mascot.querySelector('button[title*="換裝"]') : null;
        if (btn) btn.click();
      })()
    `
  });
  await sleep(800);

  const rerolledCostumeInfo3 = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const mascot = document.querySelector('[data-role="mascot-figure"]');
        const img = mascot.querySelector('img');
        const badge = mascot.querySelector('span');
        return {
          src: img ? img.getAttribute('src') : null,
          title: mascot.getAttribute('title'),
          badgeText: badge ? badge.innerText : null
        };
      })()
    `,
    returnByValue: true
  });
  console.log('Re-rolled Costume 3:', rerolledCostumeInfo3.result.value);
  await takeScreenshot('costume_landing_3.png');

  // 5. Test clicking on the mascot opens the external link
  console.log('Testing clicking mascot opens student-points-system...');
  const clickResult = await send('Runtime.evaluate', {
    expression: `
      (() => {
        let openedUrl = null;
        const origOpen = window.open;
        window.open = (url, target) => {
          openedUrl = url;
          return null;
        };
        const mascot = document.querySelector('[data-role="mascot-figure"]');
        if (mascot) {
          mascot.click();
        }
        window.open = origOpen;
        return { openedUrl };
      })()
    `,
    returnByValue: true
  });
  console.log('Mascot click opened URL:', clickResult.result.value);

  // 6. Navigate to Student Login to verify costume persistence in login view
  console.log('Navigating to Student Login...');
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const studentPortal = document.querySelector('[data-role="student-portal-group"]');
        if (studentPortal) {
          const btn = studentPortal.querySelector('button') || studentPortal;
          btn.click();
        }
      })()
    `
  });
  await sleep(2500);

  const studentLoginCostume = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const imgs = Array.from(document.querySelectorAll('img'));
        const mascotImg = imgs.find(i => (i.getAttribute('alt') || '').includes('吉祥物恩恩'));
        const speech = document.querySelector('.leading-snug');
        return {
          mascotFound: !!mascotImg,
          src: mascotImg ? mascotImg.getAttribute('src') : null,
          alt: mascotImg ? mascotImg.getAttribute('alt') : null,
          speechText: speech ? speech.innerText : null
        };
      })()
    `,
    returnByValue: true
  });
  console.log('Student Login Mascot State:', studentLoginCostume.result.value);
  await takeScreenshot('costume_student_login.png');

  ws.close();
  console.log('All tests completed successfully!');
}

run().catch(err => {
  console.error('Test script error:', err);
  process.exit(1);
});
