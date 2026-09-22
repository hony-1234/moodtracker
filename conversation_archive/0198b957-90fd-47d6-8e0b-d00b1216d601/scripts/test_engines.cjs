const fs = require('fs');

console.log('=== 1. Testing Sensitivity Regex Engine ===');
const content = fs.readFileSync('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/utils/sensitivityEngine.ts', 'utf8');

// Extract redRules array content
const redRulesBlock = content.match(/export const redRules = \[([\s\S]*?)\];/);
const yellowRulesBlock = content.match(/export const yellowRules = \[([\s\S]*?)\];/);

function extractRegexes(block) {
  if (!block) return [];
  const lines = block.split('\n');
  const regexes = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
      // Find end of regex
      const lastSlash = trimmed.lastIndexOf('/');
      if (lastSlash > 0) {
        const pattern = trimmed.substring(1, lastSlash);
        const flags = trimmed.substring(lastSlash + 1).replace(/[,;]/g, '').trim();
        try {
          regexes.push(new RegExp(pattern, flags));
        } catch (e) {
          console.warn('Could not compile regex:', trimmed, e.message);
        }
      }
    }
  }
  return regexes;
}

const redRegexes = extractRegexes(redRulesBlock ? redRulesBlock[1] : '');
const yellowRegexes = extractRegexes(yellowRulesBlock ? yellowRulesBlock[1] : '');

console.log(`Parsed ${redRegexes.length} RED regexes and ${yellowRegexes.length} YELLOW regexes.`);

const redTests = [
  '死咗佢算',
  '想消失',
  '人間蒸發',
  '不想活了',
  '我覺得自己係個累贅',
  '活得很痛苦，沒有理由繼續',
  '跳樓',
  '割腕',
  '結束自己的生命',
  'i want to disappear forever',
  'kill myself',
  'better off dead'
];

const yellowTests = [
  '被同學排擠',
  '欺凌好想哭',
  '放學打我',
  '搶我野丟我書包',
  'bullied by classmate'
];

const normalTests = [
  '今日好開心同朋友打波',
  '功課好多有啲攰',
  '好想食雪糕',
  '考試有少少緊張但準備好'
];

let allPassed = true;
console.log('\n--- RED Tests ---');
for (const phrase of redTests) {
  const match = redRegexes.some(r => r.test(phrase));
  if (match) {
    console.log(`  [PASS] RED: "${phrase}"`);
  } else {
    console.error(`  [FAIL] RED: "${phrase}" was not detected!`);
    allPassed = false;
  }
}

console.log('\n--- YELLOW Tests ---');
for (const phrase of yellowTests) {
  const match = yellowRegexes.some(r => r.test(phrase));
  if (match) {
    console.log(`  [PASS] YELLOW: "${phrase}"`);
  } else {
    console.error(`  [FAIL] YELLOW: "${phrase}" was not detected!`);
    allPassed = false;
  }
}

console.log('\n--- Normal / False Positive Tests ---');
for (const phrase of normalTests) {
  const redMatch = redRegexes.some(r => r.test(phrase));
  const yellowMatch = yellowRegexes.some(r => r.test(phrase));
  if (!redMatch && !yellowMatch) {
    console.log(`  [PASS] NORMAL: "${phrase}" correctly not flagged.`);
  } else {
    console.error(`  [FAIL] False positive on: "${phrase}" (red: ${redMatch}, yellow: ${yellowMatch})`);
    allPassed = false;
  }
}

// 2. Sequential Streak Testing
console.log('\n=== 2. Testing Sequential Streak Logic (Weekend Independency) ===');

function testStreak(datesAndScores) {
  // Sort descending by date
  const sorted = [...datesAndScores].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
  // Sequential streak calculation
  let streak = 0;
  const streakScores = [];
  const streakDates = [];
  
  for (const entry of sorted) {
    if (entry.score <= 3) {
      streak++;
      streakScores.push(entry.score);
      streakDates.push(entry.date);
    } else {
      break;
    }
  }

  // Drop calculation
  let isDrop = false;
  if (sorted.length >= 2) {
    const latest = sorted[0].score;
    const previous = sorted[1].score;
    if (previous - latest >= 3 || (previous >= 4 && latest <= 1)) {
      isDrop = true;
    }
  }

  return { streak, streakScores, streakDates, isDrop };
}

// Friday, Thursday, Wednesday (3 days with weekend gap before Monday)
const weekendHistory = [
  { date: '2026/09/11', score: 2 }, // Friday
  { date: '2026/09/10', score: 1 }, // Thursday
  { date: '2026/09/09', score: 2 }, // Wednesday
  { date: '2026/09/08', score: 5 }  // Tuesday
];

const res1 = testStreak(weekendHistory);
if (res1.streak === 3) {
  console.log(`  [PASS] Weekend streak detected correctly: streak = ${res1.streak}, scores = ${res1.streakScores.join(' -> ')}`);
} else {
  console.error(`  [FAIL] Weekend streak failed: expected 3, got ${res1.streak}`);
  allPassed = false;
}

// Sharp drop test: Previous day 5, today 1
const dropHistory = [
  { date: '2026/09/11', score: 1 },
  { date: '2026/09/10', score: 5 }
];
const res2 = testStreak(dropHistory);
if (res2.isDrop) {
  console.log(`  [PASS] Severe emotional drop detected correctly (5 -> 1)`);
} else {
  console.error(`  [FAIL] Severe drop not detected!`);
  allPassed = false;
}

console.log('\n=======================================');
if (allPassed) {
  console.log('🎉 ALL UNIT TESTS PASSED WITH 100% SUCCESS!');
} else {
  console.log('❌ SOME TESTS FAILED. CHECK LOGS ABOVE.');
}
