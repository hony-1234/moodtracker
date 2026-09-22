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

async function save() {
  const docRef = doc(db, "system_settings", "gemini_config");
  await setDoc(docRef, {
    autoMorningSend: true,
    morningSendTime: "08:30",
    onlySchoolDays: true,
    modelName: "gemini-2.5-flash",
    recipients: [
      "hony@mail.gccps.edu.hk",
      "principal@mail.gccps.edu.hk",
      "vice_principal@mail.gccps.edu.hk",
      "counselor@mail.gccps.edu.hk",
      "social_worker@mail.gccps.edu.hk"
    ],
    updatedAt: new Date().toISOString()
  }, { merge: true });
  console.log("Successfully saved updated gemini_config (08:30, onlySchoolDays: true) to Firestore!");
}

save().then(() => process.exit(0)).catch(err => {
  console.error("Save error:", err);
  process.exit(1);
});
