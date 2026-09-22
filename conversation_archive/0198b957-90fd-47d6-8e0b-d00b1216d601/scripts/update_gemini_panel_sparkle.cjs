const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/components/Dashboards/TeacherDashboard/GeminiDailyReportPanel.tsx');
let content = fs.readFileSync(targetFile, 'utf8');

// 1. Add import for dispatchSparkleAlertEmail
if (!content.includes('dispatchSparkleAlertEmail')) {
  content = content.replace(
    "import { \n  sendGmail,",
    "import { dispatchSparkleAlertEmail } from '../../../services/sparkleEmailService';\nimport { \n  sendGmail,"
  );
}

// 2. Update handleSendEmail body
const oldSnippet = `    setSendingEmail(true);
    setStatusMessage({ text: '📧 正在調用學校 Gmail API 發送高規格 HTML 晨間情報...', type: 'info' });

    try {
      let token = cachedAccessToken;
      if (!token && gmailCredentials?.client_id && gmailCredentials?.client_secret && gmailCredentials?.refresh_token) {
        const refreshRes = await refreshGmailAccessToken(
          gmailCredentials.client_id,
          gmailCredentials.client_secret,
          gmailCredentials.refresh_token
        );
        token = refreshRes.accessToken;
      }

      if (!token) {
        throw new Error('未檢測到有效之 Gmail 授權金鑰 (OAuth Token)。請至「安全日誌與設定」連接學校 Gmail 帳號。');
      }

      const emailHtml = buildDailyMorningReportHtml(currentReport);
      const subject = \`[晨間情報] 天主教善導小學 — 全校心靈健康與 4Rs 每日晨報 (\${currentReport.reportDate})\`;

      const toHeader = recipientsList.join(', ');
      await sendGmail(token, toHeader, subject, emailHtml, true);`;

const newSnippet = `    setSendingEmail(true);
    setStatusMessage({ text: '✨ Sparkle 智能自主發信引擎正在派發高規格晨間情報...', type: 'info' });

    try {
      let token = cachedAccessToken;
      if (!token && gmailCredentials?.client_id && gmailCredentials?.client_secret && gmailCredentials?.refresh_token) {
        try {
          const refreshRes = await refreshGmailAccessToken(
            gmailCredentials.client_id,
            gmailCredentials.client_secret,
            gmailCredentials.refresh_token
          );
          token = refreshRes.accessToken;
        } catch {
          // Fall back gracefully to Sparkle autonomous dispatch
        }
      }

      const emailHtml = buildDailyMorningReportHtml(currentReport);
      const subject = \`[晨間情報] 天主教善導小學 — 全校心靈健康與 4Rs 每日晨報 (\${currentReport.reportDate})\`;

      const toHeader = recipientsList.join(', ');
      const dispatchRes = await dispatchSparkleAlertEmail({
        to: toHeader,
        subject,
        htmlBody: emailHtml,
        alertType: 'MORNING_REPORT',
        metadata: { reportId: currentReport.reportId },
        gmailToken: token
      });

      if (!dispatchRes.success && dispatchRes.error) {
        throw new Error(dispatchRes.error);
      }`;

const isCRLF = content.includes('\r\n');
const normContent = content.replace(/\r\n/g, '\n');
const normOld = oldSnippet.replace(/\r\n/g, '\n');
const normNew = newSnippet.replace(/\r\n/g, '\n');

if (normContent.includes(normOld)) {
  let replaced = normContent.replace(normOld, normNew);
  content = isCRLF ? replaced.replace(/\n/g, '\r\n') : replaced;
  fs.writeFileSync(targetFile, content, 'utf8');
  console.log('GeminiDailyReportPanel.tsx updated successfully with Sparkle Autonomous Mailer!');
} else {
  console.error('Target snippet not found in GeminiDailyReportPanel.tsx');
}
