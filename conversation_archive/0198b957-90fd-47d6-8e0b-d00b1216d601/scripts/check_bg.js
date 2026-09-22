const fs = require('fs');
const zlib = require('zlib');

function inspectPng(filePath) {
  const buf = fs.readFileSync(filePath);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const colorType = buf[25];

  let pos = 8;
  const idats = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    if (type === 'IDAT') idats.push(buf.slice(pos + 8, pos + 8 + len));
    pos += 12 + len;
  }
  const decompressed = zlib.inflateSync(Buffer.concat(idats));
  
  // First scanline (row 0)
  const filterType = decompressed[0];
  const r = decompressed[1];
  const g = decompressed[2];
  const b = decompressed[3];
  const a = decompressed[4];

  console.log(filePath.split(/[/\\]/).pop(), {
    width, height, colorType, filterType,
    pixel0: { r, g, b, a }
  });
}

const dir = 'C:/Users/Jerry/.gemini/antigravity/brain/0198b957-90fd-47d6-8e0b-d00b1216d601/.user_uploaded/';
const files = [
  'media_1789015231274.png',
  'media_1789015231298.png',
  'media_1789015231297.png',
  'media_1789015231302.png',
  'media_1789015231305.png',
  'media_1789015253166.png',
  'media_1789015253170.png',
  'media_1789015253181.png',
  'media_1789015253193.png'
];

files.forEach(f => inspectPng(dir + f));
