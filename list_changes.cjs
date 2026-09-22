const fs = require('fs');

const csvPath = './scratch_updated_student_cards.csv';
const rosterPath = './src/data/studentsRoster.ts';

const csvContent = fs.readFileSync(csvPath, 'utf8');
const lines = csvContent.trim().split(/\r?\n/);

const csvRecords = [];
for (let i = 1; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line) continue;
  const matches = [...line.matchAll(/"([^"]*)"/g)].map(m => m[1]);
  if (matches.length >= 7) {
    csvRecords.push({
      cardId: matches[0],
      studentNum: matches[1],
      class: matches[2],
      classNumber: parseInt(matches[3], 10),
      chineseName: matches[4],
      englishName: matches[5],
      email: matches[6]
    });
  }
}

const rosterContent = fs.readFileSync(rosterPath, 'utf8');
const startIdx = rosterContent.indexOf('export const GCCPS_STUDENTS: StudentRecord[] = [');
const endIdx = rosterContent.indexOf('export const TESTING_STUDENT_RECORD: StudentRecord');
const arrayStr = rosterContent.substring(startIdx + 'export const GCCPS_STUDENTS: StudentRecord[] = ['.length, rosterContent.lastIndexOf('];', endIdx)).trim();
const rosterStudents = JSON.parse('[' + arrayStr + ']');

const rosterByStudentId = new Map(rosterStudents.map(s => [(s.studentId || '').toLowerCase(), s]));

const changes = [];
csvRecords.forEach(c => {
  if (c.email === 'hony@mail.gccps.edu.hk') return;
  const ex = rosterByStudentId.get(c.studentNum.toLowerCase());
  if (ex) {
    if ((ex.cardId || '') !== c.cardId) {
      changes.push({
        id: ex.studentId,
        cls: ex.class,
        num: ex.number,
        name: ex.chineseName,
        oldCard: ex.cardId || '(empty)',
        newCard: c.cardId
      });
    }
  }
});

console.log('All changes count:', changes.length);
changes.forEach(ch => {
  console.log(`${ch.cls} ${String(ch.num).padStart(2, ' ')}號 ${ch.name} (${ch.id}): ${ch.oldCard} -> ${ch.newCard}`);
});
