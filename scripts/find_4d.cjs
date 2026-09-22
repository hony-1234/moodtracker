const fs = require('fs');
const content = fs.readFileSync('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/data/studentsRoster.ts', 'utf8');

const regex = /\{\s*"class":\s*"4D",\s*"number":\s*(\d+),[\s\S]*?\}/g;
let m;
while ((m = regex.exec(content)) !== null) {
  const num = parseInt(m[1], 10);
  if ([6, 11, 13].includes(num)) {
    console.log(m[0]);
  }
}
