const fs = require('fs');
const path = require('path');
const { initializeApp } = require('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/node_modules/firebase/app');
const { getFirestore, doc, setDoc } = require('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/node_modules/firebase/firestore');

// 1. Update studentsRoster.ts
const rosterPath = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/data/studentsRoster.ts');
let roster = fs.readFileSync(rosterPath, 'utf8');
const isCRLF = roster.includes('\r\n');
let normRoster = roster.replace(/\r\n/g, '\n');

const target2C22 = `  {
    "class": "2C",
    "number": 22,
    "chineseName": "張曼菁",
    "englishName": "ZHANG MANJING",
    "studentId": "s262006",
    "email": "s262006@mail.gccps.edu.hk"
  },`;

const new2C23 = `  {
    "class": "2C",
    "number": 22,
    "chineseName": "張曼菁",
    "englishName": "ZHANG MANJING",
    "studentId": "s262006",
    "email": "s262006@mail.gccps.edu.hk"
  },
  {
    "class": "2C",
    "number": 23,
    "chineseName": "鄒書藝",
    "englishName": "CHAU SHU NGAI",
    "studentId": "",
    "email": ""
  },`;

if (!normRoster.includes(target2C22)) {
  console.error("Target 2C 22 not found in studentsRoster.ts!");
  process.exit(1);
}

normRoster = normRoster.replace(
  "// GCCPS Official Student Roster (573 Students from 1A to 6D)",
  "// GCCPS Official Student Roster (574 Students from 1A to 6D)"
);

normRoster = normRoster.replace(target2C22, new2C23);
roster = isCRLF ? normRoster.replace(/\n/g, '\r\n') : normRoster;
fs.writeFileSync(rosterPath, roster, 'utf8');
console.log("Successfully added 2C 23 鄒書藝 to studentsRoster.ts!");

// 2. Add to Firestore students collection
const firebaseConfig = {
  apiKey: 'AIzaSyCeF5DcXx8MKxNAK9RWHKaP5dwiltROtYQ',
  authDomain: 'schoolmoodsystem.firebaseapp.com',
  projectId: 'schoolmoodsystem'
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function syncFirestore() {
  await setDoc(doc(db, 'students', 'student_2C_23'), {
    class: '2C',
    number: 23,
    chineseName: '鄒書藝',
    englishName: 'CHAU SHU NGAI',
    studentId: '',
    email: '',
    role: 'student',
    school: '天主教善導小學',
    schoolCode: 'GCCPS',
    updatedAt: new Date().toISOString()
  }, { merge: true });

  await setDoc(doc(db, 'students', 'student_1C_18'), {
    class: '1C',
    number: 18,
    chineseName: '鄒采兒',
    englishName: 'CHAU CHOI YI',
    studentId: '',
    email: '',
    role: 'student',
    school: '天主教善導小學',
    schoolCode: 'GCCPS',
    updatedAt: new Date().toISOString()
  }, { merge: true });

  console.log("Successfully synced student records into Firestore students collection!");
}

syncFirestore()
  .then(() => process.exit(0))
  .catch(err => {
    console.error("Firestore sync failed:", err);
    process.exit(1);
  });
