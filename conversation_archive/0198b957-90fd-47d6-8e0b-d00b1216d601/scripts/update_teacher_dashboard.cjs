const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/components/Dashboards/TeacherDashboard/Index.tsx');
let content = fs.readFileSync(targetFile, 'utf8');

// 1. Add import for GeminiDailyReportPanel
if (!content.includes('GeminiDailyReportPanel')) {
  content = content.replace(
    "import { DualTrackStudentReportModal } from '../../Reports/DualTrackStudentReportModal';",
    "import { DualTrackStudentReportModal } from '../../Reports/DualTrackStudentReportModal';\nimport { GeminiDailyReportPanel } from './GeminiDailyReportPanel';"
  );
}

// 2. Update activeTab type in TeacherDashboardProps
content = content.replace(
  "activeTab: 'REPORTS' | 'ANALYTICS' | 'DIARIES' | 'PROFILES' | 'PASSWORDS' | 'LOGS' | 'ALL_COMMENTS' | 'PUSH_NOTIFICATIONS';",
  "activeTab: 'REPORTS' | 'ANALYTICS' | 'DIARIES' | 'PROFILES' | 'PASSWORDS' | 'LOGS' | 'ALL_COMMENTS' | 'PUSH_NOTIFICATIONS' | 'GEMINI_REPORT';"
);
content = content.replace(
  "setActiveTab: (tab: 'REPORTS' | 'ANALYTICS' | 'DIARIES' | 'PROFILES' | 'PASSWORDS' | 'LOGS' | 'ALL_COMMENTS' | 'PUSH_NOTIFICATIONS') => void;",
  "setActiveTab: (tab: any) => void;"
);

// 3. Make sure cachedAccessToken is in props destructuring
if (!content.includes('cachedAccessToken,')) {
  content = content.replace(
    'tokenExpiryTime,',
    'tokenExpiryTime,\n  cachedAccessToken,'
  );
}

// 4. Update the consecutiveLowMoodStudents display to show chineseName & description
const oldConsecutiveDisplay = `{consecutiveLowMoodStudents.filter(st => selectedClass === 'GCCPS' || st.class === selectedClass).map((st, idx) => (
                  <div key={idx} className="bg-white px-3 py-2 rounded-lg border border-amber-200 text-xs font-semibold shadow-xs">
                    <span className="text-slate-800 font-bold block">
                      {st.studentNo}號同學 {selectedClass === 'GCCPS' && \`(\${st.class}班)\`}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      日期: {st.dates.join(', ')}
                    </span>
                    <span className="text-[10.5px] text-rose-600 font-bold block mt-1">
                      心情指數: {st.scores.join('分 → ')}分
                    </span>
                  </div>
                ))}`;

const newConsecutiveDisplay = `{consecutiveLowMoodStudents.filter(st => selectedClass === 'GCCPS' || st.class === selectedClass).map((st, idx) => (
                  <div key={idx} className="bg-white px-3 py-2 rounded-lg border border-amber-200 text-xs font-semibold shadow-xs">
                    <span className="text-slate-800 font-bold block">
                      {st.chineseName ? \`\${st.studentNo}號 \${st.chineseName}\` : \`\${st.studentNo}號同學\`} {selectedClass === 'GCCPS' && \`(\${st.class}班)\`}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      日期: {st.dates.join(', ')}
                    </span>
                    <span className="text-[10.5px] text-rose-600 font-bold block mt-1">
                      心情指數: {st.scores.join('分 → ')}分
                    </span>
                    {st.description && (
                      <span className="text-[10px] text-amber-700 font-medium block mt-0.5">
                        {st.description}
                      </span>
                    )}
                  </div>
                ))}`;

if (content.includes(oldConsecutiveDisplay)) {
  content = content.replace(oldConsecutiveDisplay, newConsecutiveDisplay);
}

// 5. Add Gemini Tab button to GCCPS tabs
const oldTabTarget = `<button
                onClick={() => setActiveTab('ALL_COMMENTS')}
                className={\`px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 \${
                  activeTab === 'ALL_COMMENTS' ? 'bg-[#1E293B] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
                }\`}
              >
                <FileText className="w-4 h-4 text-indigo-600" />
                💬 全校留言一覽
              </button>`;

const newGeminiTabButton = `<button
                onClick={() => setActiveTab('GEMINI_REPORT')}
                className={\`px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 \${
                  activeTab === 'GEMINI_REPORT' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' : 'text-slate-500 hover:bg-slate-50'
                }\`}
              >
                <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                🤖 Gemini 晨報與智能監控
              </button>
              ${oldTabTarget}`;

if (!content.includes("setActiveTab('GEMINI_REPORT')")) {
  content = content.replace(oldTabTarget, newGeminiTabButton);
}

// 6. Add GeminiDailyReportPanel to tab view rendering
const oldLogRender = `{activeTab === 'LOGS' && selectedClass === 'GCCPS' && (
          <AuditLogs
            loginHistory={loginHistory}
            onRefresh={handleRefreshLogs}
          />
        )}`;

const newGeminiRender = `${oldLogRender}

        {activeTab === 'GEMINI_REPORT' && selectedClass === 'GCCPS' && (
          <motion.div
            key="gemini_report"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
          >
            <GeminiDailyReportPanel
              reports={reports}
              gmailCredentials={gmailCredentials}
              cachedAccessToken={cachedAccessToken}
            />
          </motion.div>
        )}`;

if (!content.includes("key=\"gemini_report\"")) {
  content = content.replace(oldLogRender, newGeminiRender);
}

fs.writeFileSync(targetFile, content, 'utf8');
console.log('TeacherDashboard/Index.tsx updated successfully!');
