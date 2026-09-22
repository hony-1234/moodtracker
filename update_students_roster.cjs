const fs = require('fs');

const csvPath = './scratch_updated_student_cards.csv';
const targetRosterPath = './src/data/studentsRoster.ts';

const csvContent = fs.readFileSync(csvPath, 'utf8');
const lines = csvContent.trim().split(/\r?\n/);

const csvRecords = [];
for (let i = 1; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line) continue;
  const matches = [...line.matchAll(/"([^"]*)"/g)].map(m => m[1]);
  if (matches.length >= 7) {
    csvRecords.push({
      cardId: matches[0].trim(),
      studentNum: matches[1].trim(),
      class: matches[2].trim(),
      classNumber: parseInt(matches[3].trim(), 10),
      chineseName: matches[4].trim(),
      englishName: matches[5].trim(),
      email: matches[6].trim()
    });
  }
}

// Read existing roster to preserve barcodes if any existed
const existingRosterContent = fs.readFileSync(targetRosterPath, 'utf8');
const startIdx = existingRosterContent.indexOf('export const GCCPS_STUDENTS: StudentRecord[] = [');
const endIdx = existingRosterContent.indexOf('export const TESTING_STUDENT_RECORD: StudentRecord');
const arrayStr = existingRosterContent.substring(startIdx + 'export const GCCPS_STUDENTS: StudentRecord[] = ['.length, existingRosterContent.lastIndexOf('];', endIdx)).trim();
const existingRoster = JSON.parse('[' + arrayStr + ']');
const existingRosterMap = new Map(existingRoster.map(r => [(r.studentId || '').toLowerCase(), r]));

const classSortOrder = [
  '1A', '1B', '1C',
  '2A', '2B', '2C', '2D',
  '3A', '3B', '3C', '3D',
  '4A', '4B', '4C', '4D',
  '5A', '5B', '5C', '5D',
  '6A', '6B', '6C', '6D'
];

const students = [];
const nonTestRecords = csvRecords.filter(r => r.email.toLowerCase() !== 'hony@mail.gccps.edu.hk');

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

  students.push({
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

// Sort
students.sort((a, b) => {
  const orderA = classSortOrder.indexOf(a.class);
  const orderB = classSortOrder.indexOf(b.class);
  if (orderA !== orderB) return orderA - orderB;
  return a.number - b.number;
});

console.log('Processed students count:', students.length);

const outputCode = `// GCCPS Official Student Roster (${students.length} Students from 1A to 6D + Testing Account)
// Card ID & BarCode updated from official school administrative records
export interface StudentRecord {
  class: string;
  number: number;
  chineseName: string;
  englishName: string;
  studentId: string;
  email: string;
  barcode?: string;
  cardId?: string;
}

export const GCCPS_STUDENTS: StudentRecord[] = ${JSON.stringify(students, null, 2)};

export const TESTING_STUDENT_RECORD: StudentRecord = {
  class: "4C",
  number: 99,
  chineseName: "謝佩澄",
  englishName: "HONY (Testing Account)",
  studentId: "s_test_hony",
  email: "hony@mail.gccps.edu.hk",
  barcode: "999999",
  cardId: "0001836874"
};

export function findStudentByGoogleEmail(email: string): StudentRecord | undefined {
  if (!email) return undefined;
  const cleanEmail = email.toLowerCase().trim();
  const prefix = cleanEmail.split('@')[0].trim();
  
  // Special Testing Account: hony@mail.gccps.edu.hk
  if (cleanEmail === 'hony@mail.gccps.edu.hk') {
    return TESTING_STUDENT_RECORD;
  }

  // 1. Exact email match
  let found = GCCPS_STUDENTS.find(s => s.email && s.email.trim() !== '' && s.email.toLowerCase() === cleanEmail);
  if (found) return found;

  // 2. Student ID / prefix match (e.g. s261002)
  found = GCCPS_STUDENTS.find(s => s.studentId && s.studentId.trim() !== '' && s.studentId.toLowerCase() === prefix);
  if (found) return found;

  // 3. Fallback contains match
  return GCCPS_STUDENTS.find(s => s.studentId && s.studentId.trim() !== '' && cleanEmail.includes(s.studentId.toLowerCase()));
}

export function findStudentByBarcode(barcode: string): StudentRecord | undefined {
  if (!barcode) return undefined;
  const raw = barcode.trim();
  const clean = raw.replace(/^0+/, '').toLowerCase();
  const rawLower = raw.toLowerCase();

  // Special match for Hony's registered RFID and legacy testing barcodes
  if (
    rawLower === '0001836874' || clean === '1836874' ||
    rawLower === '999999' || clean === '999999' ||
    rawLower === '20251004' || clean === '20251004' ||
    rawLower === '0009999999' || clean === '9999999' ||
    rawLower === 's_test_hony' || clean === 's_test_hony'
  ) {
    return TESTING_STUDENT_RECORD;
  }

  return GCCPS_STUDENTS.find(s => {
    const sBar = (s.barcode || '').trim();
    const cleanBar = sBar.replace(/^0+/, '').toLowerCase();
    const sCard = (s.cardId || '').trim();
    const cleanCard = sCard.replace(/^0+/, '').toLowerCase();
    const sId = (s.studentId || '').trim().toLowerCase();

    return (
      (sBar && (sBar.toLowerCase() === rawLower || cleanBar === clean)) ||
      (sCard && (sCard.toLowerCase() === rawLower || cleanCard === clean)) ||
      (sId && (sId === rawLower || sId.replace(/^0+/, '') === clean))
    );
  });
}

export function findStudentByCardId(cardId: string): StudentRecord | undefined {
  return findStudentByBarcode(cardId);
}

export function findStudentByClassAndNumber(className: string, number: number | string): StudentRecord | undefined {
  if (!className || number === undefined || number === null || number === '') return undefined;
  const targetNum = typeof number === 'string' ? parseInt(number, 10) : number;
  if (
    className.toUpperCase() === 'TEST' ||
    (className.toUpperCase() === '4C' && targetNum === 99)
  ) {
    return {
      ...TESTING_STUDENT_RECORD,
      number: targetNum
    };
  }
  return GCCPS_STUDENTS.find(s => s.class.toUpperCase() === className.toUpperCase() && s.number === targetNum);
}

export function getStudentsByClass(className: string): StudentRecord[] {
  if (!className) return [];
  if (className.toUpperCase() === 'TEST') {
    return [TESTING_STUDENT_RECORD];
  }
  return GCCPS_STUDENTS.filter(s => s.class.toUpperCase() === className.toUpperCase()).sort((a, b) => a.number - b.number);
}

/**
 * Register or update a student dynamically in memory
 */
export function registerDynamicStudent(record: StudentRecord): StudentRecord {
  const cleanEmail = (record.email || '').toLowerCase().trim();
  const cls = (record.class || '').toUpperCase().trim();
  const num = typeof record.number === 'string' ? parseInt(record.number, 10) : record.number;
  
  const normalized: StudentRecord = {
    class: cls,
    number: num,
    chineseName: (record.chineseName || '').trim(),
    englishName: (record.englishName || '').trim(),
    studentId: (record.studentId || '').trim(),
    email: cleanEmail,
    barcode: (record.barcode || '').trim(),
    cardId: (record.cardId || '').trim()
  };

  const existingIdx = GCCPS_STUDENTS.findIndex(
    s => (cleanEmail && s.email && s.email.toLowerCase().trim() === cleanEmail) ||
         (s.class.toUpperCase() === cls && s.number === num)
  );

  if (existingIdx >= 0) {
    GCCPS_STUDENTS[existingIdx] = { ...GCCPS_STUDENTS[existingIdx], ...normalized };
    return GCCPS_STUDENTS[existingIdx];
  } else {
    GCCPS_STUDENTS.push(normalized);
    return normalized;
  }
}

export function registerDynamicStudents(records: StudentRecord[]): void {
  records.forEach(r => registerDynamicStudent(r));
}
`;

fs.writeFileSync(targetRosterPath, outputCode, 'utf8');
console.log('Successfully wrote', targetRosterPath, 'with', students.length, 'students!');
