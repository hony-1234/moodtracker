const { spawn } = require('child_process');
const http = require('http');

async function testNetwork() {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const userDataDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\scratch\\chrome_network_test';
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9226',
    '--disable-gpu',
    '--no-first-run',
    `--user-data-dir=${userDataDir}`,
    'http://localhost:3000/'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  http.get('http://127.0.0.1:9226/json', (res) => {
    let data = '';
    res.on('data', c => data += c);
    res.on('end', () => {
      const tabs = JSON.parse(data);
      const pageTab = tabs.find(t => t.url.includes('localhost:3000'));
      if (!pageTab) {
        console.error('No tab found!');
        chrome.kill();
        process.exit(1);
      }

      const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
      ws.onopen = () => {
        ws.send(JSON.stringify({ id: 1, method: 'Network.enable' }));
        ws.send(JSON.stringify({ id: 2, method: 'Console.enable' }));
        ws.send(JSON.stringify({ id: 3, method: 'Runtime.enable' }));
        ws.send(JSON.stringify({ id: 4, method: 'Page.enable' }));
        ws.send(JSON.stringify({ id: 5, method: 'Page.reload' }));
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.method === 'Network.loadingFailed') {
          console.error('[NETWORK FAILED]:', msg.params.requestId, msg.params.errorText, msg.params.type);
        }
        if (msg.method === 'Network.responseReceived') {
          if (msg.params.response.status >= 400) {
            console.error(`[HTTP ${msg.params.response.status}]:`, msg.params.response.url);
          }
        }
        if (msg.method === 'Console.messageAdded') {
          console.log('[CONSOLE]:', msg.params.message.level, msg.params.message.text);
        }
        if (msg.method === 'Runtime.consoleAPICalled') {
          console.log('[RUNTIME CONSOLE]:', msg.params.type, msg.params.args.map(a => a.value || a.description).join(' '));
        }
        if (msg.method === 'Runtime.exceptionThrown') {
          console.error('[EXCEPTION THROWN]:', msg.params.exceptionDetails.text, msg.params.exceptionDetails.exception?.description);
        }
      };

      setTimeout(() => {
        console.log('Finished 8s network capture.');
        chrome.kill();
        process.exit(0);
      }, 8000);
    });
  });
}

testNetwork().catch(console.error);
