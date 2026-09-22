const fs = require('fs');
const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';
const rosterContent = fs.readFileSync(path.join(basePath, 'src/data/studentsRoster.ts'), 'utf8');

const regex = /"chineseName":\s*"([^"]+)",\s*"englishName":\s*"([^"]+)"/g;
let m;
const matches = [];
while ((m = regex.exec(rosterContent)) !== null) {
  if (m[1].includes('采') || m[1].includes('兒') || m[1].includes('儿') || m[1].includes('周') || m[1].includes('鄒')) {
    matches.push({ cn: m[1], en: m[2] });
  }
}
console.log(matches);
