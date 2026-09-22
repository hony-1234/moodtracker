const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';
const { initializeApp } = require(path.join(basePath, 'node_modules/firebase/app'));
const { getFirestore, doc, getDoc } = require(path.join(basePath, 'node_modules/firebase/firestore'));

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

async function check() {
  try {
    const s1 = await getDoc(doc(db, "gmail_credentials", "google_oauth"));
    console.log("gmail_credentials/google_oauth exists:", s1.exists(), s1.data());
    
    const s2 = await getDoc(doc(db, "system_settings", "global_alerts"));
    console.log("system_settings/global_alerts exists:", s2.exists(), s2.data());

    const s3 = await getDoc(doc(db, "system_settings", "sparkle_email_config"));
    console.log("system_settings/sparkle_email_config exists:", s3.exists(), s3.data());

    const s4 = await getDoc(doc(db, "system_settings", "push_notifications"));
    console.log("system_settings/push_notifications exists:", s4.exists(), s4.data());
  } catch (err) {
    console.error("Firestore read error:", err);
  }
}

check().then(() => process.exit(0));
