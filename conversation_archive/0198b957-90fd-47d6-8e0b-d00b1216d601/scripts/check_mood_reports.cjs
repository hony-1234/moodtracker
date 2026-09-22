const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';
const { initializeApp } = require(path.join(basePath, 'node_modules/firebase/app'));
const { getFirestore, collection, query, where, getDocs, doc, updateDoc } = require(path.join(basePath, 'node_modules/firebase/firestore'));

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
  const colRef = collection(db, "mood_reports");
  const snap = await getDocs(colRef);
  console.log(`Total mood_reports count: ${snap.size}`);
  snap.forEach(doc => {
    const data = doc.data();
    if (data.comment === 'happy' || data.studentEmail === 'hony@mail.gccps.edu.hk') {
      console.log("MATCH:", doc.id, "=>", {
        class: data.class || data.班別,
        studentNumber: data.studentNumber || data.學號,
        moodScore: data.moodScore || data.心情指數,
        comment: data.comment,
        status: data.status
      });
    }
  });
}

inspect().then(() => process.exit(0));
