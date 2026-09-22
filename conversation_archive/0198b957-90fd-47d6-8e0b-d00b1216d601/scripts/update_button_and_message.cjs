const fs = require('fs');
const path = require('path');

// 1. Update TeacherDashboard/Index.tsx
const teacherFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/components/Dashboards/TeacherDashboard/Index.tsx');
let tContent = fs.readFileSync(teacherFile, 'utf8');

const isCRLF_T = tContent.includes('\r\n');
let normT = tContent.replace(/\r\n/g, '\n');

normT = normT.replace(
  "{isTestingSparkle ? '測試發信中...' : '🧪 測試 Sparkle 自動發信'}",
  "{isTestingSparkle ? '晨報發送中...' : '🧪 測試發送晨報範例'}"
);

tContent = isCRLF_T ? normT.replace(/\n/g, '\r\n') : normT;
fs.writeFileSync(teacherFile, tContent, 'utf8');
console.log('Updated TeacherDashboard button text!');

// 2. Update sparkleEmailService.ts message
const serviceFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/services/sparkleEmailService.ts');
let sContent = fs.readFileSync(serviceFile, 'utf8');

const isCRLF_S = sContent.includes('\r\n');
let normS = sContent.replace(/\r\n/g, '\n');

const oldGasReturn = `      return {
        success: true,
        channel: isGAS ? 'GAS_WEBHOOK' : 'CLOUD_WEBHOOK',
        message: \`🎉 已透過 Sparkle 雲端中繼自主寄發至 \${toHeader}，全程免手動登入！\`
      };`;

const newGasReturn = `      return {
        success: true,
        channel: isGAS ? 'GAS_WEBHOOK' : 'CLOUD_WEBHOOK',
        message: alertType === 'MORNING_REPORT'
          ? \`🎉 每日心靈健康晨報範例已成功透過雲端中繼寄達 \${toHeader}！請檢查收件匣查看精美的全校晨報排版。\`
          : \`🎉 已透過 Sparkle 雲端中繼自主寄發至 \${toHeader}，全程免手動登入！\`
      };`;

if (normS.includes(oldGasReturn)) {
  normS = normS.replace(oldGasReturn, newGasReturn);
  sContent = isCRLF_S ? normS.replace(/\n/g, '\r\n') : normS;
  fs.writeFileSync(serviceFile, sContent, 'utf8');
  console.log('Updated sparkleEmailService return message!');
} else {
  console.log('oldGasReturn pattern not matched directly, checking partial replacement...');
}
