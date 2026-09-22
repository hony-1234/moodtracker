const { spawn } = require('child_process');
const http = require('http');

async function testNetwork() {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_network_test2';
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9227',
    '--disable-gpu',
    '--no-first-run',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:3000/'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  http.get('http://127.0.0.1:9227/json', (res) => {
    let data = '';
    res.on('data', c => data += c);
    res.on('end', () => {
      const tabs = JSON.parse(data);
      const pageTab = tabs.find(t => t.url.includes('localhost:3000'));
      const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
      const requestMap = new Map();

      ws.onopen = () => {
        ws.send(JSON.stringify({ id: 1, method: 'Network.enable' }));
        ws.send(JSON.stringify({ id: 2, method: 'Page.enable' }));
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.method === 'Network.requestWillBeSent') {
          requestMap.set(msg.params.requestId, msg.params.request.url);
        }
        if (msg.method === 'Network.loadingFailed') {
          const url = requestMap.get(msg.params.requestId) || 'UNKNOWN URL';
          console.error(`[ABORTED/FAILED]: ${url} (${msg.params.errorText})`);
        }
      };

      setTimeout(() => {
        chrome.kill();
        process.exit(0);
      }, 5000);
    });
  });
}

testNetwork().catch(console.error);
