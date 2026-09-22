const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';
const { initializeApp } = require(path.join(basePath, 'node_modules/firebase/app'));
const { getFirestore, doc, updateDoc } = require(path.join(basePath, 'node_modules/firebase/firestore'));

const firebaseConfig = {
  apiKey: "AIzaSyCeF5DcXx8MKxNAK9RWHKaP5dwiltROtYQ",
  authDomain: "schoolmoodsystem.firebaseapp.com",
  projectId: "schoolmoodsystem",
  storageBucket: "schoolmoodsystem.firebasestorage.app",
  messagingSenderId: "508492659912",
  appId: "1:508492659912:web:480225fdce49c77dd239fd"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function resolveTestReport() {
  const docRef = doc(db, "mood_reports", "TEST_1_2026_9_12");
  await updateDoc(docRef, {
    status: "Resolved",
    actionTaken: "系統自動修正：留言「happy」為正向情緒，無需教師輔導跟進。"
  });
  console.log("Successfully resolved TEST_1_2026_9_12 in Firestore!");
}

resolveTestReport().then(() => process.exit(0)).catch(err => {
  console.error("Update error:", err);
  process.exit(1);
});
