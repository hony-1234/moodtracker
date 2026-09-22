const { spawn } = require('child_process');
const http = require('http');

async function main() {
  const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
    '--headless=new',
    '--remote-debugging-port=9236',
    '--disable-gpu',
    '--no-first-run',
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2500));

  http.get('http://127.0.0.1:9236/json', (res) => {
    let data = '';
    res.on('data', c => data += c);
    res.on('end', () => {
      const tabs = JSON.parse(data);
      console.log('Available Tabs:', tabs.map(t => ({ url: t.url, type: t.type })));
      const pageTab = tabs.find(t => t.type === 'page' && t.url.includes('5173')) || tabs.find(t => t.type === 'page');
      const ws = new WebSocket(pageTab.webSocketDebuggerUrl);

      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.method === 'Runtime.consoleAPICalled') {
          console.log('[BROWSER]:', msg.params.args.map(a => a.value || a.description).join(' '));
        }
        if (msg.id === 1) {
          const res = JSON.parse(msg.result.result.value);
          console.log('\n=========================================');
          console.log('Total Resources Loaded:', res.totalResources);
          console.log('Audio Preloaded:', res.hasBgm ? 'YES (ReadyState: ' + res.bgmReadyState + ')' : 'NO');
          console.log('\nMedia & Image Assets Preloaded:');
          res.mediaAssets.forEach(a => console.log('  • ' + a));
          console.log('=========================================\n');
          chrome.kill();
          process.exit(0);
        }
      };

      ws.onopen = () => {
        ws.send(JSON.stringify({ id: 999, method: 'Runtime.enable' }));
        setTimeout(() => {
          ws.send(JSON.stringify({
            id: 1,
            method: 'Runtime.evaluate',
            params: {
              expression: `(() => {
                const resources = performance.getEntriesByType('resource');
                const media = resources
                  .map(r => r.name)
                  .filter(name => /\\.(webp|png|mp3|svg)/i.test(name))
                  .map(name => {
                    try {
                      const u = new URL(name);
                      return decodeURIComponent(u.pathname);
                    } catch(e) {
                      return name;
                    }
                  });

                const bgm = window.__gccps_preloaded_bgm;
                return JSON.stringify({
                  totalResources: resources.length,
                  hasBgm: !!bgm,
                  bgmReadyState: bgm ? bgm.readyState : null,
                  mediaAssets: media,
                  scriptsLoaded: Array.from(document.scripts).map(s => s.src).filter(Boolean)
                });
              })()`,
              returnByValue: true
            }
          }));
        }, 1000);
      };
    });
  });
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
