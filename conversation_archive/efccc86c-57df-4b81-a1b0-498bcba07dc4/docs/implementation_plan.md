# 🛡️ 風紀當值報到系統 (Prefect Duty Check-in System) 設計與實裝方案

本方案旨在系統門戶大廳新增第三個獨立通道：**「🛡️ 風紀當值報到系統」**。
風紀隊員到崗時，先選擇當前所屬的「當值位置」，隨後感應讀取 RFID 學生卡。系統將實時記錄報到時間，並自動對接當值時間表（Schedule）判斷是否準時或遲到，記錄將寫入本地緩存，並在線時無縫同步至雲端 Firestore。同時，我們將在教師管理端內置「風紀當值時間表 Excel 導入」與「全校風紀報到歷史導出」功能，完美滿足校方日常考勤管理需求。

---

## User Review Required

> [!IMPORTANT]
> **1. 風紀當值報到流程設計**
> * 報到方式為：**「先選位置，後嗶卡」**。這能保證同一位風紀在多個崗位輪值時，記錄 100% 精確。
> * 如果風紀隊員今日無班表，系統依然允許其進行**「常規報到」**並完整記錄到崗時間，顯示狀態為 `常規報到`，提供最大彈性。
>
> **2. 當值位置預設名單**
> 我們預設了以下常見崗位，也支持教師端直接導入自定義位置：
> * `學校大門` (School Main Gate)
> * `操場` (Playground)
> * `圖書館` (Library)
> * `一樓走廊` (1/F Corridor)
> * `二樓走廊` (2/F Corridor)
> * `禮堂` (School Hall)
>
> **3. 多卡片響應式排版**
> * 門戶大廳的卡片佈局將由原本的 2 列（學生、教師）優化為 **3 列自適應玻璃卡片**（學生、教師、風紀），排版更加開闊美觀。

---

## Open Questions

> [!NOTE]
> 目前暫無阻礙性問題。我們已在 `dummyData.js` 中內置了一套默認的風紀當值班表（涵蓋常見的上學、午膳當值時間段），以便您即開即用。當您日後上傳了正式班表，上傳數據將自動覆蓋並生效。

---

## Proposed Changes

### 🏛️ 1. 門戶大廳與前端路由組件 (Gateway & UI)

#### [MODIFY] [index.html](file:///C:/Users/Jerry/.gemini/antigravity/scratch/student-points-system/index.html)
* **門戶大廳新增風紀通道卡片**：
  * 在 `<div class="portal-grid">` 內追加第三張卡片 `.portal-card.prefect`，展示徽章「風紀專用」、盾牌圖標、功能特點（當值登記、準時校對、報到歷史）以及「進入報到系統」按鈕。
* **新增風紀報到視窗**：
  * 新增 `<section class="screen" id="prefect-duty-screen">`，使用精緻的 Glassmorphism 毛玻璃卡片風格，主要佈局：
    1. **頂部返回大廳按鈕**、精美盾牌標誌、實時數字時鐘。
    2. **左側：位置選擇面板**（Duty Location Grid），大字卡點選當前崗位。
    3. **右側：報到嗶卡感應區**，展示當前所選位置。刷卡成功後展示學生的「準時/遲到」炫彩動態卡，並彈出報到成功動畫。
    4. **下方：實時報到歷史表格**（今日實時滾動流水，展示學號、姓名、班級、崗位、報到時間、考勤狀態）。
* **教師端導航欄與統計大殿更新**：
  * 在教師端「統計大殿（`summary-reports`）」中新增一個子分頁標籤按鈕 `[🛡️ 風紀報到考勤日誌]`。
  * 該子分頁包含：
    * **風紀當值時間表 Excel 批次導入區**（支持拖拽、點擊上傳自定義時間表）。
    * **風紀當值時間表下載範本**。
    * **全校歷史報到考勤明細表**（支持按班級、崗位、狀態篩選，並支持一鍵導出 Excel）。

---

### 🛡️ 2. 邏輯引擎與數據持久化 (State & Logic)

#### [MODIFY] [app.js](file:///C:/Users/Jerry/.gemini/antigravity/scratch/student-points-system/app.js)
* **狀態管理擴展 (state)**：
  * 增加 `state.selectedDutyLocation`（當前選中的報到崗位，預設為 `學校大門`）。
  * 增加 `state.prefectCheckins`（本地報到歷史列表）。
  * 增加 `state.prefectSchedules`（當值班表，加載自 LocalStorage，若無則加載 dummyData 默認值）。
* **核心報到算法實裝 (onCardSwiped)**：
  * 當在 `prefect-duty` 視窗刷卡時，觸獲卡號並鎖定學生。
  * 獲取當前星期幾（Day of Week）與當前時分（Hour:Minute）。
  * 在 `state.prefectSchedules` 中檢索今日、此崗位且分配給該學生的班表：
    * 如果存在對應班表，對比當前時間與班表的 `startTime`：
      * 若目前時間 <= `startTime` + `graceMinutes`（默認 5 分鐘容差），判定為 **`準時 (On Time)`**。
      * 若目前時間 > `startTime` + `graceMinutes`，判定為 **`遲到 (Late)`**，並計算精確的遲到分鐘數。
    * 如果無對應班表，判定為 **`常規報到 (Regular)`**。
  * **寫入流水與數據保存**：
    * 生成報到記錄對象，調用 `DB.savePrefectCheckin()`。
    * 播放動態音效（或 Toast）與小禮花。
    * 重新渲染右下角即時流水。
* **數據持久層升級 (DB)**：
  * 本地 LocalStorage 鍵：`student_points_db_prefect_checkins` 與 `student_points_db_prefect_schedules`。
  * 雲端 Firestore 連接：
    * 同步 `prefect_checkins` 集合與 `prefect_schedules` 集合。
    * 在 `syncFromFirebase` 中加入這兩個集合的聯動同步。
* **班表導入與歷史導出實作**：
  * 在 `handleImportExcel` 中識別上傳的文件類型。如果點擊的是風紀班表導入，則將 Excel 解析為 `prefectSchedules` 寫入數據庫。
  * 實施下載風紀班表 CSV 範本。
  * 實施考勤日誌的多條件篩選與數據導出。

---

### 🎨 3. 視覺樣式與版面美化 (Styles)

#### [MODIFY] [styles.css](file:///C:/Users/Jerry/.gemini/antigravity/scratch/student-points-system/styles.css)
* **三列門戶排版優化**：
  * 修改 `.portal-grid` 佈局，由雙列改為自動適應三列。
  * 增加風紀專屬紫色/金色主題色調漸層。
* **報到終端佈局樣式**：
  * 位置卡片點選效果：`.duty-location-card`（帶有光澤漸變邊框、選中時發光放大效果）。
  * 報到反饋卡片樣式：`.checkin-feedback-card`（準時為翠綠霓虹發光，遲到為警示橘紅發光）。
  * 滾動報到歷史表格微動畫。

---

### 📊 4. 預載默認班表 (Preset Data)

#### [MODIFY] [dummyData.js](file:///C:/Users/Jerry/.gemini/antigravity/scratch/student-points-system/dummyData.js)
* 預置 `window.DEFAULT_PREFECT_LOCATIONS` 陣列。
* 預置 `window.DEFAULT_PREFECT_SCHEDULES` 陣列，綁定部分真實學生的卡號，使用戶在點選 RFID 模擬器刷卡時，能立刻演示「準時/遲到」比對結果，提供直觀的即期交互反饋！

---

## Verification Plan

### Automated Tests
* 我們將編寫檢驗腳本 `C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\test_prefect_matching.py` 來校驗：
  1. 對給定的當值位置、學生和當前時間，算法是否能正確計算出 `準時`、`遲到及其分鐘數`、`常規報到` 等狀態。

### Manual Verification
1. 進入首頁歡迎門戶，確認 3 列佈局展示美觀。
2. 點擊「進入報到系統」進入風紀當值報到系統，驗證返回按鈕功能正常。
3. 點選不同崗位（如 `學校大門` 或 `操場`），崗位卡片發光激活。
4. 使用 RFID 模擬器點選一個風紀隊員（如內置班表的學生），進行嗶卡報到：
   * 驗證右側是否即時彈出考勤結果，並準確計算出是否準時/遲到。
   * 驗證下方表格是否即時追加此條記錄。
5. 進入教師端，點選統計大殿，進入「風紀報到考勤日誌」標籤，驗證上傳風紀當值班表 Excel 與下載範本按鈕布局完整。
