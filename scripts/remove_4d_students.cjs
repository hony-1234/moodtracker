const fs = require('fs');
const path = require('path');
const { initializeApp } = require('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/node_modules/firebase/app');
const { getFirestore, doc, deleteDoc, getDoc } = require('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/node_modules/firebase/firestore');

// 1. Update studentsRoster.ts
const rosterPath = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/data/studentsRoster.ts');
let roster = fs.readFileSync(rosterPath, 'utf8');
const isCRLF = roster.includes('\r\n');
let normRoster = roster.replace(/\r\n/g, '\n');

const target4D6 = `  {
    "class": "4D",
    "number": 6,
    "chineseName": "夏泳心",
    "englishName": "HA WING SUM",
    "studentId": "s231022",
    "email": "s231022@mail.gccps.edu.hk"
  },
`;

if (!normRoster.includes(target4D6)) {
  console.error("Target 4D 6 not found in studentsRoster.ts!");
  process.exit(1);
}

normRoster = normRoster.replace(
  "// GCCPS Official Student Roster (574 Students from 1A to 6D)",
  "// GCCPS Official Student Roster (573 Students from 1A to 6D)"
);

normRoster = normRoster.replace(target4D6, "");

roster = isCRLF ? normRoster.replace(/\n/g, '\r\n') : normRoster;
fs.writeFileSync(rosterPath, roster, 'utf8');
console.log("Successfully removed 4D 6 from studentsRoster.ts!");

// 2. Remove from Firestore
const firebaseConfig = {
  apiKey: 'AIzaSyCeF5DcXx8MKxNAK9RWHKaP5dwiltROtYQ',
  authDomain: 'schoolmoodsystem.firebaseapp.com',
  projectId: 'schoolmoodsystem'
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function cleanFirestore() {
  // Delete student profile s231022
  await deleteDoc(doc(db, 'students', 's231022'));
  console.log("Deleted students/s231022 from Firestore");

  // Delete batch placeholder mood report f26GcMj596cwvLkrmLZo if exists
  await deleteDoc(doc(db, 'mood_reports', 'f26GcMj596cwvLkrmLZo'));
  console.log("Deleted mood_reports/f26GcMj596cwvLkrmLZo from Firestore");
}

cleanFirestore()
  .then(() => {
    console.log("All removals completed successfully!");
    process.exit(0);
  })
  .catch(err => {
    console.error("Firestore removal failed:", err);
    process.exit(1);
  });
