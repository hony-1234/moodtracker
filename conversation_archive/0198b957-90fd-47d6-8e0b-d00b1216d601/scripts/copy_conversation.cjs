const fs = require('fs');
const path = require('path');

const srcBrain = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\0198b957-90fd-47d6-8e0b-d00b1216d601';
const destBase = 'C:\\Users\\Jerry\\.gemini\\antigravity\\scratch\\moodtracker\\conversation_archive\\0198b957-90fd-47d6-8e0b-d00b1216d601';

const subdirs = [
  'docs',
  'mascots_and_illustrations',
  'audit_and_screenshots',
  'scripts',
  'user_uploads'
];

subdirs.forEach(d => {
  const p = path.join(destBase, d);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});

let docsCount = 0;
let mascotsCount = 0;
let auditCount = 0;
let scriptsCount = 0;
let uploadsCount = 0;

// 1. Process top-level files
const topFiles = fs.readdirSync(srcBrain);
for (const file of topFiles) {
  const fullSrc = path.join(srcBrain, file);
  if (fs.statSync(fullSrc).isDirectory()) continue;

  if (file.endsWith('.md') || file.endsWith('.json')) {
    fs.copyFileSync(fullSrc, path.join(destBase, 'docs', file));
    docsCount++;
  } else if (file.endsWith('.png')) {
    if (
      file.startsWith('audit_') ||
      file.startsWith('test_') ||
      file.startsWith('mobile_') ||
      file.startsWith('desktop_') ||
      file.startsWith('step') ||
      file.startsWith('tablet_') ||
      file.startsWith('refresh_') ||
      file.startsWith('student_terminal') ||
      file.startsWith('teacher_terminal') ||
      file.startsWith('teacher_single') ||
      file.startsWith('debug_')
    ) {
      fs.copyFileSync(fullSrc, path.join(destBase, 'audit_and_screenshots', file));
      auditCount++;
    } else {
      fs.copyFileSync(fullSrc, path.join(destBase, 'mascots_and_illustrations', file));
      mascotsCount++;
    }
  }
}

// 2. Process scratch scripts (files only, no chrome directories)
const scratchDir = path.join(srcBrain, 'scratch');
if (fs.existsSync(scratchDir)) {
  const sFiles = fs.readdirSync(scratchDir);
  for (const file of sFiles) {
    const fullSrc = path.join(scratchDir, file);
    if (!fs.statSync(fullSrc).isDirectory()) {
      fs.copyFileSync(fullSrc, path.join(destBase, 'scripts', file));
      scriptsCount++;
    }
  }
}

// 3. Process user uploads
const uploadsDir = path.join(srcBrain, '.user_uploaded');
if (fs.existsSync(uploadsDir)) {
  const uFiles = fs.readdirSync(uploadsDir);
  for (const file of uFiles) {
    const fullSrc = path.join(uploadsDir, file);
    if (!fs.statSync(fullSrc).isDirectory()) {
      fs.copyFileSync(fullSrc, path.join(destBase, 'user_uploads', file));
      uploadsCount++;
    }
  }
}

// Write a README.md in destBase
const readmeLines = [
  '# 對話歷程與資源封存存檔 (Conversation Archive)',
  '- **對話識別碼 (Conversation ID)**: `0198b957-90fd-47d6-8e0b-d00b1216d601`',
  '- **封存日期**: 2026-09-15',
  '- **專案**: 天主教善導小學 (GCCPS) 校園心情點滴與安全管理系統 (MoodTracker)',
  '',
  '## 目錄結構說明',
  '1. `docs/`：包含完整的系統開發與改版歷程文檔（`walkthrough.md`，記載了全校學生檔案修正、NLP 敏感詞警報規則、非預期測試班級過濾等七大改版核心），以及實施計畫與安全審查報告。',
  '2. `mascots_and_illustrations/`：包含在此對話中所生成的各類校園吉祥物（恩恩、信信）、不同職業換裝插圖、校園手繪地圖與背景原畫素材。',
  '3. `audit_and_screenshots/`：包含不同裝置（PC、iPad、iPhone）與操作流程之多端介面審查與自動化驗證截圖。',
  '4. `scripts/`：包含維護與驗證輔助腳本（例如學生名冊檢查、密碼校對、NLP 規則測試、日誌分析等工具）。',
  '5. `user_uploads/`：包含此對話期間使用者上傳的使用者介面截圖與校園手冊圖片等參考原始素材。'
];
fs.writeFileSync(path.join(destBase, 'README.md'), readmeLines.join('\n'), 'utf8');

console.log('Copy completed successfully!');
console.log(JSON.stringify({ docsCount, mascotsCount, auditCount, scriptsCount, uploadsCount }, null, 2));
