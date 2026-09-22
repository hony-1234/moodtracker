const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';
const { initializeApp } = require(path.join(basePath, 'node_modules/firebase/app'));
const { getFirestore, collection, query, where, getDocs } = require(path.join(basePath, 'node_modules/firebase/firestore'));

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
  const colRef = collection(db, "reports");
  const q = query(colRef, where("email", "==", "hony@mail.gccps.edu.hk"));
  const snap = await getDocs(q);
  console.log(`Found ${snap.size} reports for hony@mail.gccps.edu.hk`);
  snap.forEach(doc => {
    console.log(doc.id, "=>", doc.data());
  });
}

inspect().then(() => process.exit(0));
