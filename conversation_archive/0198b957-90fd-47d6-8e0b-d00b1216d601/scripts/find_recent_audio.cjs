const fs = require('fs');
const path = require('path');
const os = require('os');

const searchDirs = [
  'C:\\Users\\Jerry\\.gemini\\antigravity',
  path.join(os.tmpdir()),
  'C:\\Users\\Jerry\\.gemini'
];

const now = Date.now();
const fifteenMinsAgo = now - 15 * 60 * 1000;

function scan(dir, depth = 0) {
  if (depth > 4) return;
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const ent of entries) {
      const fullPath = path.join(dir, ent.name);
      try {
        if (ent.isDirectory()) {
          if (!ent.name.startsWith('.git') && !ent.name.includes('node_modules')) {
            scan(fullPath, depth + 1);
          }
        } else if (ent.isFile()) {
          const stat = fs.statSync(fullPath);
          if (stat.mtimeMs > fifteenMinsAgo) {
            const ext = path.extname(ent.name).toLowerCase();
            if (ext === '.mp3' || ext === '.wav' || ext === '.ogg' || ext === '.m4a' || ext === '.webm' || ext === '.bin' || stat.size > 500000) {
              console.log(`${stat.size} bytes | ${new Date(stat.mtimeMs).toISOString()} | ${fullPath}`);
            }
          }
        }
      } catch (e) {}
    }
  } catch (e) {}
}

for (const d of searchDirs) {
  console.log('Scanning:', d);
  scan(d);
}
console.log('Done scan.');
