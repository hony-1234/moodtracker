const fs = require('fs');
const readline = require('readline');

const rl = readline.createInterface({
  input: fs.createReadStream('C:/Users/Jerry/.gemini/antigravity/brain/0198b957-90fd-47d6-8e0b-d00b1216d601/.system_generated/logs/transcript_full.jsonl')
});

rl.on('line', (line) => {
  if (line.includes('"type":"USER_INPUT"')) {
    try {
      const obj = JSON.parse(line);
      const content = (obj.content || '').replace(/\r?\n/g, ' ');
      console.log(`[Step ${obj.step_index}] ${content.slice(0, 160)}`);
    } catch (e) {}
  }
});
