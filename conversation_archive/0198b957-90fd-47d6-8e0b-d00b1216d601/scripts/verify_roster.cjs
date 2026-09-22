const fs = require('fs');
const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';
const roster = fs.readFileSync(path.join(basePath, 'src/data/studentsRoster.ts'), 'utf8');

// Parse GCCPS_STUDENTS from the file
const startIdx = roster.indexOf('export const GCCPS_STUDENTS: StudentRecord[] = [');
const endIdx = roster.indexOf('export const TESTING_STUDENT_RECORD');
const jsonStr = roster.substring(startIdx + 'export const GCCPS_STUDENTS: StudentRecord[] = '.length, endIdx).trim().replace(/;$/, '');
const students = JSON.parse(jsonStr);

console.log("Total students parsed:", students.length);

const c1c = students.filter(s => s.class === '1C');
console.log("1C total students:", c1c.length);
console.log("1C 18:", c1c.find(s => s.number === 18));

const testId = students.find(s => s.studentId === 's261055');
console.log("Found by studentId s261055:", testId);
