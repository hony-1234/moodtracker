const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';
const { initializeApp } = require(path.join(basePath, 'node_modules/firebase/app'));
const { getFirestore, collection, getDocs } = require(path.join(basePath, 'node_modules/firebase/firestore'));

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

const isDangerousCrisisComment = (text, nlpResult) => {
  if (!text || !text.trim()) return false;
  const clean = text.trim();
  if (/笑死/.test(clean) && !/(想死|自殺|自殘|跳樓|割腕)/.test(clean)) return false;
  if (nlpResult && nlpResult.level === 'red') return true;
  const dangerRegex = /(自殺|自残|自殘|跳樓|跳楼|割腕|割手|鎅手|上吊|吊頸|尋死|寻死|想死|想消失|離開世界|不想活|不想生存|活著沒意思|傷害自己|做傻事|殺|斬|揍死|打死|弄死|同歸於盡|帶刀|帶槍|流血|流曬血|骨折|急症室|去醫院|叫白車|救護車|家暴|虐待|虐打|被打|打我|非禮|性侵|恐嚇|勒索|欺凌|死|去世|過世|離世|喪親|過身|出殯|喪禮)/i;
  return dangerRegex.test(clean);
};

async function testToday() {
  const snapshot = await getDocs(collection(db, 'mood_reports'));
  const allDocs = snapshot.docs.map(d => d.data());
  const today = '2026/9/15';
  const todayDocs = allDocs.filter(d => (d['日期'] || d.date || '').includes(today));

  console.log(`Total mood reports today (${today}): ${todayDocs.length}`);

  const lowScoreDocs = todayDocs.filter(d => {
    const score = parseInt(d.moodScore || d.心情指數 || '0', 10);
    return score > 0 && score < 3;
  });
  console.log(`Low score (<3) students today: ${lowScoreDocs.length}`);
  lowScoreDocs.forEach(d => {
    console.log(`- ${d.class || d.班別} ${d.studentNumber || d.學號} ${d.chineseName || d.studentName}: score=${d.moodScore || d.心情指數}, comment="${d.comment || d.有事情想向老師分享 || ''}"`);
  });

  const seriousCases = todayDocs.filter(d => {
    const comment = String(d.comment || d.有事情想向老師分享 || d.學生留言 || '').trim();
    return isDangerousCrisisComment(comment, null);
  });

  console.log(`\nFiltered Serious Cases (Dangerous comments only): ${seriousCases.length}`);
  seriousCases.forEach(d => {
    console.log(`- ${d.class || d.班別} ${d.studentNumber || d.學號} ${d.chineseName || d.studentName}: score=${d.moodScore || d.心情指數}, comment="${d.comment || d.有事情想向老師分享 || ''}"`);
  });
}

testToday().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
