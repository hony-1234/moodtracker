const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';

// In consecutiveDetection.ts, let's load compiled or test logic
function getEntryTimeMs(r) {
  if (!r) return 0;
  if (r.timestamp) {
    if (typeof r.timestamp === 'number') return r.timestamp;
  }
  if (r.date) {
    const parsed = new Date(r.date).getTime();
    if (!isNaN(parsed)) return parsed;
  }
  return 0;
}

function getEntryDateStr(r) {
  if (r.date) return String(r.date);
  const ms = getEntryTimeMs(r);
  if (ms > 0) {
    const d = new Date(ms);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
  return '';
}

function isSchoolDay(item) {
  const ms = getEntryTimeMs(item);
  let d;
  if (ms > 0) {
    d = new Date(ms);
  } else {
    const dStr = getEntryDateStr(item);
    if (!dStr) return true;
    d = new Date(dStr);
  }
  if (isNaN(d.getTime())) return true;
  const day = d.getDay();
  return day >= 1 && day <= 5;
}

function detectConsecutiveLowMood(reports, options = {}) {
  const {
    lowScoreThreshold = 3,
    criticalScoreThreshold = 2,
    minStreakDays = 3,
    onlySchoolDays = true,
    maxCalendarDaysGap = 7
  } = options;

  const studentMap = {};
  reports.forEach((r) => {
    const cls = String(r.class || '').trim();
    const sId = String(r.studentNumber || '').trim();
    if (!cls || !sId) return;
    const key = `${cls}_${sId}`;
    if (!studentMap[key]) studentMap[key] = [];
    studentMap[key].push(r);
  });

  const alerts = [];

  Object.keys(studentMap).forEach((key) => {
    const rawList = studentMap[key];
    const sorted = [...rawList].sort((a, b) => getEntryTimeMs(b) - getEntryTimeMs(a));

    const uniqueDayRecords = [];
    const seenDates = new Set();

    for (const item of sorted) {
      if (onlySchoolDays && !isSchoolDay(item)) {
        continue; // Only school days
      }
      const dStr = getEntryDateStr(item) || String(getEntryTimeMs(item));
      if (!seenDates.has(dStr)) {
        seenDates.add(dStr);
        uniqueDayRecords.push(item);
      }
    }

    if (uniqueDayRecords.length === 0) return;

    let lowStreak = 0;
    const streakDates = [];
    const streakScores = [];

    for (let i = 0; i < uniqueDayRecords.length; i++) {
      const rec = uniqueDayRecords[i];
      const score = parseInt(rec.moodScore, 10);

      if (i > 0) {
        const timeCur = getEntryTimeMs(rec);
        const timePrev = getEntryTimeMs(uniqueDayRecords[i - 1]);
        if (timeCur > 0 && timePrev > 0) {
          const gapDays = Math.abs(timePrev - timeCur) / (1000 * 60 * 60 * 24);
          if (gapDays > maxCalendarDaysGap) {
            break;
          }
        }
      }

      if (!isNaN(score) && score <= lowScoreThreshold && score > 0) {
        lowStreak++;
        streakDates.push(getEntryDateStr(rec));
        streakScores.push(score);
      } else {
        break;
      }
    }

    if (lowStreak >= minStreakDays) {
      alerts.push({
        class: uniqueDayRecords[0].class,
        studentNo: uniqueDayRecords[0].studentNumber,
        streakCount: lowStreak,
        dates: streakDates.reverse(),
        scores: streakScores.reverse()
      });
    }
  });

  return alerts;
}

// TEST 1: Friday 2026-09-11 + Saturday 2026-09-12 (weekend) + Monday 2026-09-14 + Tuesday 2026-09-15
// Student A submits:
// Fri: 2 (school day 1)
// Sat: 1 (weekend - should be IGNORED from school days)
// Mon: 2 (school day 2)
// Tue: 3 (school day 3)
const mockReports = [
  { class: '4A', studentNumber: '05', moodScore: 2, date: '2026-09-11T08:00:00Z', timestamp: new Date('2026-09-11T08:00:00Z').getTime() }, // Fri
  { class: '4A', studentNumber: '05', moodScore: 1, date: '2026-09-12T08:00:00Z', timestamp: new Date('2026-09-12T08:00:00Z').getTime() }, // Sat (weekend)
  { class: '4A', studentNumber: '05', moodScore: 2, date: '2026-09-14T08:00:00Z', timestamp: new Date('2026-09-14T08:00:00Z').getTime() }, // Mon
  { class: '4A', studentNumber: '05', moodScore: 3, date: '2026-09-15T08:00:00Z', timestamp: new Date('2026-09-15T08:00:00Z').getTime() }  // Tue
];

const results = detectConsecutiveLowMood(mockReports, { onlySchoolDays: true, minStreakDays: 3 });
console.log("Test Results:", JSON.stringify(results, null, 2));

if (results.length === 1 && results[0].streakCount === 3 && results[0].dates.length === 3) {
  console.log("✅ TEST PASSED: Weekend Saturday was properly ignored! Friday + Monday + Tuesday counted as 3 consecutive school days!");
} else {
  console.error("❌ TEST FAILED:", results);
  process.exit(1);
}
