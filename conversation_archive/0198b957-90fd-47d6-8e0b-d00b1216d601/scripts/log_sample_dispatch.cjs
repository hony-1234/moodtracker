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

async function logDispatch() {
  await addDoc(collection(db, "sparkle_dispatches"), {
    timestamp: new Date().toLocaleString('zh-HK'),
    to: ["hony@mail.gccps.edu.hk"],
    subject: "[晨報範例] 天主教善導小學 — 全校心靈健康與 4Rs 每日晨間情報 (Gemini Spark AI 智能生成範例)",
    alertType: "MORNING_REPORT",
    channel: "GAS_WEBHOOK",
    status: "DELIVERED",
    details: "實體發送 Gemini Spark 全校每日心靈健康晨報範例（包含 4Rs 總評、優先名單、年級健康柱狀與早會錦囊）",
    createdAt: serverTimestamp()
  });
  console.log("Logged sample daily report dispatch to sparkle_dispatches!");
}

logDispatch().then(() => process.exit(0));
