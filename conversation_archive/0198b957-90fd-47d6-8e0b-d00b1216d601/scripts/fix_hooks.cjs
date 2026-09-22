const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/App.tsx');
let content = fs.readFileSync(targetFile, 'utf8');

// 1. Remove the misplaced nested hook from the initial boot preload useEffect
const brokenPreloadSection = `    executePreload();

    
  // Automated Morning Report Auto-Dispatch Check (Gemini Spark)
  useEffect(() => {
    let timer: any = null;
    const checkMorningDispatch = async () => {
      try {
        const config = await getGeminiConfig();
        if (!config || !config.autoMorningSend) return;

        const now = new Date();
        const currentHours = String(now.getHours()).padStart(2, '0');
        const currentMinutes = String(now.getMinutes()).padStart(2, '0');
        const currentTime = \`\${currentHours}:\${currentMinutes}\`;
        const targetTime = config.morningSendTime || '07:45';
        const todayDateStr = formatDateObj(now);

        if (currentTime >= targetTime) {
          const existingReport = await getDailyReportFromFirestore(todayDateStr);
          if (existingReport && existingReport.status === 'sent') {
            return;
          }

          let token = cachedAccessToken;
          if (!token && gmailCredentials?.client_id && gmailCredentials?.client_secret && gmailCredentials?.refresh_token) {
            const refreshRes = await refreshGmailAccessToken(
              gmailCredentials.client_id,
              gmailCredentials.client_secret,
              gmailCredentials.refresh_token
            );
            token = refreshRes.accessToken;
            cachedAccessToken = refreshRes.accessToken;
          }

          if (!token) return;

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
          }
        }
      } catch (err) {
        console.warn("Auto Morning Dispatch check encountered an issue:", err);
      }
    };

    const initialDelay = setTimeout(checkMorningDispatch, 5000);
    timer = setInterval(checkMorningDispatch, 60000);

    return () => {
      clearTimeout(initialDelay);
      clearInterval(timer);
    };
  }, [reports, gmailCredentials, alertEmails]);

  return () => {
      isMounted = false;
    };
  }, []);`;

const cleanPreloadSection = `    executePreload();

    return () => {
      isMounted = false;
    };
  }, []);`;

if (content.includes(brokenPreloadSection)) {
  content = content.replace(brokenPreloadSection, cleanPreloadSection);
}

// 2. Put the morning auto-dispatch hook at the component root level (e.g. right before handleLogout or after alert dispatcher)
const morningHookCode = `
  // Automated Morning Report Auto-Dispatch Check (Gemini Spark)
  useEffect(() => {
    let timer: any = null;
    const checkMorningDispatch = async () => {
      try {
        const config = await getGeminiConfig();
        if (!config || !config.autoMorningSend) return;

        const now = new Date();
        const currentHours = String(now.getHours()).padStart(2, '0');
        const currentMinutes = String(now.getMinutes()).padStart(2, '0');
        const currentTime = \`\${currentHours}:\${currentMinutes}\`;
        const targetTime = config.morningSendTime || '07:45';
        const todayDateStr = formatDateObj(now);

        if (currentTime >= targetTime) {
          const existingReport = await getDailyReportFromFirestore(todayDateStr);
          if (existingReport && existingReport.status === 'sent') {
            return;
          }

          let token = cachedAccessToken;
          if (!token && gmailCredentials?.client_id && gmailCredentials?.client_secret && gmailCredentials?.refresh_token) {
            const refreshRes = await refreshGmailAccessToken(
              gmailCredentials.client_id,
              gmailCredentials.client_secret,
              gmailCredentials.refresh_token
            );
            token = refreshRes.accessToken;
            cachedAccessToken = refreshRes.accessToken;
          }

          if (!token) return;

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
          }
        }
      } catch (err) {
        console.warn("Auto Morning Dispatch check encountered an issue:", err);
      }
    };

    const initialDelay = setTimeout(checkMorningDispatch, 5000);
    timer = setInterval(checkMorningDispatch, 60000);

    return () => {
      clearTimeout(initialDelay);
      clearInterval(timer);
    };
  }, [reports, gmailCredentials, alertEmails]);
`;

// Insert after the alert subscription useEffect (around line 660, before handleStudentSubmit or similar handler)
const alertAnchor = 'console.log("Push alert dispatched to", tokens.length, "devices successfully.");';
if (content.includes(alertAnchor)) {
  const targetIndex = content.indexOf(alertAnchor);
  const insertIndex = content.indexOf('}, [gmailCredentials, tokenExpiryTime]);', targetIndex);
  if (insertIndex !== -1) {
    const afterEffect = insertIndex + '}, [gmailCredentials, tokenExpiryTime]);'.length;
    content = content.slice(0, afterEffect) + '\n' + morningHookCode + content.slice(afterEffect);
  }
}

fs.writeFileSync(targetFile, content, 'utf8');
console.log('App.tsx hook hierarchy fixed successfully!');
