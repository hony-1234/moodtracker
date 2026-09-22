const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';
const { GCCPS_STUDENTS } = require(path.join(basePath, 'src/data/studentsRoster.ts'));

// Wait, studentsRoster is typescript, let's read the file directly
const fs = require('fs');
const rosterContent = fs.readFileSync(path.join(basePath, 'src/data/studentsRoster.ts'), 'utf8');

const regex = /"class":\s*"1[ABCD]",\s*"number":\s*(\d+),\s*"chineseName":\s*"([^"]+)",\s*"englishName":\s*"([^"]+)",\s*"studentId":\s*"([^"]+)",\s*"email":\s*"([^"]+)"/g;

let match;
const grade1 = [];
while ((match = regex.exec(rosterContent)) !== null) {
  grade1.push({
    class: match[0].split('"class": "')[1].split('"')[0],
    number: parseInt(match[1]),
    chineseName: match[2],
    englishName: match[3],
    studentId: match[4],
    email: match[5]
  });
}

console.log("Found Grade 1 students:", grade1.length);
const ids = grade1.map(s => parseInt(s.studentId.replace('s26', ''))).sort((a,b) => a-b);
console.log("ID min-max:", Math.min(...ids), Math.max(...ids));
console.log("Max ID student:", grade1.find(s => s.studentId === 's26' + Math.max(...ids)));
console.log("1C students:", grade1.filter(s => s.class === '1C'));
