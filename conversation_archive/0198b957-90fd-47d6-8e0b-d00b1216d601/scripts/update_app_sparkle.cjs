const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/App.tsx');
let content = fs.readFileSync(targetFile, 'utf8');

// 1. Add import for dispatchSparkleAlertEmail if not present
if (!content.includes('dispatchSparkleAlertEmail')) {
  content = content.replace(
    "import { generateDailyMorningReport, buildDailyMorningReportHtml, saveDailyReportToFirestore, getGeminiConfig } from './services/geminiSparkService';",
    "import { generateDailyMorningReport, buildDailyMorningReportHtml, saveDailyReportToFirestore, getGeminiConfig } from './services/geminiSparkService';\nimport { dispatchSparkleAlertEmail } from './services/sparkleEmailService';"
  );
}

// 2. Update pending alerts dispatch loop to use dispatchSparkleAlertEmail
const oldPendingDispatch = `          // Attempt to dispatch via Gmail API (only if activeToken is valid)
          if (activeToken) {
            console.log(\`Relaying pending email alert \${docId} via Teacher Gmail API...\`);
            try {
              await sendGmail(activeToken, data.to, data.subject, data.body);
              console.log(\`Email alert \${docId} dispatched successfully via Gmail.\`);
            } catch (gmailErr: any) {
              console.error(\`Gmail dispatch failed for alert \${docId}:\`, gmailErr);
              // Do not abort, proceed to FCM push notifications!
            }
          } else {
            console.log(\`Gmail API token not available. Skipping email dispatch for alert \${docId}.\`);
          }`;

const newPendingDispatch = `          // Sparkle Autonomous Email Dispatcher (Zero manual login required)
          console.log(\`Relaying pending email alert \${docId} via Sparkle Autonomous Mailer...\`);
          try {
            await dispatchSparkleAlertEmail({
              to: data.to,
              subject: data.subject,
              htmlBody: data.body,
              alertType: data.alertType || 'CRITICAL_NLP',
              metadata: data,
              gmailToken: activeToken
            });
            console.log(\`Email alert \${docId} dispatched successfully via Sparkle.\`);
          } catch (sparkleErr: any) {
            console.error(\`Sparkle dispatch failed for alert \${docId}:\`, sparkleErr);
          }`;

if (content.includes(oldPendingDispatch)) {
  content = content.replace(oldPendingDispatch, newPendingDispatch);
  console.log('Replaced pending alert dispatch with Sparkle Autonomous Mailer');
} else {
  console.log('Warning: oldPendingDispatch exact match not found, checking normalized...');
  const normContent = content.replace(/\r\n/g, '\n');
  const normOld = oldPendingDispatch.replace(/\r\n/g, '\n');
  if (normContent.includes(normOld)) {
    const isCRLF = content.includes('\r\n');
    let replaced = normContent.replace(normOld, newPendingDispatch.replace(/\r\n/g, '\n'));
    content = isCRLF ? replaced.replace(/\n/g, '\r\n') : replaced;
    console.log('Replaced pending alert dispatch with Sparkle Autonomous Mailer (normalized)');
  }
}

// 3. Update checkMorningDispatch so it doesn't abort on missing token
const oldMorningCheck = `          if (!token) return;

          console.log("Auto Morning Dispatch: Generating Gemini Daily Report for", todayDateStr);
          const report = await generateDailyMorningReport(reports, todayDateStr);
          const html = buildDailyMorningReportHtml(report);
          const subject = \`[晨間情報] 天主教善導小學 — 全校心靈健康與 4Rs 每日晨報 (\${todayDateStr})\`;
          const recipients = Array.isArray(config.recipients) && config.recipients.length > 0 
            ? config.recipients.join(', ')
            : alertEmails;

          if (recipients) {
            await sendGmail(token, recipients, subject, html, true);
            report.status = 'sent';
            report.sentAt = new Date().toISOString();
            report.sentTo = recipients.split(',').map((s: string) => s.trim());
            await saveDailyReportToFirestore(report);
            console.log("Auto Morning Dispatch: Successfully sent daily report to", recipients);
          }`;

const newMorningCheck = `          console.log("Auto Morning Dispatch: Generating Sparkle Daily Morning Report for", todayDateStr);
          const report = await generateDailyMorningReport(reports, todayDateStr);
          const html = buildDailyMorningReportHtml(report);
          const subject = \`[晨間情報] 天主教善導小學 — 全校心靈健康與 4Rs 每日晨報 (\${todayDateStr})\`;
          const recipients = Array.isArray(config.recipients) && config.recipients.length > 0 
            ? config.recipients.join(', ')
            : alertEmails;

          if (recipients) {
            await dispatchSparkleAlertEmail({
              to: recipients,
              subject,
              htmlBody: html,
              alertType: 'MORNING_REPORT',
              metadata: { reportId: report.reportId },
              gmailToken: token
            });
            report.status = 'sent';
            report.sentAt = new Date().toISOString();
            report.sentTo = recipients.split(',').map((s: string) => s.trim());
            await saveDailyReportToFirestore(report);
            console.log("Auto Morning Dispatch: Successfully sent daily report via Sparkle to", recipients);
          }`;

if (content.includes(oldMorningCheck)) {
  content = content.replace(oldMorningCheck, newMorningCheck);
  console.log('Updated checkMorningDispatch to use Sparkle Autonomous Mailer');
} else {
  const normContent = content.replace(/\r\n/g, '\n');
  const normOld = oldMorningCheck.replace(/\r\n/g, '\n');
  if (normContent.includes(normOld)) {
    const isCRLF = content.includes('\r\n');
    let replaced = normContent.replace(normOld, newMorningCheck.replace(/\r\n/g, '\n'));
    content = isCRLF ? replaced.replace(/\n/g, '\r\n') : replaced;
    console.log('Updated checkMorningDispatch to use Sparkle Autonomous Mailer (normalized)');
  }
}

fs.writeFileSync(targetFile, content, 'utf8');
console.log('App.tsx updated successfully!');
