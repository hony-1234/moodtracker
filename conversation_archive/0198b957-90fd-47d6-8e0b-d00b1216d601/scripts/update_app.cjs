const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/App.tsx');
let content = fs.readFileSync(targetFile, 'utf8');

// 1. Add imports
const oldSensitivityImport = "import { getWarningLevel, getWarningWeight } from './utils/sensitivityEngine';";
const newSensitivityImport = `import { analyzeTextNlp, getWarningLevel, getWarningWeight } from './utils/sensitivityEngine';
import { detectConsecutiveLowMood, checkSingleStudentAlert } from './utils/consecutiveDetection';
import { generateDailyMorningReport, buildDailyMorningReportHtml } from './services/geminiSparkService';`;

if (!content.includes('detectConsecutiveLowMood')) {
  content = content.replace(oldSensitivityImport, newSensitivityImport);
}

// Ensure buildStudentAlertEmailHtml and firestore helpers are imported from services
const oldServicesImport = "import { handleFirestoreError, sendGmail, refreshGmailAccessToken, exchangeAuthCodeForTokens } from './firebase/services';";
const newServicesImport = `import { 
  handleFirestoreError, 
  sendGmail, 
  refreshGmailAccessToken, 
  exchangeAuthCodeForTokens,
  buildStudentAlertEmailHtml,
  saveDailyReportToFirestore,
  getDailyReportFromFirestore,
  getGeminiConfig
} from './firebase/services';`;

if (!content.includes('buildStudentAlertEmailHtml')) {
  content = content.replace(oldServicesImport, newServicesImport);
}

// 2. Update activeTab type in App
content = content.replace(
  "const [activeTab, setActiveTab] = useState<'REPORTS' | 'ANALYTICS' | 'DIARIES' | 'PROFILES' | 'PASSWORDS' | 'LOGS' | 'ALL_COMMENTS' | 'PUSH_NOTIFICATIONS'>('REPORTS');",
  "const [activeTab, setActiveTab] = useState<'REPORTS' | 'ANALYTICS' | 'DIARIES' | 'PROFILES' | 'PASSWORDS' | 'LOGS' | 'ALL_COMMENTS' | 'PUSH_NOTIFICATIONS' | 'GEMINI_REPORT'>('REPORTS');"
);

// 3. Replace consecutiveLowMoodStudents calculation
const oldConsecutiveCalcRegex = /const consecutiveLowMoodStudents = useMemo\(\(\) => {[\s\S]*?return flagged;\s*}, \[reports\]\);/;

const newConsecutiveCalc = `const consecutiveLowMoodStudents = useMemo(() => {
    return detectConsecutiveLowMood(reports, {
      lowScoreThreshold: 3,
      criticalScoreThreshold: 2,
      minStreakDays: 3,
      detectSevereDrop: true
    });
  }, [reports]);`;

content = content.replace(oldConsecutiveCalcRegex, newConsecutiveCalc);

// 4. Update single submission alert block
const oldSingleAlertBlock = `      const warningLvl = getWarningLevel(studentComment);
      const isLowScore = studentMood <= 3;

      if (warningLvl === 'red' || isLowScore) {
        // Sort local history logs to evaluate sequential trends
        const sortedLocalList = [...localList].sort((a, b) => getUnixTime(b) - getUnixTime(a));
        const pastRecords = sortedLocalList.filter(d => getDisplayDate(d) !== todayStr);

        let shouldAlert = false;
        let alertReason = "";

        if (warningLvl === 'red') {
          shouldAlert = true;
          alertReason = "學生提交了高危險層級的內容 (嚴重安全隱患)。";
        } else if (isLowScore) {
          if (pastRecords.length >= 2) {
            const prev1 = pastRecords[0];
            const prev2 = pastRecords[1];
            const prev1Score = parseInt(prev1.moodScore || prev1.心情指數 || "5");
            const prev2Score = parseInt(prev2.moodScore || prev2.心情指數 || "5");

            if (prev1Score <= 3 && prev2Score <= 3) {
              shouldAlert = true;
              alertReason = \`學生連續三天情緒指數低落 (先前指數: \${prev2Score}, \${prev1Score}, 這次指數: \${studentMood})。\`;
            }
          }
        }

        if (shouldAlert) {
          const subject = \`[自動警報] 學生情緒警示 - \${selectedClass}班 \${activeStudentNumber}號\`;
          const body = \`系統偵測到異常情況：\\n\\n原因: \${alertReason}\\n學生電郵: \${studentEmail || '未綁定'}\\n學生姓名: \${studentName || '未填寫'}\\n學生留言: \${studentComment.trim()}\\n當前情緒指數: \${studentMood}\\n\\n請盡速跟進處理。\`;
          console.log("QUEUED EMAIL ALERT IN FIRESTORE:", { to: alertEmails, subject, body });
          try {
            await addDoc(collection(db, "pending_alerts"), {
              class: selectedClass,
              studentNumber: activeStudentNumber,
              studentEmail: studentEmail,
              studentName: studentName,
              reason: alertReason,
              comment: studentComment.trim(),
              moodScore: studentMood,
              timestamp: serverTimestamp(),
              to: alertEmails,
              subject,
              body,
              status: 'pending',
              sentAt: null
            });
            console.log("Alert queued in Firestore successfully!");
          } catch (dbErr) {
            console.error("Failed to queue alert in Firestore:", dbErr);
          }
        }
      }`;

const newSingleAlertBlock = `      const nlpResult = analyzeTextNlp(studentComment);
      const warningLvl = nlpResult.level;
      const isLowScore = studentMood <= 3;

      if (warningLvl === 'red' || isLowScore) {
        let shouldAlert = false;
        let alertReason = "";
        let alertType: 'CRITICAL_NLP' | 'CONSECUTIVE_LOW' | 'EMOTIONAL_DROP' = 'CRITICAL_NLP';

        if (warningLvl === 'red') {
          shouldAlert = true;
          alertType = 'CRITICAL_NLP';
          alertReason = \`🚨 學生提交了高危敏感言論 (\${nlpResult.matchedRuleSummary})\`;
        } else {
          // Check consecutive streak or sudden severe emotional drop
          const checkRes = checkSingleStudentAlert(
            reports,
            selectedClass,
            activeStudentNumber,
            studentMood,
            studentComment,
            todayStr
          );
          if (checkRes.shouldAlert && checkRes.alert) {
            shouldAlert = true;
            alertType = checkRes.alert.type === 'severe_drop' ? 'EMOTIONAL_DROP' : 'CONSECUTIVE_LOW';
            alertReason = checkRes.alert.description;
          }
        }

        if (shouldAlert) {
          const rosterInfo = findStudentByClassAndNumber(selectedClass, activeStudentNumber);
          const studentDisplayName = rosterInfo?.chineseName || studentName || \`\${activeStudentNumber}號同學\`;
          const sId = rosterInfo?.studentId || '';
          const sEmail = rosterInfo?.email || studentEmail || '';

          const subject = \`[即時預警] 天主教善導小學 學生情緒警報 - \${selectedClass}班 \${activeStudentNumber}號 \${studentDisplayName}\`;
          
          const htmlBody = buildStudentAlertEmailHtml({
            alertType,
            studentClass: selectedClass,
            studentNumber: activeStudentNumber,
            studentName: studentDisplayName,
            studentId: sId,
            studentEmail: sEmail,
            moodScore: studentMood,
            reason: alertReason,
            comment: studentComment.trim(),
            scores: [studentMood]
          });

          console.log("QUEUED HTML EMAIL ALERT IN FIRESTORE:", { to: alertEmails, subject });
          try {
            await addDoc(collection(db, "pending_alerts"), {
              class: selectedClass,
              studentNumber: activeStudentNumber,
              studentEmail: sEmail,
              studentName: studentDisplayName,
              reason: alertReason,
              comment: studentComment.trim(),
              moodScore: studentMood,
              timestamp: serverTimestamp(),
              to: alertEmails,
              subject,
              body: htmlBody,
              status: 'pending',
              sentAt: null
            });
            console.log("Alert queued in Firestore successfully!");
          } catch (dbErr) {
            console.error("Failed to queue alert in Firestore:", dbErr);
          }
        }
      }`;

if (content.includes(oldSingleAlertBlock)) {
  content = content.replace(oldSingleAlertBlock, newSingleAlertBlock);
}

// 5. Update batch grading alert block
const oldBatchAlertBlock = `        const scoreNum = typeof item.moodScore === "string" ? parseInt(item.moodScore) : item.moodScore;
        if (!isNaN(scoreNum) && scoreNum <= 3) {
          const pastHistory = reports.filter(
            (r: any) =>
              (r.class || r.班別) === selectedClass &&
              String(r.studentNumber || r.學號) === String(studentNo) &&
              getDisplayDate(r) !== todayStr
          ).sort((a, b) => getUnixTime(b) - getUnixTime(a));

          let alertSub = "";
          let alertBod = "";

          if (pastHistory.length >= 2) {
            const prev1 = pastHistory[0];
            const prev2 = pastHistory[1];
            const prev1Score = parseInt(prev1.moodScore || prev1.心情指數 || "5");
            const prev2Score = parseInt(prev2.moodScore || prev2.心情指數 || "5");

            if (prev1Score <= 3 && prev2Score <= 3) {
              alertSub = \`[自動警報] 學生情緒警示 (3天) - \${selectedClass}班 \${studentNo}號 \${rosterInfo ? rosterInfo.chineseName : ''}\`;
              alertBod = \`系統偵測到異常情況：\\n\\n原因: 學生連續三天情緒指數低落 (先前: \${prev2Score}, \${prev1Score}, 這次: \${scoreNum})\\n學生姓名: \${studentNameStr} (\${rosterInfo?.studentId || ''})\\n\\n請盡速跟進處理。\`;
            }
          }

          if (alertSub && alertBod) {
            console.log("QUEUED EMAIL ALERT (BATCH INSERT) IN FIRESTORE:", { to: alertEmails, subject: alertSub, body: alertBod });
            try {
              await addDoc(collection(db, "pending_alerts"), {
                class: selectedClass,
                studentNumber: String(studentNo),
                studentName: studentNameStr,
                studentId: rosterInfo?.studentId || "",
                reason: alertBod,
                comment: item.comment || "",
                moodScore: scoreNum,
                timestamp: serverTimestamp(),
                to: alertEmails,
                subject: alertSub,
                body: alertBod,
                status: 'pending',
                sentAt: null
              });
              console.log("Batch Alert queued in Firestore successfully!");
            } catch (dbErr) {
              console.error("Failed to queue batch alert in Firestore:", dbErr);
            }
          }
        }`;

const newBatchAlertBlock = `        const scoreNum = typeof item.moodScore === "string" ? parseInt(item.moodScore) : item.moodScore;
        const commentStr = item.comment || "";
        const nlpResult = analyzeTextNlp(commentStr);

        let shouldBatchAlert = false;
        let batchAlertType: 'CRITICAL_NLP' | 'CONSECUTIVE_LOW' | 'EMOTIONAL_DROP' = 'CRITICAL_NLP';
        let batchReason = "";

        if (nlpResult.level === 'red') {
          shouldBatchAlert = true;
          batchAlertType = 'CRITICAL_NLP';
          batchReason = \`🚨 學生提交了高危敏感言論 (\${nlpResult.matchedRuleSummary})\`;
        } else if (!isNaN(scoreNum) && scoreNum <= 3) {
          const checkRes = checkSingleStudentAlert(
            reports,
            selectedClass,
            String(studentNo),
            scoreNum,
            commentStr,
            todayStr
          );
          if (checkRes.shouldAlert && checkRes.alert) {
            shouldBatchAlert = true;
            batchAlertType = checkRes.alert.type === 'severe_drop' ? 'EMOTIONAL_DROP' : 'CONSECUTIVE_LOW';
            batchReason = checkRes.alert.description;
          }
        }

        if (shouldBatchAlert) {
          const studentDisplayName = rosterInfo ? rosterInfo.chineseName : studentNameStr;
          const sId = rosterInfo?.studentId || "";
          const sEmail = rosterInfo?.email || "";

          const alertSub = \`[即時預警] 天主教善導小學 學生情緒警報 - \${selectedClass}班 \${studentNo}號 \${studentDisplayName}\`;
          const htmlBody = buildStudentAlertEmailHtml({
            alertType: batchAlertType,
            studentClass: selectedClass,
            studentNumber: String(studentNo),
            studentName: studentDisplayName,
            studentId: sId,
            studentEmail: sEmail,
            moodScore: scoreNum,
            reason: batchReason,
            comment: commentStr.trim(),
            scores: [scoreNum]
          });

          console.log("QUEUED HTML EMAIL ALERT (BATCH INSERT) IN FIRESTORE:", { to: alertEmails, subject: alertSub });
          try {
            await addDoc(collection(db, "pending_alerts"), {
              class: selectedClass,
              studentNumber: String(studentNo),
              studentName: studentDisplayName,
              studentId: sId,
              reason: batchReason,
              comment: commentStr,
              moodScore: scoreNum,
              timestamp: serverTimestamp(),
              to: alertEmails,
              subject: alertSub,
              body: htmlBody,
              status: 'pending',
              sentAt: null
            });
            console.log("Batch Alert queued in Firestore successfully!");
          } catch (dbErr) {
            console.error("Failed to queue batch alert in Firestore:", dbErr);
          }
        }`;

if (content.includes(oldBatchAlertBlock)) {
  content = content.replace(oldBatchAlertBlock, newBatchAlertBlock);
}

// 6. Pass cachedAccessToken into TeacherDashboard
if (!content.includes('cachedAccessToken={cachedAccessToken}')) {
  content = content.replace(
    'tokenExpiryTime={tokenExpiryTime}',
    'tokenExpiryTime={tokenExpiryTime}\n                cachedAccessToken={cachedAccessToken}'
  );
}

// 7. Add Automated Daily Morning Report Dispatch Hook
const autoMorningHook = `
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

if (!content.includes('checkMorningDispatch')) {
  // Insert before return statement of App component
  content = content.replace(
    'return (',
    `${autoMorningHook}\n  return (`
  );
}

fs.writeFileSync(targetFile, content, 'utf8');
console.log('App.tsx updated successfully!');
