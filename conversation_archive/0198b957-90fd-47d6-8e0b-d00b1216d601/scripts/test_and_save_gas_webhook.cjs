const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';
const { initializeApp } = require(path.join(basePath, 'node_modules/firebase/app'));
const { getFirestore, doc, setDoc, getDoc } = require(path.join(basePath, 'node_modules/firebase/firestore'));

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

const WEBHOOK_URL = "https://script.google.com/a/macros/mail.gccps.edu.hk/s/AKfycby3344eSxilpPjvnbAg6hzI58AWB31cKJrAbrGgKUN4oKZ-k4tpb73frJZsryEnvs91Xg/exec";

async function main() {
  console.log("1. Saving webhookUrl to system_settings/sparkle_email_config in Firestore...");
  const docRef = doc(db, "system_settings", "sparkle_email_config");
  await setDoc(docRef, {
    enabled: true,
    webhookUrl: WEBHOOK_URL,
    updatedAt: new Date().toISOString()
  }, { merge: true });
  console.log("✅ Webhook URL successfully saved to Firestore!");

  // Now let's test POSTing to the GAS Webhook!
  console.log("2. Testing POST request to Google Apps Script Webhook...");
  const payload = {
    to: "hony@mail.gccps.edu.hk",
    subject: "[Sparkle 測試信件] 天主教善導小學 — Google Apps Script 自動發信連通成功！",
    html: `
      <div style="font-family: sans-serif; padding: 20px; border: 1px solid #8b5cf6; border-radius: 12px; background: #faf5ff;">
        <h2 style="color: #6b21a8; margin-top: 0;">✨ 天主教善導小學 — Sparkle 智能心靈警報系統</h2>
        <p style="font-size: 15px; color: #374151;"><strong>恭喜！Google Apps Script 雲端發信中繼已成功接通！</strong></p>
        <p style="color: #4b5563; line-height: 1.6;">
          這是一封由 Sparkle 系統透過學校 Google Apps Script 雲端中繼自動寄出的測試信件。<br/>
          此發信通道<strong>100% 免登入、永久有效、24 小時全自動運作</strong>。
        </p>
        <hr style="border: none; border-top: 1px solid #e9d5ff; margin: 20px 0;"/>
        <p style="font-size: 12px; color: #9ca3af; margin: 0;">天主教善導小學 GCCPS • Sparkle Autonomous AI Relay Engine</p>
      </div>
    `,
    alertType: "TEST",
    source: "GCCPS_SPARKLE_SYSTEM"
  };

  try {
    const res = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow'
    });
    console.log("GAS Response Status:", res.status);
    const text = await res.text();
    console.log("GAS Response Body:", text);
  } catch (err) {
    console.error("GAS POST error:", err);
  }
}

main().then(() => process.exit(0)).catch(err => {
  console.error("Fatal:", err);
  process.exit(1);
});
