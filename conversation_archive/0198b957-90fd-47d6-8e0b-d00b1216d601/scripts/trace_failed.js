const { spawn } = require('child_process');
const http = require('http');

async function testNetwork() {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_network_test3';
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9228',
    '--disable-gpu',
    '--no-first-run',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:3000/?clean=1'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  http.get('http://127.0.0.1:9228/json', (res) => {
    let data = '';
    res.on('data', c => data += c);
    res.on('end', () => {
      const tabs = JSON.parse(data);
      const pageTab = tabs.find(t => t.url.includes('localhost:3000'));
      const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
      const reqs = {};

      ws.onopen = () => {
        ws.send(JSON.stringify({ id: 1, method: 'Network.enable' }));
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.method === 'Network.requestWillBeSent') {
          reqs[msg.params.requestId] = msg.params.request.url;
        }
        if (msg.method === 'Network.loadingFailed') {
          console.log('[FAILED REQ]:', reqs[msg.params.requestId], msg.params.errorText);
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
