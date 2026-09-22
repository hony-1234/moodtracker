const fs = require('fs');
const path = require('path');

// 1. Update studentsRoster.ts
const rosterPath = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/data/studentsRoster.ts');
let roster = fs.readFileSync(rosterPath, 'utf8');
const isCRLF = roster.includes('\r\n');
let normRoster = roster.replace(/\r\n/g, '\n');

const old1C18 = `  {
    "class": "1C",
    "number": 18,
    "chineseName": "鄒采兒",
    "englishName": "CHAU CHOI YI",
    "studentId": "s261055",
    "email": "s261055@mail.gccps.edu.hk"
  },`;

const new1C18 = `  {
    "class": "1C",
    "number": 18,
    "chineseName": "鄒采兒",
    "englishName": "CHAU CHOI YI",
    "studentId": "",
    "email": ""
  },`;

normRoster = normRoster.replace(old1C18, new1C18);

// Also safeguard findStudentByGoogleEmail against empty studentId / email
const oldFinder = `  // 1. Exact email match
  let found = GCCPS_STUDENTS.find(s => s.email && s.email.toLowerCase() === cleanEmail);
  if (found) return found;

  // 2. Student ID / prefix match (e.g. s261002)
  found = GCCPS_STUDENTS.find(s => s.studentId && s.studentId.toLowerCase() === prefix);
  if (found) return found;

  // 3. Fallback contains match
  return GCCPS_STUDENTS.find(s => s.studentId && cleanEmail.includes(s.studentId.toLowerCase()));`;

const newFinder = `  // 1. Exact email match
  let found = GCCPS_STUDENTS.find(s => s.email && s.email.trim() !== '' && s.email.toLowerCase() === cleanEmail);
  if (found) return found;

  // 2. Student ID / prefix match (e.g. s261002)
  found = GCCPS_STUDENTS.find(s => s.studentId && s.studentId.trim() !== '' && s.studentId.toLowerCase() === prefix);
  if (found) return found;

  // 3. Fallback contains match
  return GCCPS_STUDENTS.find(s => s.studentId && s.studentId.trim() !== '' && cleanEmail.includes(s.studentId.toLowerCase()));`;

normRoster = normRoster.replace(oldFinder, newFinder);

roster = isCRLF ? normRoster.replace(/\n/g, '\r\n') : normRoster;
fs.writeFileSync(rosterPath, roster, 'utf8');
console.log('Successfully updated studentsRoster.ts with empty studentId & email for 1C 18!');

// 2. Update StudentProfiles.tsx to display friendly '待填' if studentId is empty
const profilesPath = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/components/Dashboards/TeacherDashboard/StudentProfiles.tsx');
let profiles = fs.readFileSync(profilesPath, 'utf8');
const isCRLF_P = profiles.includes('\r\n');
let normProfiles = profiles.replace(/\r\n/g, '\n');

normProfiles = normProfiles.replace(
  '<strong className="text-slate-700 font-mono">{student.studentId}</strong>',
  '<strong className="text-slate-700 font-mono">{student.studentId || <span className="text-amber-600 font-sans text-[11px] font-bold">待填</span>}</strong>'
);

normProfiles = normProfiles.replace(
  `<td className="px-4 py-3 font-mono font-bold text-slate-600">
                        {student.studentId}
                      </td>`,
  `<td className="px-4 py-3 font-mono font-bold text-slate-600">
                        {student.studentId || <span className="text-amber-600 font-sans text-[11px] font-bold">待填</span>}
                      </td>`
);

normProfiles = normProfiles.replace(
  `<td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                        {student.email}
                      </td>`,
  `<td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                        {student.email || <span className="text-amber-600 font-sans text-[11px] font-bold">待填</span>}
                      </td>`
);

normProfiles = normProfiles.replace(
  '<span>學號: {activeStudent.studentId}</span>',
  '<span>學號: {activeStudent.studentId || "待校方提供"}</span>'
);

profiles = isCRLF_P ? normProfiles.replace(/\n/g, '\r\n') : normProfiles;
fs.writeFileSync(profilesPath, profiles, 'utf8');
console.log('Successfully updated StudentProfiles.tsx with friendly pending badges!');
