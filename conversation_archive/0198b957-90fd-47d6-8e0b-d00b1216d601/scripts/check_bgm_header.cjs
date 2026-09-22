const fs = require('fs');
const file = 'C:\\Users\\Jerry\\.gemini\\antigravity\\scratch\\moodtracker\\public\\audio\\bgm.mp3';
const stat = fs.statSync(file);
console.log('File size:', stat.size, 'bytes');

const fd = fs.openSync(file, 'r');
const buf = Buffer.alloc(10);
fs.readSync(fd, buf, 0, 10, 0);
fs.closeSync(fd);
console.log('Header hex:', buf.toString('hex'));
console.log('ID3 tag check:', buf.slice(0, 3).toString('ascii'));
