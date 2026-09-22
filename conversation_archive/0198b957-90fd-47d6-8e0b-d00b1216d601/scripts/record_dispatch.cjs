const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';
const { initializeApp } = require(path.join(basePath, 'node_modules/firebase/app'));
const { getFirestore, collection, addDoc, serverTimestamp } = require(path.join(basePath, 'node_modules/firebase/firestore'));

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

async function record() {
  await addDoc(collection(db, "sparkle_dispatches"), {
    timestamp: new Date().toLocaleString('zh-HK'),
    to: ["hony@mail.gccps.edu.hk"],
    subject: "[Sparkle 測試成功] 天主教善導小學 — Google Apps Script 自動發信連通！",
    alertType: "TEST",
    channel: "GAS_WEBHOOK",
    status: "DELIVERED",
    details: "Google Apps Script 雲端中繼實體發信成功（免手動登入）",
    createdAt: serverTimestamp()
  });
  console.log("Recorded dispatch in sparkle_dispatches!");
}

record().then(() => process.exit(0));
