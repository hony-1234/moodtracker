import { GCCPS_STUDENTS, TESTING_STUDENT_RECORD, findStudentByBarcode, findStudentByCardId, findStudentByClassAndNumber, findStudentByGoogleEmail } from './src/data/studentsRoster';
import { pointsDbService } from './src/components/PointsRewardSystem/data/pointsDbService';
import * as fs from 'fs';

console.log('--- Verification Step 1: Count of students ---');
console.log('GCCPS_STUDENTS count:', GCCPS_STUDENTS.length);
if (GCCPS_STUDENTS.length !== 572) {
  console.error('FAIL: Expected 572 students, got', GCCPS_STUDENTS.length);
  process.exit(1);
} else {
  console.log('PASS: Exactly 572 students in roster.');
}

console.log('\n--- Verification Step 2: Testing student record ---');
console.log('TESTING_STUDENT_RECORD:', TESTING_STUDENT_RECORD);
if (TESTING_STUDENT_RECORD.cardId !== '0001836874' || TESTING_STUDENT_RECORD.email !== 'hony@mail.gccps.edu.hk') {
  console.error('FAIL: TESTING_STUDENT_RECORD invalid');
  process.exit(1);
} else {
  console.log('PASS: TESTING_STUDENT_RECORD has registered RFID 0001836874');
}

console.log('\n--- Verification Step 3: Spot checks across grades ---');
const checks = [
  { card: '20261002', expectedName: '陳樂暄', expectedCls: '1A' },
  { card: '20261033', expectedName: '潘栢豪', expectedCls: '1B' },
  { card: '20261051', expectedName: '鄭逸倫', expectedCls: '1C' },
  { card: '20262001', expectedName: '洪紫晴', expectedCls: '2A' },
  { card: '20263004', expectedName: '黃予政', expectedCls: '3C' },
  { card: '20264001', expectedName: '潘龍宸', expectedCls: '4A' },
  { card: '20231077', expectedName: '謝佩瀅', expectedCls: '4C' },
  { card: '20265008', expectedName: '叶文睿', expectedCls: '5D' },
  { card: '20211102', expectedName: '關詠珊', expectedCls: '6A' },
  { card: '0001836875', expectedName: '陳詩浠', expectedCls: '6D' },
  { card: '0001836874', expectedName: '謝佩澄', expectedCls: '4C' },
  { card: '1836874', expectedName: '謝佩澄', expectedCls: '4C' },
  { card: 's_test_hony', expectedName: '謝佩澄', expectedCls: '4C' },
];

for (const c of checks) {
  const found = findStudentByCardId(c.card);
  if (!found || found.chineseName !== c.expectedName || found.class !== c.expectedCls) {
    console.error(`FAIL for card ${c.card}: expected ${c.expectedName} (${c.expectedCls}), got:`, found);
    process.exit(1);
  } else {
    console.log(`PASS: Card ${c.card} -> ${found.chineseName} (${found.class} ${found.number})`);
  }
}

console.log('\n--- Verification Step 4: Class & Number lookups ---');
const c4c24 = findStudentByClassAndNumber('4C', 24);
if (!c4c24 || c4c24.chineseName !== '謝佩瀅' || c4c24.studentId !== 's231077') {
  console.error('FAIL: 4C 24 should be 謝佩瀅, got:', c4c24);
  process.exit(1);
} else {
  console.log('PASS: 4C 24 is', c4c24.chineseName, `(${c4c24.studentId})`);
}

const c4c99 = findStudentByClassAndNumber('4C', 99);
if (!c4c99 || c4c99.email !== 'hony@mail.gccps.edu.hk') {
  console.error('FAIL: 4C 99 should be Hony, got:', c4c99);
  process.exit(1);
} else {
  console.log('PASS: 4C 99 is Hony testing account');
}

console.log('\n--- Verification Step 5: Verify pointsDbService integration ---');
pointsDbService.init();
const allPtsStudents = pointsDbService.getAllStudents();
console.log('pointsDbService total students:', allPtsStudents.length);
if (allPtsStudents.length < 573) {
  console.error('FAIL: Expected at least 573 students in pointsDbService, got', allPtsStudents.length);
  process.exit(1);
} else {
  console.log('PASS: pointsDbService has', allPtsStudents.length, 'students');
}

for (const c of checks) {
  const ptsStudent = pointsDbService.findStudentByCardId(c.card);
  if (!ptsStudent) {
    console.error(`FAIL: pointsDbService could not find card ${c.card}`);
    process.exit(1);
  } else {
    console.log(`PASS: pointsDbService found card ${c.card} -> ${ptsStudent.name} (${ptsStudent.class} ${ptsStudent.number})`);
  }
}

console.log('\n--- Verification Step 6: Full CSV coverage test (573 records) ---');
const csvContent = fs.readFileSync('./scratch_updated_student_cards.csv', 'utf8');
const lines = csvContent.trim().split(/\r?\n/).slice(1);
let coveredCount = 0;

for (const line of lines) {
  const matches = [...line.matchAll(/"([^"]*)"/g)].map(m => m[1]);
  if (matches.length < 7) continue;
  const [cardId, sid, cls, num, zh, en, email] = matches;
  
  if (email === 'hony@mail.gccps.edu.hk') {
    coveredCount++;
    continue;
  }

  // Check card lookup
  const found = findStudentByCardId(cardId);
  if (!found) {
    console.error(`FAIL: Card ${cardId} (${zh}, ${cls} ${num}) not resolved by findStudentByCardId`);
    process.exit(1);
  }
  if (found.studentId.toLowerCase() !== sid.toLowerCase()) {
    console.error(`FAIL: Card ${cardId} resolved to wrong studentId: expected ${sid}, got ${found.studentId}`);
    process.exit(1);
  }
  coveredCount++;
}

console.log(`PASS: All ${coveredCount} student card records from CSV verified with 100% resolution accuracy!`);
