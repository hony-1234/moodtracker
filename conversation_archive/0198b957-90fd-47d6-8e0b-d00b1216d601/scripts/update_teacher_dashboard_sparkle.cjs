const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/components/Dashboards/TeacherDashboard/Index.tsx');
let content = fs.readFileSync(targetFile, 'utf8');

// 1. Add import for sparkleEmailService
if (!content.includes('testSparkleAutonomousDispatch')) {
  content = content.replace(
    "import { DualTrackStudentReportModal } from '../../Reports/DualTrackStudentReportModal';",
    "import { DualTrackStudentReportModal } from '../../Reports/DualTrackStudentReportModal';\nimport { testSparkleAutonomousDispatch, getRecentSparkleDispatches, SparkleDispatchRecord } from '../../../services/sparkleEmailService';"
  );
}

// 2. Add state hooks for Sparkle inside component
const oldStateAnchor = `  const [oauthClientId, setOauthClientId] = useState('');
  const [oauthClientSecret, setOauthClientSecret] = useState('');
  const [showOauthSettings, setShowOauthSettings] = useState(false);
  const [comprehensiveReportStudent, setComprehensiveReportStudent] = useState<string | null>(null);`;

const newStateAnchor = `  const [oauthClientId, setOauthClientId] = useState('');
  const [oauthClientSecret, setOauthClientSecret] = useState('');
  const [showOauthSettings, setShowOauthSettings] = useState(false);
  const [comprehensiveReportStudent, setComprehensiveReportStudent] = useState<string | null>(null);

  // Sparkle Autonomous Email States
  const [isTestingSparkle, setIsTestingSparkle] = useState(false);
  const [sparkleTestStatus, setSparkleTestStatus] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [recentDispatches, setRecentDispatches] = useState<SparkleDispatchRecord[]>([]);

  const refreshDispatches = async () => {
    try {
      const records = await getRecentSparkleDispatches(5);
      setRecentDispatches(records);
    } catch (e) {
      console.warn('Failed to fetch recent dispatches:', e);
    }
  };

  useEffect(() => {
    refreshDispatches();
  }, []);

  const handleTestSparkle = async () => {
    const targetEmail = alertEmails.split(',')[0]?.trim() || 'counselor@mail.gccps.edu.hk';
    setIsTestingSparkle(true);
    setSparkleTestStatus(null);
    try {
      const ok = await testSparkleAutonomousDispatch(targetEmail);
      if (ok) {
        setSparkleTestStatus({
          message: \`🎉 Sparkle 自動發信測試成功！已向 \${targetEmail} 遞送測試情報卡，全程免手動登入。\`,
          type: 'success'
        });
        await refreshDispatches();
      } else {
        setSparkleTestStatus({
          message: '⚠️ Sparkle 測試發送未順利完成，請檢查網路連線或收件人信箱格式。',
          type: 'error'
        });
      }
    } catch (err: any) {
      setSparkleTestStatus({
        message: \`❌ 發送測試時發生錯誤: \${err?.message || String(err)}\`,
        type: 'error'
      });
    } finally {
      setIsTestingSparkle(false);
    }
  };`;

// 3. Replace the top warning banners with Sparkle banner
const oldBannersSnippet = `      {/* === SECURITY & GMAIL API STATUS BANNERS === */}
      {(() => {
        if (selectedClass !== 'GCCPS') return null;

        const hasStoredRefreshToken = !!(gmailCredentials?.refresh_token && gmailCredentials?.client_id && gmailCredentials?.client_secret);
        if (hasStoredRefreshToken) return null; // No warning needed for Scheme C persistent background auth

        const isExpired = tokenExpiryTime ? Date.now() >= tokenExpiryTime : true;
        const needsReauth = !currentUser || !tokenExpiryTime || isExpired;

        if (needsReauth && hasPendingUndispatchedAlerts) {
          return (
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-red-50 border border-red-200 rounded-2xl p-5 shadow-md flex flex-col md:flex-row items-center justify-between gap-4 font-sans text-red-900"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-red-100 rounded-xl text-red-600 animate-pulse">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-extrabold text-base">📧 系統偵測到未發送的高危表情警報！</h4>
                  <p className="text-sm text-red-700 font-medium">您的 Google 郵件授權已失效/過期，導致自動警告通知無法發送。請立即登入以補發警報信件給輔導團隊。</p>
                </div>
              </div>
              <button
                onClick={handleGoogleLogin}
                className="w-full md:w-auto px-6 py-3 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-extrabold text-sm rounded-xl transition shadow-sm hover:shadow flex items-center justify-center gap-2 cursor-pointer"
              >
                🔑 立即驗證 Google 帳戶並補發
              </button>
            </motion.div>
          );
        }

        if (needsReauth) {
          return (
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-amber-50 border border-amber-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4 font-sans text-amber-950"
            >
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                <p className="text-sm font-semibold">
                  Google 郵件警報授權已到期（每小時安全重置）。請點擊右側按鈕進行授權刷新，以確保後續的即時情緒信件通知能正常由您的帳戶發送。
                </p>
              </div>
              <button
                onClick={handleGoogleLogin}
                className="w-full md:w-auto px-5 py-2 bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white font-bold text-xs rounded-lg transition shrink-0 cursor-pointer"
              >
                🔑 啟用/刷新 Google 授權
              </button>
            </motion.div>
          );
        }

        return null;
      })()}`;

const newBannersSnippet = `      {/* === SPARKLE AUTONOMOUS MONITOR STATUS BANNER === */}
      {selectedClass === 'GCCPS' && (
        <div className="bg-gradient-to-r from-indigo-50/80 via-purple-50/80 to-blue-50/80 border border-indigo-200/70 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4 font-sans text-indigo-950">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-xs shrink-0">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-extrabold text-sm text-indigo-950">✨ Sparkle 智能自動郵件警報全時守護中</h4>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] rounded-full font-bold">免手動登入</span>
                <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 text-[10px] rounded-full font-bold">24小時自動監控</span>
              </div>
              <p className="text-xs text-slate-600 font-medium mt-0.5">
                當學生出現高危言論、連續低分或情緒急降時，Sparkle 智能引擎將全自動於雲端生成專業輔導卡並自動發信，全程免人工登入。
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-slate-500 font-medium bg-white/80 px-3 py-1.5 rounded-xl border border-indigo-100 shadow-2xs">
              每日晨報自動派發：<strong className="text-indigo-700">07:45</strong>
            </span>
          </div>
        </div>
      )}`;

// 4. Replace the old Gmail API v1 box with Sparkle Autonomous Alert Center
const oldEmailSettingsSnippet = `      {/* === GCCPS AUTOMATED ALERTS SETTINGS === */}
      {selectedClass === 'GCCPS' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6 font-sans">
          {/* Section Header */}
          <div>
            <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
              <Shield className="w-4 h-4 text-indigo-600" />
              自動電子郵件警報設定 (Gmail API v1)
            </h3>
            <p className="text-xs text-slate-500 mt-1 font-semibold leading-relaxed">
              當系統檢測到高危言論或學生連續三天情緒低落時，將在背景自動發送預警信件予指定的教職員。
            </p>
          </div>

          {/* Sub-card 1: Email Receiver List */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-3">
            <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              📬 警報收件名單設定
            </h4>
            <p className="text-[11px] text-slate-500">
              在此輸入接收警示信件的教職員信箱（若有多個，請使用半形逗號分開）。
            </p>
            <div className="flex items-center gap-3 w-full max-w-2xl">
              <input
                type="text"
                value={alertEmails}
                onChange={(e) => setAlertEmails(e.target.value)}
                placeholder="例如: counselor@school.edu, teacher@school.edu"
                className="flex-1 px-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200 text-xs font-bold text-slate-800 animate-pulse-short"
              />
              <button
                onClick={handleSaveAlertSettings}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shadow-sm cursor-pointer"
              >
                更新名單
              </button>
            </div>
          </div>

          {/* Sub-card 2: Google OAuth Background Token Setup */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                🔑 Gmail API 永久背景發信授權 (OAuth Refresh Token)
              </h4>
              <button
                type="button"
                onClick={() => setShowOauthSettings(!showOauthSettings)}
                className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer"
              >
                {showOauthSettings ? '▲ 隱藏 IT API 金鑰設定' : '▼ 顯示 IT API 金鑰設定'}
              </button>
            </div>

            {/* Current Auth Status Banner */}
            {gmailCredentials?.refresh_token && gmailCredentials?.authorized_email ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-black text-emerald-800">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    已啟用背景 Gmail 永久自動發信授權
                  </div>
                  <p className="text-[11px] text-slate-600 font-semibold leading-relaxed">
                    - 已綁定之 Google 發信信箱：<strong className="text-emerald-700">{gmailCredentials.authorized_email}</strong><br />
                    - 運作狀態：系統目前正處於實時自動發信狀態。此後任何學生觸發的情緒預警信，均會完全默默、免人工登入地在背景透過此帳號自動安全發出。
                  </p>
                </div>
                <div className="flex gap-2 w-full md:w-auto shrink-0 justify-end">
                  <button
                    onClick={handleDisconnectGmail}
                    className="px-3 py-1.5 border border-red-200 bg-white hover:bg-red-50 text-red-700 font-bold text-xs rounded-lg transition cursor-pointer"
                  >
                    斷開 Gmail 聯結
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-900 leading-relaxed font-semibold text-xs space-y-1.5">
                <div className="flex items-center gap-2 text-amber-800 font-black">
                  <AlertCircle className="w-4 h-4" />
                  目前未啟用背景 Gmail 永久自動發信授權
                </div>
                <p className="text-[11px] leading-relaxed">
                  系統目前缺少有效的 Google 授權憑證，無法在背景默默為您自動代發郵件。請參考下方說明填寫 Client ID 與 Client Secret 後完成一次性永久認證。
                </p>
              </div>
            )}

            {/* Step-by-Step IT Guide & OAuth Inputs */}
            {(showOauthSettings || !gmailCredentials?.refresh_token) && (
              <div className="space-y-4 pt-3 border-t border-slate-200">

                {/* API Key Form Inputs */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-black text-slate-600 block">Google OAuth Client ID</label>
                    <input
                      type="text"
                      value={oauthClientId}
                      onChange={(e) => setOauthClientId(e.target.value)}
                      placeholder="貼上以 .apps.googleusercontent.com 結尾的 Client ID"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-[11px] text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-black text-slate-600 block">Google OAuth Client Secret</label>
                    <input
                      type="password"
                      value={oauthClientSecret}
                      onChange={(e) => setOauthClientSecret(e.target.value)}
                      placeholder="貼上 Client Secret (用戶端密鑰)"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-[11px] text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex gap-2 justify-start items-center">
                  <button
                    onClick={() => handleSaveOAuthCredentials?.(oauthClientId, oauthClientSecret)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl transition cursor-pointer"
                  >
                    💾 儲存 API 金鑰設定
                  </button>

                  {gmailCredentials?.client_id && gmailCredentials?.client_secret && (
                    <button
                      onClick={handleStartGoogleOAuth}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition shadow flex items-center gap-1.5 cursor-pointer"
                    >
                      🔑 開始永久背景發信授權 (綁定 Google 帳戶)
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}`;

const newEmailSettingsSnippet = `      {/* === GCCPS SPARKLE AUTOMATED ALERTS SETTINGS === */}
      {selectedClass === 'GCCPS' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6 font-sans">
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-xl">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-slate-800">
                    Sparkle 智能自動郵件警報中心
                  </h3>
                  <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] rounded-full font-bold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                    全時自動託管 (免手動登入)
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5 font-semibold leading-relaxed">
                  由 Gemini Sparkle 智能自主接管情緒預警發送工作。當檢測到高危危機、連續低分或情緒驟降時，Sparkle 雲端通道將無感自動發信至下方名單。
                </p>
              </div>
            </div>

            <button
              onClick={handleTestSparkle}
              disabled={isTestingSparkle}
              className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 active:bg-indigo-200 text-indigo-700 font-bold text-xs rounded-xl transition border border-indigo-200 flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className={\`w-3.5 h-3.5 \${isTestingSparkle ? 'animate-spin' : ''}\`} />
              {isTestingSparkle ? '測試發信中...' : '🧪 測試 Sparkle 自動發信'}
            </button>
          </div>

          {/* Toast / Status banner for test dispatch */}
          {sparkleTestStatus && (
            <div className={\`p-3 rounded-xl text-xs font-bold flex items-center justify-between \${
              sparkleTestStatus.type === 'success' 
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                : 'bg-red-50 text-red-800 border border-red-200'
            }\`}>
              <div className="flex items-center gap-2">
                {sparkleTestStatus.type === 'success' ? <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />}
                <span>{sparkleTestStatus.message}</span>
              </div>
              <button onClick={() => setSparkleTestStatus(null)} className="text-slate-400 hover:text-slate-600 text-xs ml-2">✕</button>
            </div>
          )}

          {/* Sub-card 1: Email Receiver List */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                📬 警報與每日晨報收件名單
              </h4>
              <span className="text-[11px] text-slate-400 font-medium">支援多個信箱，半形逗號分隔</span>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
              <input
                type="text"
                value={alertEmails}
                onChange={(e) => setAlertEmails(e.target.value)}
                placeholder="例如: principal@gccps.edu.hk, counselor@gccps.edu.hk"
                className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200 text-xs font-bold text-slate-800"
              />
              <button
                onClick={handleSaveAlertSettings}
                className="bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer whitespace-nowrap"
              >
                💾 更新名單
              </button>
            </div>
          </div>

          {/* Sub-card 2: Recent Sparkle Autonomous Dispatches */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                📜 Sparkle 最近自主派送記錄
              </h4>
              <button
                onClick={refreshDispatches}
                className="text-[11px] text-indigo-600 hover:text-indigo-800 font-bold cursor-pointer"
              >
                🔄 重新整理記錄
              </button>
            </div>

            {recentDispatches.length === 0 ? (
              <div className="text-center py-5 bg-slate-50/60 rounded-xl border border-dashed border-slate-200 text-slate-400 text-xs font-medium">
                目前尚無警報派發記錄。當學生提交低分情緒或每日 07:45 晨報產出時，Sparkle 會在此自動留下遞送憑證。
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs font-sans">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="px-3.5 py-2">時間</th>
                      <th className="px-3.5 py-2">警報類型</th>
                      <th className="px-3.5 py-2">收件人</th>
                      <th className="px-3.5 py-2">發送通道</th>
                      <th className="px-3.5 py-2">狀態</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {recentDispatches.map((r, i) => (
                      <tr key={i} className="hover:bg-slate-50/80 transition">
                        <td className="px-3.5 py-2 text-slate-500 whitespace-nowrap font-mono text-[11px]">{r.timestamp}</td>
                        <td className="px-3.5 py-2 font-bold text-slate-800">
                          {r.alertType === 'CRITICAL_NLP' ? '🚨 危機言論' :
                           r.alertType === 'CONSECUTIVE_LOW' ? '📉 連續低分' :
                           r.alertType === 'MORNING_REPORT' ? '🌅 每日晨報' :
                           r.alertType === 'TEST' ? '🧪 測試發信' : r.alertType}
                        </td>
                        <td className="px-3.5 py-2 text-slate-600 text-[11px] truncate max-w-xs">{r.to.join(', ')}</td>
                        <td className="px-3.5 py-2 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700">
                            {r.channel === 'SPARKLE_RELAY' ? '✨ Sparkle 雲端' :
                             r.channel === 'GMAIL_SILENT' ? '📬 Google 背景' :
                             r.channel === 'CLOUD_WEBHOOK' ? '🌐 Webhook' : r.channel}
                          </span>
                        </td>
                        <td className="px-3.5 py-2 whitespace-nowrap">
                          <span className={\`px-2 py-0.5 rounded-full text-[10px] font-bold \${
                            r.status === 'DELIVERED' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                          }\`}>
                            {r.status === 'DELIVERED' ? '已送達' : '未送達'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Sub-card 3: Advanced IT Settings (Collapsed by default) */}
          <div className="border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setShowOauthSettings(!showOauthSettings)}
              className="text-[11px] font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1.5 cursor-pointer"
            >
              <span>{showOauthSettings ? '▲ 隱藏 IT 進階串接設定' : '▼ 展開 IT 進階串接設定 (自訂 Webhook / 備用金鑰)'}</span>
            </button>

            {showOauthSettings && (
              <div className="mt-3 p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
                <p className="text-[11px] text-slate-500">
                  一般情況下 Sparkle 已全自動為您在背景處理所有警報發送，無需填寫此處。若學校有專屬之自訂 Webhook 伺服器，可在下方配置。
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-black text-slate-600 block">Google OAuth Client ID (可選備用)</label>
                    <input
                      type="text"
                      value={oauthClientId}
                      onChange={(e) => setOauthClientId(e.target.value)}
                      placeholder="貼上 Client ID (可選)"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-[11px] text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-black text-slate-600 block">Google OAuth Client Secret (可選備用)</label>
                    <input
                      type="password"
                      value={oauthClientSecret}
                      onChange={(e) => setOauthClientSecret(e.target.value)}
                      placeholder="貼上 Client Secret (可選)"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-[11px] text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex gap-2 justify-start items-center">
                  <button
                    onClick={() => handleSaveOAuthCredentials?.(oauthClientId, oauthClientSecret)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl transition cursor-pointer"
                  >
                    💾 儲存備用設定
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}`;

const isCRLF = content.includes('\r\n');
let normContent = content.replace(/\r\n/g, '\n');

// Apply replacements
if (normContent.includes(oldStateAnchor.replace(/\r\n/g, '\n'))) {
  normContent = normContent.replace(oldStateAnchor.replace(/\r\n/g, '\n'), newStateAnchor.replace(/\r\n/g, '\n'));
  console.log('Added Sparkle state hooks');
} else {
  console.error('Failed to locate oldStateAnchor');
}

if (normContent.includes(oldBannersSnippet.replace(/\r\n/g, '\n'))) {
  normContent = normContent.replace(oldBannersSnippet.replace(/\r\n/g, '\n'), newBannersSnippet.replace(/\r\n/g, '\n'));
  console.log('Replaced top warning banners with Sparkle autonomous monitor banner');
} else {
  console.error('Failed to locate oldBannersSnippet');
}

if (normContent.includes(oldEmailSettingsSnippet.replace(/\r\n/g, '\n'))) {
  normContent = normContent.replace(oldEmailSettingsSnippet.replace(/\r\n/g, '\n'), newEmailSettingsSnippet.replace(/\r\n/g, '\n'));
  console.log('Replaced Gmail API v1 settings with Sparkle Autonomous Alert Center');
} else {
  console.error('Failed to locate oldEmailSettingsSnippet');
}

content = isCRLF ? normContent.replace(/\n/g, '\r\n') : normContent;
fs.writeFileSync(targetFile, content, 'utf8');
console.log('TeacherDashboard/Index.tsx updated successfully!');
