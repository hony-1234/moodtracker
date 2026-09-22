const fs = require('fs');

const csvPath = './scratch_updated_student_cards.csv';
const rosterPath = './src/data/studentsRoster.ts';

const csvContent = fs.readFileSync(csvPath, 'utf8');
const lines = csvContent.trim().split(/\r?\n/);
const header = lines[0];
console.log('CSV Header:', header);

// Parse CSV lines
const csvRecords = [];
for (let i = 1; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line) continue;
  // Parse CSV line with quotes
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
  } else {
    console.log('Line parse issue at line', i, line);
  }
}
console.log('Parsed CSV records count:', csvRecords.length);

// Read studentsRoster.ts
const rosterContent = fs.readFileSync(rosterPath, 'utf8');
// Extract GCCPS_STUDENTS array
const startIdx = rosterContent.indexOf('export const GCCPS_STUDENTS: StudentRecord[] = [');
const endIdx = rosterContent.indexOf('export const TESTING_STUDENT_RECORD: StudentRecord');
const arrayStr = rosterContent.substring(startIdx + 'export const GCCPS_STUDENTS: StudentRecord[] = ['.length, rosterContent.lastIndexOf('];', endIdx)).trim();

let rosterStudents = [];
try {
  rosterStudents = JSON.parse('[' + arrayStr + ']');
  console.log('Parsed existing roster students:', rosterStudents.length);
} catch (e) {
  console.error('Failed to parse GCCPS_STUDENTS JSON:', e.message);
}

// Compare by studentId or email
const rosterByStudentId = new Map();
const rosterByEmail = new Map();
rosterStudents.forEach(s => {
  if (s.studentId) rosterByStudentId.set(s.studentId.toLowerCase(), s);
  if (s.email) rosterByEmail.set(s.email.toLowerCase(), s);
});

let updatedCardCount = 0;
let unchangedCardCount = 0;
let notInRosterCount = 0;
const changes = [];

csvRecords.forEach(csvRec => {
  if (csvRec.email === 'hony@mail.gccps.edu.hk') {
    return; // Hony testing account handled separately
  }
  const existing = rosterByStudentId.get(csvRec.studentNum.toLowerCase()) || rosterByEmail.get(csvRec.email.toLowerCase());
  if (!existing) {
    notInRosterCount++;
    console.log('CSV record not found in roster:', csvRec);
  } else {
    const oldCardId = existing.cardId || '';
    const newCardId = csvRec.cardId;
    if (oldCardId !== newCardId) {
      updatedCardCount++;
      changes.push({
        studentId: existing.studentId,
        class: existing.class,
        number: existing.number,
        name: existing.chineseName,
        oldCardId,
        newCardId
      });
    } else {
      unchangedCardCount++;
    }
  }
});

console.log('Summary:');
console.log('Updated cards:', updatedCardCount);
console.log('Unchanged cards:', unchangedCardCount);
console.log('Not in roster:', notInRosterCount);
console.log('First 10 changes:', changes.slice(0, 10));
console.log('Last 10 changes:', changes.slice(-10));
