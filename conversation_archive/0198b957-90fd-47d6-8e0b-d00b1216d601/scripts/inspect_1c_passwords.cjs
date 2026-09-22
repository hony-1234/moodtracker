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

async function inspect() {
  const docSnap = await getDoc(doc(db, "class_passwords", "1C"));
  if (docSnap.exists()) {
    console.log("1C class_passwords:", JSON.stringify(docSnap.data(), null, 2));
  } else {
    console.log("No 1C doc found in class_passwords");
  }
}

inspect().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
