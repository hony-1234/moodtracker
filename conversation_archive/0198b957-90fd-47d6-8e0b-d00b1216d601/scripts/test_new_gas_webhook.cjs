const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';
const { initializeApp } = require(path.join(basePath, 'node_modules/firebase/app'));
const { getFirestore, doc, setDoc } = require(path.join(basePath, 'node_modules/firebase/firestore'));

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

const NEW_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycby3344eSxilpPjvnbAg6hzI58AWB31cKJrAbrGgKUN4oKZ-k4tpb73frJZsryEnvs91Xg/exec";

async function main() {
  console.log("1. Saving updated webhookUrl to system_settings/sparkle_email_config in Firestore...");
  const docRef = doc(db, "system_settings", "sparkle_email_config");
  await setDoc(docRef, {
    enabled: true,
    webhookUrl: NEW_WEBHOOK_URL,
    updatedAt: new Date().toISOString()
  }, { merge: true });
  console.log("✅ Webhook URL successfully saved to Firestore!");

  console.log("2. Testing POST request to updated Google Apps Script Webhook...");
  const payload = {
    to: "hony@mail.gccps.edu.hk",
    subject: "[Sparkle 測試成功] 天主教善導小學 — Google Apps Script 自動發信連通！",
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0;">
        <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 20px; border-bottom: 2px solid #8b5cf6; padding-bottom: 12px;">
          <span style="font-size: 28px;">✨</span>
          <div>
            <h2 style="margin: 0; color: #1e1b4b; font-size: 18px; font-weight: 800;">天主教善導小學 Sparkle 智能心靈警報系統</h2>
            <p style="margin: 2px 0 0 0; color: #64748b; font-size: 12px;">自動化郵件通道連通性測試報告</p>
          </div>
        </div>
        
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 16px; margin-bottom: 20px;">
          <p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 700; color: #166534;">🎉 恭喜！Google Apps Script 雲端發信中繼已完全接通！</p>
          <p style="margin: 0; font-size: 13px; color: #15803d; line-height: 1.6;">
            這封郵件證明您的 Google Apps Script 雲端中繼運作完全正常。<br/>
            日後全校任何學生出現高危字詞、連續低分或情緒急降時，Sparkle 智能系統皆會在此背景通道全自動、默默為全體主管與輔導團隊送達最新預警，<strong>完全無需教職員進行任何手動 Google 登入或維護 Token</strong>。
          </p>
        </div>

        <div style="font-size: 11px; color: #94a3b8; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 12px;">
          天主教善導小學 GCCPS • 學生全人發展與 4Rs 心靈成長計劃 • Sparkle AI Autonomous Engine
        </div>
      </div>
    `,
    alertType: "TEST",
    source: "GCCPS_SPARKLE_SYSTEM"
  };

  try {
    const res = await fetch(NEW_WEBHOOK_URL, {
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
