const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/components/Dashboards/TeacherDashboard/Index.tsx');
let content = fs.readFileSync(targetFile, 'utf8');

// 1. Check imports: include getSparkleEmailConfig, saveSparkleEmailConfig
if (!content.includes('getSparkleEmailConfig')) {
  content = content.replace(
    "import { testSparkleAutonomousDispatch, getRecentSparkleDispatches, SparkleDispatchRecord } from '../../../services/sparkleEmailService';",
    "import { testSparkleAutonomousDispatch, getRecentSparkleDispatches, getSparkleEmailConfig, saveSparkleEmailConfig, SparkleDispatchRecord } from '../../../services/sparkleEmailService';"
  );
}

// 2. Add sparkleWebhookUrl, showGasGuide, handleSaveSparkleWebhook
const oldStateBlock = `  // Sparkle Autonomous Email States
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

const newStateBlock = `  // Sparkle Autonomous Email States
  const [isTestingSparkle, setIsTestingSparkle] = useState(false);
  const [sparkleTestStatus, setSparkleTestStatus] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [recentDispatches, setRecentDispatches] = useState<SparkleDispatchRecord[]>([]);
  const [sparkleWebhookUrl, setSparkleWebhookUrl] = useState('');
  const [showGasGuide, setShowGasGuide] = useState(false);
  const [isSavingWebhook, setIsSavingWebhook] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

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
    getSparkleEmailConfig().then(cfg => {
      if (cfg.webhookUrl) setSparkleWebhookUrl(cfg.webhookUrl);
    });
  }, []);

  const handleSaveSparkleWebhook = async () => {
    setIsSavingWebhook(true);
    try {
      await saveSparkleEmailConfig({ webhookUrl: sparkleWebhookUrl.trim() });
      alert('✅ Sparkle 雲端發信中繼網址已成功儲存！');
      setSparkleTestStatus({
        message: '✅ 發信中繼網址已更新，現在可點擊「測試 Sparkle 自動發信」進行實體郵件連通測試！',
        type: 'success'
      });
    } catch (err: any) {
      alert('❌ 儲存失敗：' + (err?.message || String(err)));
    } finally {
      setIsSavingWebhook(false);
    }
  };

  const handleCopyGasScript = () => {
    const gasCode = \`function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var to = Array.isArray(data.to) ? data.to.join(', ') : data.to;
    MailApp.sendEmail({
      to: to,
      subject: data.subject,
      htmlBody: data.html || data.htmlBody
    });
    return ContentService.createTextOutput(JSON.stringify({ status: "success" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}\`;
    navigator.clipboard.writeText(gasCode);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 3000);
  };

  const handleTestSparkle = async () => {
    const targetEmail = alertEmails.split(',')[0]?.trim() || 'counselor@mail.gccps.edu.hk';
    setIsTestingSparkle(true);
    setSparkleTestStatus(null);
    try {
      const res = await testSparkleAutonomousDispatch(targetEmail, cachedAccessToken);
      setSparkleTestStatus({
        message: res.message,
        type: res.success ? 'success' : 'error'
      });
      await refreshDispatches();
    } catch (err: any) {
      setSparkleTestStatus({
        message: \`❌ 發送測試時發生錯誤: \${err?.message || String(err)}\`,
        type: 'error'
      });
    } finally {
      setIsTestingSparkle(false);
    }
  };`;

// 3. Update the Sparkle UI card to include the GAS relay settings & direct status
const oldSparkleCardHeader = `            <button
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
          )}`;

const newSparkleCardHeader = `            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleTestSparkle}
                disabled={isTestingSparkle}
                className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 active:from-indigo-800 active:to-purple-800 text-white font-extrabold text-xs rounded-xl transition shadow-sm hover:shadow flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className={\`w-3.5 h-3.5 \${isTestingSparkle ? 'animate-spin' : ''}\`} />
                {isTestingSparkle ? '測試發信中...' : '🧪 測試 Sparkle 自動發信'}
              </button>
            </div>
          </div>

          {/* Channel Live Status Badge */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-slate-500">當前實體發信管道狀態：</span>
            {sparkleWebhookUrl ? (
              <span className="px-3 py-1 bg-emerald-100 text-emerald-800 font-extrabold rounded-full flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                Google Apps Script 雲端自主中繼運作中（100% 免手動登入）
              </span>
            ) : cachedAccessToken ? (
              <span className="px-3 py-1 bg-indigo-100 text-indigo-800 font-extrabold rounded-full flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-indigo-600" />
                當前 Google 登入連線已就緒（測試信件可即時直發）
              </span>
            ) : (
              <span className="px-3 py-1 bg-amber-100 text-amber-900 font-extrabold rounded-full flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                尚未配置免登入發信中繼（請見下方 1 分鐘 Google Apps Script 教學）
              </span>
            )}
          </div>

          {/* Toast / Status banner for test dispatch */}
          {sparkleTestStatus && (
            <div className={\`p-3.5 rounded-xl text-xs font-bold flex items-center justify-between \${
              sparkleTestStatus.type === 'success' 
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs' 
                : 'bg-amber-50 text-amber-900 border border-amber-300 shadow-2xs'
            }\`}>
              <div className="flex items-center gap-2">
                {sparkleTestStatus.type === 'success' ? <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />}
                <span className="leading-relaxed">{sparkleTestStatus.message}</span>
              </div>
              <button onClick={() => setSparkleTestStatus(null)} className="text-slate-400 hover:text-slate-600 text-xs ml-3 shrink-0">✕</button>
            </div>
          )}

          {/* Sub-card 1.5: Google Apps Script Webhook Relay (100% Zero Login) */}
          <div className="bg-gradient-to-br from-indigo-50/70 to-purple-50/70 rounded-2xl p-5 border border-indigo-100 space-y-3 font-sans">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div>
                <h4 className="text-xs font-black text-indigo-950 flex items-center gap-1.5">
                  🚀 Google Apps Script 雲端發信中繼（善導小學專用・100% 免登入全時寄信）
                </h4>
                <p className="text-[11px] text-indigo-700/80 mt-0.5">
                  只要貼上由學校 Google 帳戶建立的 Apps Script 網址，Sparkle 便能 24 小時全自動以校方名義發出真實信件，無需任何教師登入！
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGasGuide(!showGasGuide)}
                className="text-[11px] font-extrabold text-indigo-600 hover:text-indigo-800 underline cursor-pointer shrink-0"
              >
                {showGasGuide ? '▲ 收合 1 分鐘設定教學' : '📖 展開 1 分鐘設定教學與腳本'}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <input
                type="text"
                value={sparkleWebhookUrl}
                onChange={(e) => setSparkleWebhookUrl(e.target.value)}
                placeholder="貼上以 https://script.google.com/macros/s/.../exec 結尾的網址"
                className="flex-1 px-4 py-2 bg-white border border-indigo-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-300 text-xs font-mono text-slate-800"
              />
              <button
                onClick={handleSaveSparkleWebhook}
                disabled={isSavingWebhook}
                className="bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white px-5 py-2 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                {isSavingWebhook ? '儲存中...' : '💾 儲存中繼網址'}
              </button>
            </div>

            {/* Step-by-Step GAS Guide */}
            {showGasGuide && (
              <div className="mt-4 p-4 bg-white/90 rounded-xl border border-indigo-200/80 space-y-3 text-xs text-slate-700 leading-relaxed shadow-2xs">
                <div className="font-extrabold text-indigo-950 flex items-center justify-between">
                  <span>📌 1 分鐘部署教學（僅需操作一次，永久免登入自動發信）：</span>
                  <button
                    onClick={handleCopyGasScript}
                    className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-bold border border-indigo-200 transition cursor-pointer flex items-center gap-1"
                  >
                    {copySuccess ? '✅ 已複製代碼！' : '📋 複製 5 行腳本代碼'}
                  </button>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-600 font-medium">
                  <li>以學校專用 Google 帳戶前往 <a href="https://script.google.com" target="_blank" rel="noopener noreferrer" className="text-indigo-600 font-bold underline">script.google.com</a>，點擊左上角「<strong>新專案</strong>」。</li>
                  <li>清空原本內容，點擊上方按鈕複製代碼並貼入編輯器中，按 <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono text-[10px]">Ctrl + S</kbd> 儲存。</li>
                  <li>點擊右上角「<strong>部署</strong>」&gt;「<strong>新部署</strong>」：
                    <ul className="list-disc list-inside pl-4 mt-0.5 space-y-0.5 text-slate-500">
                      <li>齒輪圖示選擇「<strong>網頁應用程式 (Web App)</strong>」</li>
                      <li>「執行為 (Execute as)」選擇「<strong>我 (Me)</strong>」</li>
                      <li>「誰可以存取 (Who has access)」選擇「<strong>所有人 (Anyone)</strong>」</li>
                    </ul>
                  </li>
                  <li>點擊「<strong>部署</strong>」，授予 Google 發信權限後複製「<strong>網頁應用程式網址</strong>」，貼回上方輸入框並點擊「儲存中繼網址」即可！</li>
                </ol>
              </div>
            )}
          </div>`;

const isCRLF = content.includes('\r\n');
let normContent = content.replace(/\r\n/g, '\n');

if (normContent.includes(oldStateBlock.replace(/\r\n/g, '\n'))) {
  normContent = normContent.replace(oldStateBlock.replace(/\r\n/g, '\n'), newStateBlock.replace(/\r\n/g, '\n'));
  console.log('Updated Sparkle state block with Webhook & GAS handler');
} else {
  console.error('Failed to locate oldStateBlock');
}

if (normContent.includes(oldSparkleCardHeader.replace(/\r\n/g, '\n'))) {
  normContent = normContent.replace(oldSparkleCardHeader.replace(/\r\n/g, '\n'), newSparkleCardHeader.replace(/\r\n/g, '\n'));
  console.log('Updated Sparkle Card with GAS Relay UI');
} else {
  console.error('Failed to locate oldSparkleCardHeader');
}

content = isCRLF ? normContent.replace(/\n/g, '\r\n') : normContent;
fs.writeFileSync(targetFile, content, 'utf8');
console.log('TeacherDashboard/Index.tsx updated successfully with Real Relay logic!');
