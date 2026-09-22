const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/components/Dashboards/TeacherDashboard/Index.tsx');
let content = fs.readFileSync(targetFile, 'utf8');

const isCRLF = content.includes('\r\n');
let norm = content.replace(/\r\n/g, '\n');

const needle = `              <button
                onClick={handleSaveSparkleWebhook}
                disabled={isSavingWebhook}
                className="bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white px-5 py-2 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                {isSavingWebhook ? '儲存中...' : '💾 儲存中繼網址'}
              </button>
            </div>`;

const addition = `              <button
                onClick={handleSaveSparkleWebhook}
                disabled={isSavingWebhook}
                className="bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white px-5 py-2 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                {isSavingWebhook ? '儲存中...' : '💾 儲存中繼網址'}
              </button>
            </div>

            {sparkleWebhookUrl.includes('/a/macros/') && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 leading-relaxed font-semibold">
                ⚠️ <strong>偵測到組織限定網址（包含 /a/macros/）</strong>：
                這代表此腳本目前的存取權限設為了「善導小學網域內」，外部自動請求會被 Google 攔截（返回 401 抱歉現時無法開啟該檔案）。<br/>
                👉 <strong>快速修正</strong>：請在 Google Apps Script 點擊「部署」➔「管理部署作業」➔ 點擊鉛筆圖示，將「誰可以存取 (Who has access)」改為「<strong>所有人 (Anyone)</strong>」，儲存後複製產生不帶 <code>/a/macros/</code> 的新網址貼回即可！
              </div>
            )}`;

if (norm.includes(needle)) {
  norm = norm.replace(needle, addition);
  content = isCRLF ? norm.replace(/\n/g, '\r\n') : norm;
  fs.writeFileSync(targetFile, content, 'utf8');
  console.log('Successfully added smart permission helper to TeacherDashboard/Index.tsx');
} else {
  console.error('Failed to find needle in norm');
}
