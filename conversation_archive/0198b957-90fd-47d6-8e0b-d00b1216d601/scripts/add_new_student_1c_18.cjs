const fs = require('fs');
const path = require('path');

const rosterPath = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/data/studentsRoster.ts');
let roster = fs.readFileSync(rosterPath, 'utf8');

const target1C17 = `  {
    "class": "1C",
    "number": 17,
    "chineseName": "鄭逸倫",
    "englishName": "ZHENG YILUN",
    "studentId": "s261051",
    "email": "s261051@mail.gccps.edu.hk"
  },`;

const new1C18 = `  {
    "class": "1C",
    "number": 17,
    "chineseName": "鄭逸倫",
    "englishName": "ZHENG YILUN",
    "studentId": "s261051",
    "email": "s261051@mail.gccps.edu.hk"
  },
  {
    "class": "1C",
    "number": 18,
    "chineseName": "鄒采兒",
    "englishName": "CHAU CHOI YI",
    "studentId": "s261055",
    "email": "s261055@mail.gccps.edu.hk"
  },`;

// Normalize line endings for replacement
const isCRLF = roster.includes('\r\n');
let normRoster = roster.replace(/\r\n/g, '\n');
const normTarget = target1C17.replace(/\r\n/g, '\n');
const normNew = new1C18.replace(/\r\n/g, '\n');

if (!normRoster.includes(normTarget)) {
  console.error("Could not find 1C 17 in roster!");
  process.exit(1);
}

normRoster = normRoster.replace(
  "// GCCPS Official Student Roster (572 Students from 1A to 6D)",
  "// GCCPS Official Student Roster (573 Students from 1A to 6D)"
);

normRoster = normRoster.replace(normTarget, normNew);

roster = isCRLF ? normRoster.replace(/\n/g, '\r\n') : normRoster;
fs.writeFileSync(rosterPath, roster, 'utf8');
console.log("Successfully added 1C 18 鄒采兒 to studentsRoster.ts!");

// Update StudentProfiles.tsx to make total student count dynamic
const profilesPath = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/components/Dashboards/TeacherDashboard/StudentProfiles.tsx');
let profiles = fs.readFileSync(profilesPath, 'utf8');
const isCRLF_P = profiles.includes('\r\n');
let normProfiles = profiles.replace(/\r\n/g, '\n');

normProfiles = normProfiles.replace(
  "{isSafetyCentre ? (classFilter === 'ALL' ? '全校 572 人' : `${classFilter} 班`) : `${selectedClass} 班`}",
  "{isSafetyCentre ? (classFilter === 'ALL' ? `全校 ${GCCPS_STUDENTS.filter(s => s.class !== 'TEST').length} 人` : `${classFilter} 班`) : `${selectedClass} 班`}"
);

normProfiles = normProfiles.replace(
  "🏫 全校總名冊 (572人)",
  "🏫 全校總名冊 ({GCCPS_STUDENTS.filter(s => s.class !== 'TEST').length}人)"
);

profiles = isCRLF_P ? normProfiles.replace(/\n/g, '\r\n') : normProfiles;
fs.writeFileSync(profilesPath, profiles, 'utf8');
console.log("Successfully updated StudentProfiles.tsx with dynamic counts!");
