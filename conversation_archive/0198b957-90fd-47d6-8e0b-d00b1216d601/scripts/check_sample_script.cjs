const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';
const { initializeApp } = require(path.join(basePath, 'node_modules/firebase/app'));
const { getFirestore } = require(path.join(basePath, 'node_modules/firebase/firestore'));

const firebaseConfig = {
  apiKey: "AIzaSyCeF5DcXx8MKxNAK9RWHKaP5dwiltROtYQ",
  authDomain: "schoolmoodsystem.firebaseapp.com",
  projectId: "schoolmoodsystem",
  storageBucket: "schoolmoodsystem.firebasestorage.app",
  messagingSenderId: "508492659912",
  appId: "1:508492659912:web:480225fdce49c77dd239fd"
};

const app = initializeApp(firebaseConfig);

async function testSampleReport() {
  const { testSparkleAutonomousDispatch } = await import(path.join(basePath, 'src/services/sparkleEmailService.ts'));
  console.log("Calling testSparkleAutonomousDispatch('hony@mail.gccps.edu.hk')...");
  const result = await testSparkleAutonomousDispatch('hony@mail.gccps.edu.hk');
  console.log("Result:", result);
}

// Since src/services/sparkleEmailService.ts is TypeScript, let's test via direct node script or compile
console.log("Direct script ready");
