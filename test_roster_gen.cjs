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
const existingRosterMap = new Map(rosterStudents.map(r => [(r.studentId || '').toLowerCase(), r]));

console.log('CSV Records count:', csvRecords.length);

const nonTestRecords = csvRecords.filter(r => r.email !== 'hony@mail.gccps.edu.hk');
console.log('Non-test student count in CSV:', nonTestRecords.length);

const newStudentsList = [];

// Class order: 1A, 1B, 1C, 2A, 2B, 2C, 2D, 3A, 3B, 3C, 3D, 4A, 4B, 4C, 4D, 5A, 5B, 5C, 5D, 6A, 6B, 6C, 6D
const classSortOrder = [
  '1A', '1B', '1C',
  '2A', '2B', '2C', '2D',
  '3A', '3B', '3C', '3D',
  '4A', '4B', '4C', '4D',
  '5A', '5B', '5C', '5D',
  '6A', '6B', '6C', '6D'
];

nonTestRecords.forEach(c => {
  const ex = existingRosterMap.get(c.studentNum.toLowerCase());
  let barcode = ex ? ex.barcode : undefined;
  if (!barcode) {
    if (c.studentNum.startsWith('s') && c.studentNum.length >= 2) {
      barcode = '20' + c.studentNum.slice(1);
    } else {
      barcode = c.studentNum;
    }
  }

  newStudentsList.push({
    class: c.class,
    number: c.classNumber,
    chineseName: c.chineseName,
    englishName: c.englishName,
    studentId: c.studentNum,
    email: c.email,
    barcode: barcode,
    cardId: c.cardId
  });
});

// Sort by class order, then number
newStudentsList.sort((a, b) => {
  const orderA = classSortOrder.indexOf(a.class);
  const orderB = classSortOrder.indexOf(b.class);
  if (orderA !== orderB) return orderA - orderB;
  return a.number - b.number;
});

console.log('Generated newStudentsList length:', newStudentsList.length);

// Check 4C students
const c4Students = newStudentsList.filter(s => s.class === '4C');
console.log('4C students count:', c4Students.length);
c4Students.forEach(s => {
  console.log(`4C ${String(s.number).padStart(2, ' ')}: ${s.chineseName} (${s.studentId}) cardId=${s.cardId}`);
});

// Verify if any student has duplicate cardId (except empty if any)
const cardMap = new Map();
let duplicateCardCount = 0;
newStudentsList.forEach(s => {
  if (s.cardId) {
    if (cardMap.has(s.cardId)) {
      console.log('Duplicate cardId found:', s.cardId, 'between', cardMap.get(s.cardId), 'and', `${s.class} ${s.number} ${s.chineseName}`);
      duplicateCardCount++;
    } else {
      cardMap.set(s.cardId, `${s.class} ${s.number} ${s.chineseName}`);
    }
  }
});
console.log('Duplicate card count:', duplicateCardCount);
