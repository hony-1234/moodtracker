const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/utils/consecutiveDetection.ts');
let content = fs.readFileSync(targetFile, 'utf8');

const isCRLF = content.includes('\r\n');
let norm = content.replace(/\r\n/g, '\n');

// 1. Update ConsecutiveOptions interface
norm = norm.replace(
`export interface ConsecutiveOptions {
  lowScoreThreshold?: number; // e.g. score <= 3 (default: 3)
  criticalScoreThreshold?: number; // e.g. score <= 2 (default: 2)
  minStreakDays?: number; // e.g. 3 consecutive days (default: 3)
  detectSevereDrop?: boolean; // detect >= 3 points drop (default: true)
}`,
`export interface ConsecutiveOptions {
  lowScoreThreshold?: number; // e.g. score <= 3 (default: 3)
  criticalScoreThreshold?: number; // e.g. score <= 2 (default: 2)
  minStreakDays?: number; // e.g. 3 consecutive days (default: 3)
  detectSevereDrop?: boolean; // detect >= 3 points drop (default: true)
  onlySchoolDays?: boolean; // only count school days: Monday-Friday (default: true)
  maxCalendarDaysGap?: number; // max calendar days allowed between consecutive submissions (default: 7 days)
}`
);

// 2. Add isSchoolDay helper
const isSchoolDayHelper = `// Helper to determine if an entry falls on a school day (Monday to Friday, 1..5)
export const isSchoolDay = (item: any): boolean => {
  const ms = getEntryTimeMs(item);
  let d: Date;
  if (ms > 0) {
    d = new Date(ms);
  } else {
    const dStr = getEntryDateStr(item);
    if (!dStr) return true;
    d = new Date(dStr);
  }
  if (isNaN(d.getTime())) return true;
  const day = d.getDay(); // 0 is Sunday, 6 is Saturday
  return day >= 1 && day <= 5;
};
`;

if (!norm.includes('export const isSchoolDay')) {
  norm = norm.replace(
    '// Helper to get formatted display date YYYY-MM-DD',
    isSchoolDayHelper + '\n// Helper to get formatted display date YYYY-MM-DD'
  );
}

// 3. Update detectConsecutiveLowMood defaults & options extraction
norm = norm.replace(
`  const {
    lowScoreThreshold = 3,
    criticalScoreThreshold = 2,
    minStreakDays = 3,
    detectSevereDrop = true,
  } = options;`,
`  const {
    lowScoreThreshold = 3,
    criticalScoreThreshold = 2,
    minStreakDays = 3,
    detectSevereDrop = true,
    onlySchoolDays = true,
    maxCalendarDaysGap = 7,
  } = options;`
);

// 4. Update uniqueDayRecords filter
norm = norm.replace(
`    for (const item of sorted) {
      const dStr = getEntryDateStr(item) || String(getEntryTimeMs(item));
      if (!seenDates.has(dStr)) {
        seenDates.add(dStr);
        uniqueDayRecords.push(item);
      }
    }`,
`    for (const item of sorted) {
      if (onlySchoolDays && !isSchoolDay(item)) {
        continue; // Only count school days (Monday - Friday)
      }
      const dStr = getEntryDateStr(item) || String(getEntryTimeMs(item));
      if (!seenDates.has(dStr)) {
        seenDates.add(dStr);
        uniqueDayRecords.push(item);
      }
    }`
);

// 5. Update streak loop to check gap between school day submissions
norm = norm.replace(
`    for (let i = 0; i < uniqueDayRecords.length; i++) {
      const rec = uniqueDayRecords[i];
      const score = parseInt(rec.moodScore || rec.心情指數 || '5', 10);
      if (!isNaN(score) && score <= lowScoreThreshold && score > 0) {
        lowStreak++;
        streakDates.push(getEntryDateStr(rec));
        streakScores.push(score);
        streakComments.push(rec.comment || rec.學生留言 || '');
      } else {
        // Streak broken
        break;
      }
    }`,
`    for (let i = 0; i < uniqueDayRecords.length; i++) {
      const rec = uniqueDayRecords[i];
      const score = parseInt(rec.moodScore || rec.心情指數 || '5', 10);

      // Verify gap between consecutive school day submissions does not exceed threshold (e.g. 7 calendar days to cross weekends/short breaks)
      if (i > 0) {
        const timeCur = getEntryTimeMs(rec);
        const timePrev = getEntryTimeMs(uniqueDayRecords[i - 1]);
        if (timeCur > 0 && timePrev > 0) {
          const gapDays = Math.abs(timePrev - timeCur) / (1000 * 60 * 60 * 24);
          if (gapDays > maxCalendarDaysGap) {
            break; // Gap too wide between school day submissions
          }
        }
      }

      if (!isNaN(score) && score <= lowScoreThreshold && score > 0) {
        lowStreak++;
        streakDates.push(getEntryDateStr(rec));
        streakScores.push(score);
        streakComments.push(rec.comment || rec.學生留言 || '');
      } else {
        // Streak broken
        break;
      }
    }`
);

// 6. Update description text
norm = norm.replace(
  'description: `連續 ${lowStreak} 次填報心情指數低於或等於 ${lowScoreThreshold} 分 (${streakScores.slice().reverse().join(\'分 → \')}分)`',
  'description: `連續 ${lowStreak} 個上課日填報心情指數低於或等於 ${lowScoreThreshold} 分 (${streakScores.slice().reverse().join(\'分 → \')}分) [僅計上課日]`'
);

content = isCRLF ? norm.replace(/\n/g, '\r\n') : norm;
fs.writeFileSync(targetFile, content, 'utf8');
console.log('Successfully updated consecutiveDetection.ts!');
