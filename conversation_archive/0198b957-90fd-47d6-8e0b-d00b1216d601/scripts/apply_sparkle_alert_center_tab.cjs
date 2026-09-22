const fs = require('fs');
const path = require('path');

// 1. Update App.tsx
const appPath = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/App.tsx');
let appContent = fs.readFileSync(appPath, 'utf8');
const isCRLF_A = appContent.includes('\r\n');
let normA = appContent.replace(/\r\n/g, '\n');

normA = normA.replace(
  "useState<'REPORTS' | 'ANALYTICS' | 'DIARIES' | 'PROFILES' | 'PASSWORDS' | 'LOGS' | 'ALL_COMMENTS' | 'PUSH_NOTIFICATIONS' | 'GEMINI_REPORT'>('REPORTS')",
  "useState<'REPORTS' | 'ANALYTICS' | 'DIARIES' | 'PROFILES' | 'PASSWORDS' | 'LOGS' | 'ALL_COMMENTS' | 'PUSH_NOTIFICATIONS' | 'GEMINI_REPORT' | 'SPARKLE_ALERTS'>('REPORTS')"
);

appContent = isCRLF_A ? normA.replace(/\n/g, '\r\n') : normA;
fs.writeFileSync(appPath, appContent, 'utf8');
console.log('Updated App.tsx activeTab type!');

// 2. Update Index.tsx
const indexPath = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/components/Dashboards/TeacherDashboard/Index.tsx');
let indexContent = fs.readFileSync(indexPath, 'utf8');
const isCRLF_I = indexContent.includes('\r\n');
let normI = indexContent.replace(/\r\n/g, '\n');

// Import SparkleAlertCenter
normI = normI.replace(
  "import { GeminiDailyReportPanel } from './GeminiDailyReportPanel';",
  "import { SparkleAlertCenter } from './SparkleAlertCenter';"
);

// Update TeacherDashboardProps activeTab
normI = normI.replace(
  "activeTab: 'REPORTS' | 'ANALYTICS' | 'DIARIES' | 'PROFILES' | 'PASSWORDS' | 'LOGS' | 'ALL_COMMENTS' | 'PUSH_NOTIFICATIONS' | 'GEMINI_REPORT';",
  "activeTab: 'REPORTS' | 'ANALYTICS' | 'DIARIES' | 'PROFILES' | 'PASSWORDS' | 'LOGS' | 'ALL_COMMENTS' | 'PUSH_NOTIFICATIONS' | 'GEMINI_REPORT' | 'SPARKLE_ALERTS';"
);

// Add quick button in top banner
const oldBannerRight = `<div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-slate-500 font-medium bg-white/80 px-3 py-1.5 rounded-xl border border-indigo-100 shadow-2xs">
              每日晨報自動派發：<strong className="text-indigo-700">08:30（上課日）</strong>
            </span>
          </div>`;

const newBannerRight = `<div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-slate-500 font-medium bg-white/80 px-3 py-1.5 rounded-xl border border-indigo-100 shadow-2xs">
              每日晨報自動派發：<strong className="text-indigo-700">08:30（上課日）</strong>
            </span>
            <button
              onClick={() => setActiveTab('SPARKLE_ALERTS')}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer transition flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              進入警報中心
            </button>
          </div>`;

normI = normI.replace(oldBannerRight, newBannerRight);

// Remove the inline huge block of GCCPS SPARKLE AUTOMATED ALERTS SETTINGS
// Locate start and end
const startMarker = "{/* === GCCPS SPARKLE AUTOMATED ALERTS SETTINGS === */}";
const endMarker = "{/* ALERT BOX if any danger warnings are detected */}";

const startIndex = normI.indexOf(startMarker);
const endIndex = normI.indexOf(endMarker);

if (startIndex !== -1 && endIndex !== -1) {
  normI = normI.substring(0, startIndex) + normI.substring(endIndex);
  console.log("Removed redundant inline Sparkle section from main view!");
} else {
  console.warn("Could not find inline Sparkle section markers!");
}

// Replace the tab button "推送通知設定"
const oldTabButton = `<button
            onClick={() => setActiveTab('PUSH_NOTIFICATIONS')}
            className={\`px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 \${
              activeTab === 'PUSH_NOTIFICATIONS' ? 'bg-[#1E293B] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
            }\`}
          >
            <Bell className="w-4 h-4 text-indigo-500 animate-pulse" />
            推送通知設定
          </button>`;

const newTabButton = `<button
            onClick={() => setActiveTab('SPARKLE_ALERTS')}
            className={\`px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 \${
              (activeTab === 'SPARKLE_ALERTS' || activeTab === 'PUSH_NOTIFICATIONS') ? 'bg-[#1E293B] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
            }\`}
          >
            <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
            Sparkle 智能自動郵件警報中心
          </button>`;

normI = normI.replace(oldTabButton, newTabButton);

// Replace the tab rendering
const oldTabRender = `{activeTab === 'PUSH_NOTIFICATIONS' && (
          <PushNotificationPanel
            currentUser={currentUser}
            selectedClass={selectedClass}
          />
        )}`;

const newTabRender = `{(activeTab === 'SPARKLE_ALERTS' || activeTab === 'PUSH_NOTIFICATIONS') && (
          <motion.div
            key="sparkle_alert_center"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
          >
            <SparkleAlertCenter
              selectedClass={selectedClass}
              reports={reports}
              alertEmails={alertEmails}
              setAlertEmails={setAlertEmails}
              handleSaveAlertSettings={handleSaveAlertSettings}
              currentUser={currentUser}
              cachedAccessToken={cachedAccessToken}
              gmailCredentials={gmailCredentials}
              handleGoogleLogin={handleGoogleLogin}
              handleSaveOAuthCredentials={handleSaveOAuthCredentials}
            />
          </motion.div>
        )}`;

normI = normI.replace(oldTabRender, newTabRender);

indexContent = isCRLF_I ? normI.replace(/\n/g, '\r\n') : normI;
fs.writeFileSync(indexPath, indexContent, 'utf8');
console.log('Updated Index.tsx with SparkleAlertCenter tab!');
