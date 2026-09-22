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

console.log('CSV total rows (including test):', csvRecords.length);
console.log('Current rosterStudents count:', rosterStudents.length);

// Let's check CSV non-test records
const nonTestCsv = csvRecords.filter(r => r.email !== 'hony@mail.gccps.edu.hk');
console.log('Non-test CSV records count:', nonTestCsv.length);

// Let's check which roster students are in CSV
const csvByStudentId = new Map(nonTestCsv.map(c => [c.studentNum.toLowerCase(), c]));
const rosterMissingInCsv = [];
rosterStudents.forEach(r => {
  if (!csvByStudentId.has(r.studentId.toLowerCase())) {
    rosterMissingInCsv.push(r);
  }
});
console.log('Roster students not in CSV:', rosterMissingInCsv.length, rosterMissingInCsv);

// Let's check which CSV students are not in roster
const rosterByStudentId = new Map(rosterStudents.map(r => [r.studentId.toLowerCase(), r]));
const csvMissingInRoster = [];
nonTestCsv.forEach(c => {
  if (!rosterByStudentId.has(c.studentNum.toLowerCase())) {
    csvMissingInRoster.push(c);
  }
});
console.log('CSV students not in roster:', csvMissingInRoster.length, csvMissingInRoster);
