const fs = require('fs');
const path = require('path');

// 1. Update sensitivityEngine.ts
const enginePath = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/utils/sensitivityEngine.ts');
let engineContent = fs.readFileSync(enginePath, 'utf8');
const isCRLF_E = engineContent.includes('\r\n');
let normE = engineContent.replace(/\r\n/g, '\n');

const oldGreenSection = `export const greenRules = [
  /(開玩笑|只是玩笑|講笑|讲笑|玩下啫|隨便講下|随便说说|聽歌|歌名|歌詞|歌词)/,
  /(開心|开心|高興|高兴|快樂|快乐|幸福|好玩|感激|多謝|謝謝|多谢|谢谢|感恩)/,
  /(我愛|我爱|喜歡|喜欢|讚|讚好|超讚|好棒|好正)/,
  /(努力|加油|堅持|继续加油|進步|進步左|考好)/,
  /(攰|累|眼瞓|功課多|好多功課|考試壓力|溫書|温习|默書|默书|放假|旅行)/,
  /(good|great|happy|fun|awesome|nice|thank|thanks|love|appreciate|excited|tired)/i
];`;

const newGreenSection = `// Positive / Safe Expressions (Never a warning)
export const positiveRules = [
  /(開心|开心|高興|高兴|快樂|快乐|幸福|好玩|感激|多謝|謝謝|多谢|谢谢|感恩)/,
  /(我愛|我爱|喜歡|喜欢|讚|讚好|超讚|好棒|好正)/,
  /(努力|加油|堅持|继续加油|進步|進步左|考好)/,
  /(放假|旅行)/,
  /\\b(good|great|happy|fun|awesome|nice|thank|thanks|love|appreciate|excited)\\b/i
];

// Context Mitigators / Clarifications
export const contextMitigatorRules = [
  /(開玩笑|只是玩笑|講笑|讲笑|玩下啫|隨便講下|随便说说|聽歌|歌名|歌詞|歌词)/
];

// Mild Everyday School Fatigue / Academic Pressure (Informational only)
export const mildStressRules = [
  /(攰|累|好攰|好累|眼瞓|好眼瞓|功課多|好多功課|考試壓力|溫書|温习|默書|默书)/,
  /\\b(tired|exhausted|sleepy|stressed)\\b/i
];

export const greenRules = mildStressRules;`;

normE = normE.replace(oldGreenSection, newGreenSection);

const oldNlpScan = `  // Check GREEN / Mild Rules
  for (const rule of greenRules) {
    if (rule.test(normalized)) {
      return {
        level: 'green',
        category: 'general',
        matchedRuleSummary: 'Mild/Normal Sentiment'
      };
    }
  }`;

const newNlpScan = `  // Check Positive rules first -> strictly safe, no warning
  for (const rule of positiveRules) {
    if (rule.test(normalized)) {
      return {
        level: 'none',
        category: 'general',
        matchedRuleSummary: 'Positive Sentiment'
      };
    }
  }

  // Check Context Mitigators -> strictly safe, no warning
  for (const rule of contextMitigatorRules) {
    if (rule.test(normalized)) {
      return {
        level: 'none',
        category: 'general',
        matchedRuleSummary: 'Context Mitigator'
      };
    }
  }

  // Check MILD fatigue / academic stress rules
  for (const rule of mildStressRules) {
    if (rule.test(normalized)) {
      return {
        level: 'green',
        category: 'distress',
        matchedRuleSummary: 'Mild School Fatigue/Stress'
      };
    }
  }`;

normE = normE.replace(oldNlpScan, newNlpScan);

engineContent = isCRLF_E ? normE.replace(/\n/g, '\r\n') : normE;
fs.writeFileSync(enginePath, engineContent, 'utf8');
console.log('Updated sensitivityEngine.ts!');

// 2. Update App.tsx submission status
const appPath = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/App.tsx');
let appContent = fs.readFileSync(appPath, 'utf8');
const isCRLF_A = appContent.includes('\r\n');
let normA = appContent.replace(/\r\n/g, '\n');

normA = normA.replace(
  'status: getWarningLevel(studentComment) !== \'none\' ? "Pending" : "Resolved"',
  'status: (getWarningLevel(studentComment) === "red" || getWarningLevel(studentComment) === "yellow" || studentMood <= 2) ? "Pending" : "Resolved"'
);

appContent = isCRLF_A ? normA.replace(/\n/g, '\r\n') : normA;
fs.writeFileSync(appPath, appContent, 'utf8');
console.log('Updated App.tsx submission status!');

// 3. Update ReportList.tsx green badge
const reportListPath = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/components/Dashboards/TeacherDashboard/ReportList.tsx');
let listContent = fs.readFileSync(reportListPath, 'utf8');
const isCRLF_L = listContent.includes('\r\n');
let normL = listContent.replace(/\r\n/g, '\n');

normL = normL.replace(
  'warningBadge = <span className="bg-emerald-100 text-emerald-700 text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1"><Activity className="w-3.5 h-3.5" /> 輕微壓力警示</span>;',
  'warningBadge = <span className="bg-emerald-100 text-emerald-700 text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1"><Activity className="w-3.5 h-3.5" /> 輕微學業疲累</span>;'
);

listContent = isCRLF_L ? normL.replace(/\n/g, '\r\n') : normL;
fs.writeFileSync(reportListPath, listContent, 'utf8');
console.log('Updated ReportList.tsx badge!');
