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
  await send('Page.navigate', { url: 'http://localhost:5173/' });
  await sleep(1500);

  const artifactDir = 'C:/Users/Jerry/.gemini/antigravity/brain/0198b957-90fd-47d6-8e0b-d00b1216d601';

  const costumes = [
    { id: 'scout', name: '愛心小童軍', tag: '🏕️ 探索奉獻', imagePath: '/學校圖檔/吉祥物/costumes/enen_scout.png', speech: '我是童軍恩恩！日行一善、熱心助人，點我前往積點系統 🏕️', accentGlow: 'bg-green-300/45', badgeBg: 'bg-emerald-800 text-white', sparkleEmoji: '⭐' },
    { id: 'graduate', name: '榮譽學士恩恩', tag: '🎓 榮譽成長', imagePath: '/學校圖檔/吉祥物/costumes/enen_graduate.png', speech: '我是畢業榮譽恩恩！努力耕耘必歡呼收割，點我前往積點系統 🎓', accentGlow: 'bg-amber-300/45', badgeBg: 'bg-amber-600 text-white', sparkleEmoji: '🎓' },
    { id: 'tea', name: '奉茶小天使', tag: '🍵 溫馨款待', imagePath: '/學校圖檔/吉祥物/costumes/enen_tea.png', speech: '我是款待恩恩！奉上一杯暖胃又暖心的感恩茶，點我前往積點系統 🍵', accentGlow: 'bg-rose-200/45', badgeBg: 'bg-rose-600 text-white', sparkleEmoji: '☕' },
    { id: 'gift', name: '暖心恩典禮物', tag: '🎁 恩典分享', imagePath: '/學校圖檔/吉祥物/costumes/enen_gift.png', speech: '我是恩典恩恩！把愛與祝福化為禮物分享給你，點我前往積點系統 🎁', accentGlow: 'bg-teal-300/45', badgeBg: 'bg-teal-600 text-white', sparkleEmoji: '🎀' }
  ];

  for (const c of costumes) {
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const costume = ${JSON.stringify(c)};
          window.dispatchEvent(new CustomEvent('gccps:costume-changed', { detail: costume }));
        })()
      `
    });
    await sleep(700);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, `costume_landing_${c.id}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`Captured costume_landing_${c.id}.png`);
  }

  ws.close();
  console.log('All batch 2 costume screenshots captured successfully!');
}

run().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
