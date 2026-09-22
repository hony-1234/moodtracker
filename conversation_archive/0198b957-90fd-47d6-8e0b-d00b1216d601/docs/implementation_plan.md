# 升級 NLP 情緒偵測、連續低分警報、HTML 自動郵件系統與 Gemini Spark 每日晨報架構規劃

本專案旨在全面重構與升級天主教善導小學學生心理健康追蹤平台的四大安全與智能核心：
1. **升級 NLP 語意情緒與敏感字詞偵測引擎**（強化本地規則 + 結合 Gemini Spark 深度語境分析）。
2. **升級連續低分 (Consecutive Low Score) 與驟降偵測系統**（解決週末/假期斷層問題，支援跨校曆按填報紀錄連續性計算，並深度關聯學生花名冊）。
3. **升級自動郵件預警系統 (Automatic Email Alerts)**（從純文字升級為高規格視覺化 HTML 郵件，分級發送危機通知與持續低落警報）。
4. **整合 Gemini Spark 智能中樞與每日晨報系統 (Daily Morning Reports)**（每日早晨自動/手動聚合全校數據，生成專業心理健康簡報與輔導建議，並排程發送予校長、輔導主任、社工等重要教職員）。

---

## User Review Required

> [!IMPORTANT]
> **Gemini API 金鑰配置方式**：
> 系統將支援兩種取得 Gemini API Key 的途徑：
> 1. 本地環境變數：`VITE_GEMINI_API_KEY`（於 `.env` 中設定）。
> 2. 管理控制台即時設定：直接在教師端「Gemini Spark 智能晨報中心」中輸入並加密保存於 Firestore `system_settings/gemini_config`，方便學校管理員日後無需重新構建程式即可更換金鑰。
> 預設模型將採用快速且分析精準的 `gemini-2.5-flash`（即官方最新 Flash 系列）。

> [!IMPORTANT]
> **每日晨報發送機制 (Morning Dispatch Workflow)**：
> 由於本系統為前端 React SPA 配合 Firebase 架構，每日晨報支援兩種調度機制：
> 1. **自動晨間偵測發送 (Automated Morning Trigger)**：教職員或管理員於每日早晨（如 07:00 ~ 10:00）開啟或常駐網頁時，系統比對 Firestore 當日晨報記錄，若尚未發送則由 Gemini Spark 自動萃取數據、生成專業分析並透過學校 Gmail API 發送給指定重要人員名冊。
> 2. **管理端一鍵即時生成與發送 (Manual On-Demand)**：在 GCCPS 全校管理中心提供即時預覽、一鍵生成與立即寄發功能。

---

## Open Questions

> [!NOTE]
> 1. **晨報目標收件人 (Important Personnel)**：
>    預設預填名單將包含：校長、副校長、輔導主任、駐校社工與訓育主任信箱（如 `principal@gccps.edu.hk`, `counselor@gccps.edu.hk`，可在後台介面自由編輯增刪）。如有特定的特定校內電郵群組，可在介面中直接設定。
> 2. **連續低分閥值 (Consecutive Threshold)**：
>    目前預設為「連續 3 次提交評分 $\le 3$ 分」或「連續 2 次評分 $\le 2$ 分」觸發預警，並增加「單日內情緒驟降 $\ge 3$ 分」的突發預警。此參數將在後台提供調整開關。

---

## Proposed Changes

```mermaid
flowchart TD
    A[學生提交心情/日記紀錄] --> B[本地 Instant NLP & 敏感詞防護]
    A --> C[升級版連續低分與趨勢偵測 Engine]
    
    B -->|檢出紅色高危| D[Gemini Spark 深度心理與風險評估]
    C -->|觸發連續低分/驟降| D
    
    D --> E[發送即時專業 HTML 危機預警郵件]
    E --> F[輔導團隊與班主任 Gmail]
    
    G[每日早晨 07:30 / 教師端進入] --> H[Gemini Spark 全校每日晨報生成器]
    H --> I[聚合全校 24 班最新情緒、出勤率、高危名單、趨勢圖]
    I --> J[Gemini 生成校園心靈健康總結與輔導建議]
    J --> K[HTML 格式高規格晨報]
    K --> L[發送至重要主管人員名單: 校長/副校長/輔導主任/社工]
```

### 1. NLP 語意分析與敏感詞引擎升級

#### [MODIFY] [`sensitivityEngine.ts`](file:///C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/utils/sensitivityEngine.ts)
- 擴充廣東話校園口語、隱蔽性自傷與絕望暗示詞彙（如「想消失」、「冇人想理我」、「活得很累不如不見」、「覺得自己係累贅」、「唔想返學好想死」等）。
- 優化正負向否定句（Negation Handling）判斷規則，減少「我不是想死」、「其實只係說說而已」等假警報（False Positives）。
- 輸出結構化標籤，包含：警告等級（Red / Yellow / Green）、違規類別（自傷意圖、校園欺凌、暴戾傾向、情緒壓抑）、關鍵字高亮片段。

---

### 2. 連續低分與情緒驟降偵測系統升級

#### [NEW] [`consecutiveDetection.ts`](file:///C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/utils/consecutiveDetection.ts)
- 抽離為專屬偵測模組，徹底解決單純依賴日曆時間差 `now - 86400000` 導致週末/長假期偵測失效的問題。
- 改為以學生為單位的**實體填報序列（Sequential Submission History）**排序分析：
  - **連續低分偵測 (Consecutive Low Score Streak)**：最近 $N$ 次紀錄（例如連續 3 次）心情均 $\le 3$ 分，或連續 2 次 $\le 2$ 分。
  - **情緒急劇驟降偵測 (Emotional Drop Alert)**：相鄰兩次填報指數落差達 3 分以上（如從 5 分突然跌至 1~2 分）。
- 自動關聯 [`studentsRoster.ts`](file:///C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/data/studentsRoster.ts)，自動填補學生中文姓名、英文姓名、學號（Student ID）與班級，警報畫面不再只顯示單調的學號。

---

### 3. 自動郵件預警系統 (Automatic HTML Email Alerts)

#### [MODIFY] [`services.ts`](file:///C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/firebase/services.ts)
- 升級 `sendGmail` 函式：支援 `multipart/alternative` 或 `text/html; charset=utf-8` 的高質量 HTML 郵件格式。
- 新增 HTML 模板生成函式：
  - 🚨 **學生情緒緊急預警模板**：包含校徽、紅色/橙色警報標籤、學生完整姓名班級、學生留言內容、過去 5 天情緒趨勢階梯圖、輔導團隊即時跟進按鈕。
  - 📧 **每日晨報 HTML 模板**：包含校園整體幸福指數、24 班打卡出勤率、高危關注學生表格、Gemini Spark 深度導師評語與今日晨會/班主任關懷錦囊。

---

### 4. Gemini Spark 服務與每日晨報生成中心

#### [NEW] [`geminiSparkService.ts`](file:///C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/services/geminiSparkService.ts)
- 封裝 `@google/genai` 官方 SDK。
- 提供核心 API：
  1. `analyzeRiskWithGemini(comment, score, studentMeta)`：由 Gemini 進行深度心理語意評估，產出客觀風險等級、心理狀態特徵（焦慮/孤立/學業壓力/家庭困擾）及輔導建議。
  2. `generateDailyMorningReport(reports, roster, date)`：
     - 自動統計全校 24 班當前情緒平均值、低分比例、未完成打卡班級。
     - 匯整當日或前一日重點關注名單（含 NLP 紅色警報學生、連續低分學生、大幅波動學生）。
     - 調用 Gemini Spark 撰寫具有教育心理學專業水準的「每日晨間校園心靈健康簡報」。
  3. `dispatchMorningReportEmail(...)`：自動將生成的晨報轉為 HTML 郵件，調用學校授權之 Gmail API 發送至重要教職員郵箱。

#### [NEW] [`GeminiDailyReportPanel.tsx`](file:///C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/components/Dashboards/TeacherDashboard/GeminiDailyReportPanel.tsx)
- 教師端專屬控制介面：
  - **即時生成與預覽**：一鍵「⚡ 立即由 Gemini Spark 生成今日晨報」，即時呈現全校健康雷達、高危名單分析與 AI 建議。
  - **重要教職員收件名單管理**：提供標籤式輸入介面，可管理校長、副校長、主任、社工等收件信箱。
  - **定時自動寄發設定**：可開啟「每日晨間自動發送」開關，並自訂目標寄發時間（如 07:45 或 08:00）。
  - **歷史晨報紀錄庫**：可查看與重新寄發過往日期的晨報存檔。
  - **Gemini API 金鑰設定**：方便隨時更新金鑰。

#### [MODIFY] [`TeacherDashboard/Index.tsx`](file:///C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/components/Dashboards/TeacherDashboard/Index.tsx)
- 在導航列中新增「🤖 Gemini 晨報與智能監控」標籤。
- 升級警示橫幅，改為使用新版 `consecutiveDetection` 產生的名單，展示學生姓名與明確的低落天數。

#### [MODIFY] [`App.tsx`](file:///C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/App.tsx)
- 替換舊版連續低分計算邏輯。
- 在學生端提交與初小代登分提交時，整合新版結構化警報資料。
- 在背景監聽與分發 `pending_alerts` 時，使用美化後的 HTML 格式郵件。
- 加入晨間自動偵測定時器，在檢測到新的一天早晨時自動執行晨報生成與分發。

---

## Verification Plan

### Automated Tests / Builds
- 執行 `npm.cmd run build` 確保 TypeScript 編譯與打包無任何型別錯誤。
- 執行 Node 驗證腳本測試 `consecutiveDetection.ts` 在跨週末、跨假期的序列排序與偵測正確性。
- 執行 Node 驗證腳本測試 `sensitivityEngine.ts` 新增的廣東話與情緒敏感詞規則命中率。

### Manual Verification
- **NLP 敏感詞與情緒分析測試**：
  - 輸入測試學生留言（如「壓力好大想消失」、「覺得大家都討厭我」），確認能被精準識別為對應等級。
- **連續低分偵測測試**：
  - 模擬測試學生連續 3 次填報 1~2 分，確認儀表板即時彈出帶有完整姓名的預警標籤。
- **HTML 警報郵件格式檢查**：
  - 檢查產生的 HTML 郵件內容結構，確認排版清晰美觀、校徽與顏色高亮正常。
- **Gemini Spark 每日晨報產生與寄發**：
  - 在教師管理中心的「Gemini 晨報與智能監控」面板點擊「即刻生成」，檢查產生的心理簡報內容是否兼具深度與溫暖、各班數據統計是否精準。
  - 測試寄發晨報至設定之教職員信箱。
