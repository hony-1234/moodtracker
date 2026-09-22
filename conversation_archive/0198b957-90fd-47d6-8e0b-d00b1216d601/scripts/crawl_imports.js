const http = require('http');

const visited = new Set();
const queue = ['http://localhost:3000/src/main.tsx'];

function fetchUrl(url) {
  return new Promise((resolve) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({ status: res.statusCode, contentType: res.headers['content-type'], data });
      });
    }).on('error', (err) => {
      resolve({ status: 'ERROR', error: err.message });
    });
  });
}

async function run() {
  const errors = [];
  while (queue.length > 0) {
    const currentUrl = queue.shift();
    if (visited.has(currentUrl)) continue;
    visited.add(currentUrl);

    const res = await fetchUrl(currentUrl);
    if (res.status !== 200) {
      console.error(`FAILED: ${currentUrl} -> Status: ${res.status}`);
      errors.push({ url: currentUrl, status: res.status });
      continue;
    }

    // Extract import statements
    // e.g. import ... from "/node_modules/..." or "/src/..."
    const importRegex = /(?:from\s+['"]|import\s*\(['"])([^'"]+)['"]/g;
    let match;
    while ((match = importRegex.exec(res.data)) !== null) {
      let importPath = match[1];
      if (importPath.startsWith('/')) {
        const fullUrl = `http://localhost:3000${importPath}`;
        if (!visited.has(fullUrl)) {
          queue.push(fullUrl);
        }
      }
    }
  }

  console.log(`\nCrawled ${visited.size} modules total.`);
  if (errors.length === 0) {
    console.log('ALL MODULES RETURNED 200 OK! Server-side compilation is 100% HEALTHY.');
  } else {
    console.log('Errors found:', errors);
  }
}

run();
