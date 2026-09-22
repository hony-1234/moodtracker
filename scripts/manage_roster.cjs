/**
 * GCCPS Mood Tracker - Student Roster Management Tool
 * CLI Utility for quickly adding, updating, and removing students without touching the UI.
 * 
 * Usage:
 *   node scripts/manage_roster.cjs add <class> <number> <chineseName> [englishName] [studentId] [email]
 *   node scripts/manage_roster.cjs update-id <class> <number> <studentId> [email]
 *   node scripts/manage_roster.cjs list [class]
 *   node scripts/manage_roster.cjs remove <class> <number>
 */

const fs = require('fs');
const path = require('path');

const ROSTER_PATH = path.resolve(__dirname, '../src/data/studentsRoster.ts');

const CLASS_ORDER = [
  '1A','1B','1C',
  '2A','2B','2C','2D',
  '3A','3B','3C','3D',
  '4A','4B','4C','4D',
  '5A','5B','5C','5D',
  '6A','6B','6C','6D',
  'TEST'
];

function readRoster() {
  const content = fs.readFileSync(ROSTER_PATH, 'utf8');
  const startMarker = 'export const GCCPS_STUDENTS: StudentRecord[] = ';
  const endMarker = 'export const TESTING_STUDENT_RECORD';

  const startIdx = content.indexOf(startMarker);
  const endIdx = content.indexOf(endMarker);

  if (startIdx === -1 || endIdx === -1) {
    throw new Error('Unable to locate GCCPS_STUDENTS array in ' + ROSTER_PATH);
  }

  const prefix = content.substring(0, startIdx + startMarker.length);
  const arrayString = content.substring(startIdx + startMarker.length, endIdx).trim().replace(/;$/, '');
  const suffix = content.substring(endIdx);

  const students = JSON.parse(arrayString);
  return { content, prefix, suffix, students };
}

function writeRoster(students) {
  // Sort students strictly by CLASS_ORDER and then by number
  students.sort((a, b) => {
    const aClassIdx = CLASS_ORDER.indexOf(a.class.toUpperCase());
    const bClassIdx = CLASS_ORDER.indexOf(b.class.toUpperCase());
    const cDiff = (aClassIdx === -1 ? 999 : aClassIdx) - (bClassIdx === -1 ? 999 : bClassIdx);
    if (cDiff !== 0) return cDiff;
    return (Number(a.number) || 0) - (Number(b.number) || 0);
  });

  const { prefix, suffix } = readRoster();
  const officialCount = students.filter(s => s.class.toUpperCase() !== 'TEST').length;

  // Format array nicely
  const formattedArray = JSON.stringify(students, null, 2);

  // Update header comment
  let newPrefix = prefix.replace(
    /\/\/ GCCPS Official Student Roster \(\d+ Students from 1A to 6D\)/,
    `// GCCPS Official Student Roster (${officialCount} Students from 1A to 6D)`
  );

  const newFileContent = `${newPrefix}${formattedArray};\n\n${suffix}`;
  fs.writeFileSync(ROSTER_PATH, newFileContent, 'utf8');
  return officialCount;
}

// ---------------------------------------------------------
// Commands
// ---------------------------------------------------------

function cmdAdd(args) {
  const [className, numberStr, chineseName, englishName, studentId, email] = args;
  if (!className || !numberStr || !chineseName) {
    console.error('Usage: node scripts/manage_roster.cjs add <class> <number> <chineseName> [englishName] [studentId] [email]');
    process.exit(1);
  }

  const upperClass = className.toUpperCase().trim();
  const num = parseInt(numberStr, 10);
  const cn = chineseName.trim();
  const en = (englishName || '').toUpperCase().trim();
  // CRITICAL RULE: Never infer studentId or email. If not explicitly provided, keep empty string!
  const sId = (studentId || '').trim();
  const em = (email || (sId ? `${sId}@mail.gccps.edu.hk` : '')).trim();

  const { students } = readRoster();
  const existingIdx = students.findIndex(s => s.class.toUpperCase() === upperClass && s.number === num);

  const record = {
    class: upperClass,
    number: num,
    chineseName: cn,
    englishName: en || cn,
    studentId: sId,
    email: em
  };

  if (existingIdx >= 0) {
    console.log(`[UPDATE] Updating existing student in ${upperClass} #${num}:`, record);
    students[existingIdx] = record;
  } else {
    console.log(`[INSERT] Adding new student to ${upperClass} #${num}:`, record);
    students.push(record);
  }

  const total = writeRoster(students);
  console.log(`[SUCCESS] Roster updated! Total official students: ${total}`);
}

function cmdUpdateId(args) {
  const [className, numberStr, studentId, email] = args;
  if (!className || !numberStr || !studentId) {
    console.error('Usage: node scripts/manage_roster.cjs update-id <class> <number> <studentId> [email]');
    process.exit(1);
  }

  const upperClass = className.toUpperCase().trim();
  const num = parseInt(numberStr, 10);
  const sId = studentId.trim();
  const em = (email || `${sId}@mail.gccps.edu.hk`).trim();

  const { students } = readRoster();
  const target = students.find(s => s.class.toUpperCase() === upperClass && s.number === num);

  if (!target) {
    console.error(`[ERROR] Student not found: ${upperClass} #${num}`);
    process.exit(1);
  }

  target.studentId = sId;
  target.email = em;

  writeRoster(students);
  console.log(`[SUCCESS] Updated student ${upperClass} #${num} (${target.chineseName}): studentId="${sId}", email="${em}"`);
}

function cmdList(args) {
  const className = (args[0] || '').toUpperCase().trim();
  const { students } = readRoster();
  const filtered = className ? students.filter(s => s.class.toUpperCase() === className) : students;

  console.log(`\n=== Students in ${className || 'ALL'} (${filtered.length} records) ===`);
  filtered.forEach(s => {
    console.log(`  ${s.class} #${String(s.number).padStart(2, ' ')} | ${s.chineseName.padEnd(6, ' ')} | ${s.englishName.padEnd(20, ' ')} | id: "${s.studentId || 'PENDING'}" | email: "${s.email || 'PENDING'}"`);
  });
}

function cmdRemove(args) {
  const [className, numberStr] = args;
  if (!className || !numberStr) {
    console.error('Usage: node scripts/manage_roster.cjs remove <class> <number>');
    process.exit(1);
  }

  const upperClass = className.toUpperCase().trim();
  const num = parseInt(numberStr, 10);

  const { students } = readRoster();
  const idx = students.findIndex(s => s.class.toUpperCase() === upperClass && s.number === num);

  if (idx === -1) {
    console.error(`[ERROR] Student not found: ${upperClass} #${num}`);
    process.exit(1);
  }

  const removed = students.splice(idx, 1)[0];
  const total = writeRoster(students);
  console.log(`[SUCCESS] Removed student: ${removed.class} #${removed.number} (${removed.chineseName}). Remaining total: ${total}`);
}

// ---------------------------------------------------------
// Main Dispatcher
// ---------------------------------------------------------

const [,, cmd, ...rest] = process.argv;

switch (cmd) {
  case 'add':
    cmdAdd(rest);
    break;
  case 'update-id':
    cmdUpdateId(rest);
    break;
  case 'list':
    cmdList(rest);
    break;
  case 'remove':
    cmdRemove(rest);
    break;
  default:
    console.log(`
GCCPS Roster CLI Tool:
  node scripts/manage_roster.cjs add <class> <number> <chineseName> [englishName] [studentId] [email]
  node scripts/manage_roster.cjs update-id <class> <number> <studentId> [email]
  node scripts/manage_roster.cjs list [class]
  node scripts/manage_roster.cjs remove <class> <number>
`);
}
