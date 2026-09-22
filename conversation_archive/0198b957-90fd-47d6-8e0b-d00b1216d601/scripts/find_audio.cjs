const fs = require('fs');
const path = require('path');

const logPath = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601\\.system_generated\\logs\\transcript_full.jsonl';
const stat = fs.statSync(logPath);
const bufferSize = Math.min(stat.size, 1024 * 1024 * 2); // last 2MB
const buffer = Buffer.alloc(bufferSize);
const fd = fs.openSync(logPath, 'r');
fs.readSync(fd, buffer, 0, bufferSize, stat.size - bufferSize);
fs.closeSync(fd);

const text = buffer.toString('utf8');
const lines = text.split('\n').filter(Boolean);

for (let i = lines.length - 1; i >= 0; i--) {
  try {
    const obj = JSON.parse(lines[i]);
    if (obj.type === 'USER_INPUT') {
      console.log('Found USER_INPUT at step:', obj.step_index);
      console.log(JSON.stringify(obj, null, 2));
      break;
    }
  } catch (e) {}
}
