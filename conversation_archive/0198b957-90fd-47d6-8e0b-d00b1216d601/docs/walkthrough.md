# 每日晨報格式更新報告 (Morning Intelligence Report Format Refinement)

根據校方要求，我們已針對「校園心靈健康每日晨報」的 HTML 電子郵件模板與教師後台儀表板（GeminiDailyReportPanel）進行了精準的格式修訂與部署。

---

## 🛠️ 本次變更重點

### 1. 移除「AI / 社工急迫處置指引」及「建議輔導介入策略」
- **HTML 電子郵件報告**：
  - 於「今日當日嚴重 / 高危個案名冊」表格中，移除 `AI / 社工急迫處置指引` 欄位（表頭與單元格）。
  - 於「連續 3 個上課日自評 < 3 分學生追蹤」表格中，移除 `建議輔導介入策略` 欄位（表頭與單元格）。
- **教師後台控制台（GeminiDailyReportPanel.tsx）**：
  - 移除嚴重個案表格的「即時輔導處置行動」欄。
  - 移除連續低分表格的「輔導跟進建議」欄。
  - 表格寬度與版面自適應重新調整，學生留言原文與危機原因呈現更清晰整齊。

### 2. 「今日當日嚴重 / 高危個案名冊」僅篩選具危險言論者
- **過濾機制革新**：
  - 嚴格限定**只有填寫危險言論、重大身心創傷、意外受傷或喪親哀傷字眼之留言**才會被列入此名冊。
  - **單純自評 1 分或 2 分（無危險留言，或僅為日常小抱怨如忘記帶功課、想打機等）之同學，不再列入當日嚴重個案**。
- **今日（2026/9/15）資料庫實例驗證**：
  - 全校低分（< 3 分）共有 6 位同學。
  - 經由危險言論過濾後，精準列出具實際危機留言的 **2 位** 同學：
    - `6C 25 黃鈞惠`（心情 3 分，留言反映「💭 心裡有事想告訴老師爺爺死了」— 重大喪親）
    - `1A 08 林鈺瑶`（心情 1 分，留言反映「傷口流血」— 意外受傷流血）
  - 其餘單純低分者（如 `4A 7 黃坤恆` 留言忘記做功課、`3D 17 彭健潤` 留言想打機、無留言之低分者）皆已排除於嚴重名冊外。

### 3. 移除「今日早會廣播 / 班主任晨光關懷小錦囊」
- 已從 HTML 郵件模板底部的第 6 區塊完全移除。
- 已從前端教師後台的晨光關懷卡片（Amber 提示框）完全移除。
- 已調整 AI 生成 Prompt 與後端介面定義，不再向 Gemini Spark 索取此欄位。

---

## 🚀 部署與上線狀態
- **前端建置**：`npm run build` 成功完成（無 TypeScript 或打包錯誤）。
- **正式發布**：已全數部署至 Firebase Hosting 線上環境：
  - 網址：[https://moodtracker-app-d6b42.web.app](https://moodtracker-app-d6b42.web.app)

---

## 4. 移除「單日情緒突發驟降 (≥3分)」預警，僅保留「連續 3 個上課日低分」
- **變更要求**：
  - 「情緒突發驟降預警：only show students with three consecutive low scores, do not show 『單日情緒突發驟降 (≥3分)』」
- **實施細節**：
  1. **預警橫幅調整（`TeacherDashboard/Index.tsx`）**：
     - 移除「單日情緒突發驟降 (≥3分)」的預警分類與標題。
     - 預警列表過濾條件調整為**僅篩選 `type === 'consecutive_low'`**（連續 3 個上課日自評低於或等於 3 分）。
     - 預警說明文字同步更新為：「系統自動監測學生心理動態，針對『連續 3 個上課日情緒偏低 (≤3分)』之學生發出關懷提醒：」。
     - 學生小卡移除「📉 突發驟降」標籤與「心情暴跌」計算，純粹呈現「⚠️ 連續 X 天低分」及歷次軌跡分數與留言。
  2. **偵測演算法與提交警報（`consecutiveDetection.ts` / `App.tsx`）**：
     - 將 `detectSevereDrop` 預設值及所有調用參數改為 `false`。
     - 學生單筆或批次提交時的即時警報檢測，不再觸發突發驟降預警，僅在符合連續低分或高危敏感言論時發送提醒。
  3. **自動郵件中心說明（`SparkleAlertCenter.tsx`）**：
     - 更新敘述文字，移除「或情緒驟降」之描述。

---

## 5. 移除 1D 班（本年度一年級僅有 1A、1B、1C，全校共 23 班）
- **變更要求**：
  - `"there is no 1D 班 this year, remove it"`
- **實施細節**：
  1. **全域班級常數清單（`src/constants/moodConstants.ts`）**：
     - `ALL_CLASSES` 陣列中移除 `'1D'`，一年級僅保留 `'1A'`, `'1B'`, `'1C'`。
     - 自動同步更新全校學生登入班級選單、教師儀表板班級切換器、課室心靈圖書登記、P.1-P.3 批次評分器與全校班級密碼頁面。
  2. **Gemini Spark 智能晨報與全校統計（`src/services/geminiSparkService.ts`）**：
     - `STANDARD_SCHOOL_CLASSES` 陣列中移除 `'1D'`。
     - 全校班級數由固定 24 班動態改為 23 班（`STANDARD_SCHOOL_CLASSES.length`）。
     - 更新所有提示詞與 HTML 晨報模板中未提交班級計算、完成率百分比與班級評分總表（表頭自動標註「共 23 班，本年度一年級為 1A, 1B, 1C」）。
  3. **模擬郵件與名冊管理工具（`src/services/sparkleEmailService.ts` / `scripts/manage_roster.cjs`）**：
     - 移除範例報告與名冊排序陣列中的 `'1D'`。
     - 更新郵件總覽文案（「全校 23 個班級中已有 20 班完成今日簽到」）。
  4. **資料庫驗證**：
     - 確認線上 `studentDiaries` 集合中無任何 1D 紀錄。
     - 確認花名冊中一年級僅有 1A、1B、1C，無 1D 學籍資料。

---

## 6. 修復 GCCPS 全校學生檔案管理中心（Student Profiles）記錄顯示問題
- **問題回報**：
  - 截圖顯示 `2D 1 ABAAD-UL-AMJAD` 同學：
    - `累計登分次數`: 2 次
    - `平均心情指數`: 顯示「尚無評分」
    - 歷史歷程: `2026/9/15` 與 `2026/9/14` 皆顯示為「缺席 / NA」
- **根本原因診斷**：
  1. **型態檢查不相容**：
     - 在 Firestore `mood_reports` 資料中，學生心情分數有時以字串形式存儲（例如 `"9"`、`"10"`）。
     - `StudentProfiles.tsx` 多處使用了嚴格的 `typeof === 'number'` 判斷，導致字串數值 `"9"` 與 `"10"` 被誤判為無效，從而在歷史清單中退回至 `else` 分支顯示「缺席 / NA」，平均心情指數也因有效分數陣列為空而顯示「尚無評分」。
  2. **學生座號補零與正規化相容**：
     - 部分批次匯入或歷史資料中學生座號可能為 `"01"` 或 `1`，原有鍵值索引僅依賴字串比對，缺乏座號數值正規化支援。
  3. **雙軌報表跳轉傳參**：
     - 原先從全校檔案管理中心開啟雙軌輔導報表時，僅傳遞座號 `studentNo`，未連同班級與姓名一併傳入，導致報表彈窗在全校模式下過濾異常。
- **實施修正**：
  1. **通用心情數值解析器（`parseMoodScore`）**：
     - 封裝 `parseMoodScore(val: any): number | null`，兼容 `number` 與數值字串（如 `"9"`、`"10"`），並精準過濾 `null`、`"N/A"`、`"缺席"`、`"離校"`。
  2. **歷史清單與平均分數修復**：
     - 在 `validScores`、`avgScore`、卡片與表格檢視、以及詳細彈窗的歷史紀錄渲染中全面改採 `parseMoodScore`。
     - 歷史歷程準確以綠色徽章呈現分數（如 `2026/9/15: 9分`、`2026/9/14: 10分`），平均分數正常計算為 `9.5 分`。
  3. **時間排序與日期匹配健全化**：
     - 引入 `getUnixTime` 與 `getDisplayDate`，依時間戳準確倒序排序，並完美相容各種日期格式（`YYYY/M/D`、`YYYY-MM-DD` 等）。
  4. **全校雙軌輔導報表精準篩選**：
     - `Index.tsx` 中將報表目標改為 `{ studentNumber, studentClass, studentName }` 物件，確保在全校 23 班模式下點選「開啟雙軌輔導報表」時，能精準過濾該班該號同學之所有歷史日誌。
- **驗證與上線**：
  - 本地以真實 Firestore 線上資料執行模擬計算，確認 `2D 1 ABAAD-UL-AMJAD` 成功輸出：
    - 累計紀錄：2 筆
    - 歷程分數：`2026/9/15: 9 分`、`2026/9/14: 10 分`
    - 平均分數：`9.5 分`
  - 前端建置 `npm run build` 成功。
  - 已全數部署至 Firebase Hosting 線上環境：[https://moodtracker-app-d6b42.web.app](https://moodtracker-app-d6b42.web.app)。

---

## 7. 「今日未完成登記的班級」排除 TEST 測試班級
- **使用者需求**：
  - `"do not show test class on 今日未完成登記的班級："`
- **問題診斷**：
  - `App.tsx` 中的全校班級過濾為 `const rClasses = ALL_CLASSES.filter(c => c !== 'GCCPS')`，未排除 `'TEST'`。
  - 當今日無人於測試班登錄時，`TEST` 班被視為尚未填報之班級，並傳遞至教師後台的 `uncompletedList`，導致「👑 全校心情登記追蹤及安全中心」顯示 `今日未完成登記的班級：尚有 X 個班級未同步今日數據` 並列出 `⚠️ TEST 班`。
- **實施修正**：
  1. **`App.tsx` 核心統計過濾**：
     - 將 `rClasses` 調整為 `ALL_CLASSES.filter(c => c !== 'GCCPS' && c !== 'TEST')`，使 `uncompletedList` 及全校各班級進度彙報僅包含標準 23 個學制班級。
  2. **`TeacherDashboard/Index.tsx` 雙重保險與文案更新**：
     - 渲染前增加 `.filter(c => c !== 'TEST' && c !== 'GCCPS')` 防護過濾。
     - 全數完成登記時之提示文案由舊有「全校 24 個學制班級」同步更正為「全校 23 個學制班級」。
- **線上發布**：
  - 打包並成功發布至 Firebase Hosting 線上環境：[https://moodtracker-app-d6b42.web.app](https://moodtracker-app-d6b42.web.app)。

---

## 8. 封存對話 `0198b957-90fd-47d6-8e0b-d00b1216d601` 歷程與圖資至網站專案目錄
- **使用者需求**：
  - `"Could you move the entire 0198b957-90fd-47d6-8e0b-d00b1216d601 into this website?"`
  - 使用者選擇將此對話生成的所有吉祥物、服裝插圖與系統更新歷程文件（排除暫存瀏覽器快取）存入網站專案中。
  - 使用者明確指示：`"Do not update to firebase hosting immediately"`。
- **實施封存**：
  - 目標位置：`C:\Users\Jerry\.gemini\antigravity\scratch\moodtracker\conversation_archive\0198b957-90fd-47d6-8e0b-d00b1216d601\`
  - 封存結構：
    - `docs/`（10 個檔案）：包含改版紀錄、安全審查報告、實施計畫。
    - `mascots_and_illustrations/`（96 個檔案）：包含各類吉祥物（恩恩、信信）、換裝插圖、校園地圖與背景原畫。
    - `audit_and_screenshots/`（109 個檔案）：包含不同裝置的介面審查與自動化驗證截圖。
    - `scripts/`（256 個檔案）：包含維護與驗證輔助腳本（排除 1.6GB+ 暫存之 headless Chrome 快取目錄）。
    - `user_uploads/`（33 個檔案）：包含使用者上傳之參考素材與介面截圖。
    - `README.md`：封存說明文檔。
  - 總計共 505 個檔案（約 196 MB）。
- **驗證狀態**：
  - 前端專案 `npm run build` 通過，未受封存檔案影響。
  - **嚴格遵守指示，未執行 Firebase Hosting 部署**，僅保存在本地專案中。
