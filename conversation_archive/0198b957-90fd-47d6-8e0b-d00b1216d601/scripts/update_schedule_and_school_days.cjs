const fs = require('fs');
const path = require('path');

// 1. Update geminiSparkService.ts
const sparkServiceFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/services/geminiSparkService.ts');
let sparkContent = fs.readFileSync(sparkServiceFile, 'utf8');
const isCRLF_S = sparkContent.includes('\r\n');
let normS = sparkContent.replace(/\r\n/g, '\n');

normS = normS.replace(
`export interface GeminiConfig {
  apiKey: string;
  modelName: string; // default: 'gemini-2.5-flash'
  autoMorningSend: boolean;
  morningSendTime: string; // e.g. '07:45'
  recipients: string[]; // e.g. ['principal@gccps.edu.hk', 'counselor@gccps.edu.hk']
  lastSentDate?: string; // YYYY-MM-DD
}`,
`export interface GeminiConfig {
  apiKey: string;
  modelName: string; // default: 'gemini-2.5-flash'
  autoMorningSend: boolean;
  morningSendTime: string; // e.g. '08:30'
  onlySchoolDays?: boolean; // default: true (Monday to Friday only)
  recipients: string[];
  lastSentDate?: string; // YYYY-MM-DD
}`
);

normS = normS.replace(
`export const DEFAULT_GEMINI_CONFIG: GeminiConfig = {
  apiKey: (import.meta as any).env?.VITE_GEMINI_API_KEY || '',
  modelName: 'gemini-2.5-flash',
  autoMorningSend: true,
  morningSendTime: '07:45',
  recipients: [`,
`export const DEFAULT_GEMINI_CONFIG: GeminiConfig = {
  apiKey: (import.meta as any).env?.VITE_GEMINI_API_KEY || '',
  modelName: 'gemini-2.5-flash',
  autoMorningSend: true,
  morningSendTime: '08:30',
  onlySchoolDays: true,
  recipients: [`
);

normS = normS.replace(
`  const consecutiveAlerts: ConsecutiveLowMoodAlert[] = detectConsecutiveLowMood(allReports, {
    lowScoreThreshold: 3,
    criticalScoreThreshold: 2,
    minStreakDays: 3,
    detectSevereDrop: true
  });`,
`  const consecutiveAlerts: ConsecutiveLowMoodAlert[] = detectConsecutiveLowMood(allReports, {
    lowScoreThreshold: 3,
    criticalScoreThreshold: 2,
    minStreakDays: 3,
    detectSevereDrop: true,
    onlySchoolDays: true
  });`
);

sparkContent = isCRLF_S ? normS.replace(/\n/g, '\r\n') : normS;
fs.writeFileSync(sparkServiceFile, sparkContent, 'utf8');
console.log('Updated geminiSparkService.ts!');

// 2. Update App.tsx
const appFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/App.tsx');
let appContent = fs.readFileSync(appFile, 'utf8');
const isCRLF_A = appContent.includes('\r\n');
let normA = appContent.replace(/\r\n/g, '\n');

const oldAppScheduler = `        const now = new Date();
        const currentHours = String(now.getHours()).padStart(2, '0');
        const currentMinutes = String(now.getMinutes()).padStart(2, '0');
        const currentTime = \`\${currentHours}:\${currentMinutes}\`;
        const targetTime = config.morningSendTime || '07:45';
        const todayDateStr = formatDateObj(now);`;

const newAppScheduler = `        const now = new Date();
        const dayOfWeek = now.getDay();
        const onlySchoolDays = config.onlySchoolDays !== false;

        // Only send on school days (Monday=1 to Friday=5)
        if (onlySchoolDays && (dayOfWeek === 0 || dayOfWeek === 6)) {
          return;
        }

        const currentHours = String(now.getHours()).padStart(2, '0');
        const currentMinutes = String(now.getMinutes()).padStart(2, '0');
        const currentTime = \`\${currentHours}:\${currentMinutes}\`;
        const targetTime = config.morningSendTime || '08:30';
        const todayDateStr = formatDateObj(now);`;

if (normA.includes(oldAppScheduler)) {
  normA = normA.replace(oldAppScheduler, newAppScheduler);
  console.log('Updated morning dispatch schedule in App.tsx!');
} else {
  console.warn('Could not match oldAppScheduler in App.tsx');
}

normA = normA.replace(
`  const consecutiveLowMoodStudents = useMemo(() => {
    return detectConsecutiveLowMood(reports, {
      lowScoreThreshold: 3,
      criticalScoreThreshold: 2,
      minStreakDays: 3,
      detectSevereDrop: true
    });
  }, [reports]);`,
`  const consecutiveLowMoodStudents = useMemo(() => {
    return detectConsecutiveLowMood(reports, {
      lowScoreThreshold: 3,
      criticalScoreThreshold: 2,
      minStreakDays: 3,
      detectSevereDrop: true,
      onlySchoolDays: true
    });
  }, [reports]);`
);

appContent = isCRLF_A ? normA.replace(/\n/g, '\r\n') : normA;
fs.writeFileSync(appFile, appContent, 'utf8');
console.log('Updated App.tsx!');

// 3. Update GeminiDailyReportPanel.tsx
const panelFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/components/Dashboards/TeacherDashboard/GeminiDailyReportPanel.tsx');
let panelContent = fs.readFileSync(panelFile, 'utf8');
const isCRLF_P = panelContent.includes('\r\n');
let normP = panelContent.replace(/\r\n/g, '\n');

normP = normP.replace(
  "const [sendTime, setSendTime] = useState<string>('07:45');",
  "const [sendTime, setSendTime] = useState<string>('08:30');\n  const [onlySchoolDays, setOnlySchoolDays] = useState<boolean>(true);"
);

normP = normP.replace(
  "setSendTime(savedConfig.morningSendTime || '07:45');",
  "setSendTime(savedConfig.morningSendTime || '08:30');\n        setOnlySchoolDays(savedConfig.onlySchoolDays !== undefined ? savedConfig.onlySchoolDays : true);"
);

normP = normP.replace(
`    const newConfig: GeminiConfig = {
      apiKey: apiKey.trim(),
      modelName: 'gemini-2.5-flash',
      autoMorningSend: autoSend,
      morningSendTime: sendTime,
      recipients: recipientsList.length > 0 ? recipientsList : DEFAULT_GEMINI_CONFIG.recipients
    };`,
`    const newConfig: GeminiConfig = {
      apiKey: apiKey.trim(),
      modelName: 'gemini-2.5-flash',
      autoMorningSend: autoSend,
      morningSendTime: sendTime,
      onlySchoolDays: onlySchoolDays,
      recipients: recipientsList.length > 0 ? recipientsList : DEFAULT_GEMINI_CONFIG.recipients
    };`
);

// UI checkbox for only school days
const oldUiBlock = `                <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="time"
                    value={sendTime}
                    onChange={(e) => setSendTime(e.target.value)}
                    className="text-xs font-bold text-slate-800 bg-transparent border-none focus:outline-none"
                  />
                </div>
              </div>`;

const newUiBlock = `                <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="time"
                    value={sendTime}
                    onChange={(e) => setSendTime(e.target.value)}
                    className="text-xs font-bold text-slate-800 bg-transparent border-none focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                  <input
                    type="checkbox"
                    checked={onlySchoolDays}
                    onChange={(e) => setOnlySchoolDays(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>僅於上課日發送（週一至週五，排除週末假日）</span>
                </label>
              </div>`;

if (normP.includes(oldUiBlock)) {
  normP = normP.replace(oldUiBlock, newUiBlock);
}

panelContent = isCRLF_P ? normP.replace(/\n/g, '\r\n') : normP;
fs.writeFileSync(panelFile, panelContent, 'utf8');
console.log('Updated GeminiDailyReportPanel.tsx!');

// 4. Update TeacherDashboard/Index.tsx
const teacherFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/components/Dashboards/TeacherDashboard/Index.tsx');
let teacherContent = fs.readFileSync(teacherFile, 'utf8');
const isCRLF_T = teacherContent.includes('\r\n');
let normT = teacherContent.replace(/\r\n/g, '\n');

normT = normT.replace(
  '每日晨報自動派發：<strong className="text-indigo-700">07:45</strong>',
  '每日晨報自動派發：<strong className="text-indigo-700">08:30（上課日）</strong>'
);

normT = normT.replace(
  '當學生提交低分情緒或每日 07:45 晨報產出時',
  '當學生提交低分情緒或上課日 08:30 晨報產出時'
);

teacherContent = isCRLF_T ? normT.replace(/\n/g, '\r\n') : normT;
fs.writeFileSync(teacherFile, teacherContent, 'utf8');
console.log('Updated TeacherDashboard/Index.tsx!');
