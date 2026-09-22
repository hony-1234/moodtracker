const fs = require('fs');
const path = require('path');

const servicePath = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/services/sparkleEmailService.ts');
let serviceContent = fs.readFileSync(servicePath, 'utf8');

// 1. Add import for buildDailyMorningReportHtml, DailyMorningReport
if (!serviceContent.includes('buildDailyMorningReportHtml')) {
  serviceContent = serviceContent.replace(
    "import { sendGmail } from '../firebase/services';",
    "import { sendGmail } from '../firebase/services';\nimport { buildDailyMorningReportHtml, DailyMorningReport } from './geminiSparkService';"
  );
}

// 2. Add sample report generator and update testSparkleAutonomousDispatch
const oldTestFunction = `/**
 * Send a quick test email using Sparkle Autonomous Mailer
 */
export const testSparkleAutonomousDispatch = async (targetEmail: string, token?: string | null): Promise<SparkleDispatchResult> => {
  const subject = \`[Sparkle 測試] 天主教善導小學 — Sparkle 智能自動郵件連通測試\`;
  const htmlBody = \`
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0;">
      <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 20px; border-bottom: 2px solid #8b5cf6; padding-bottom: 12px;">
        <span style="font-size: 28px;">✨</span>
        <div>
          <h2 style="margin: 0; color: #1e1b4b; font-size: 18px; font-weight: 800;">天主教善導小學 Sparkle 智能心靈警報系統</h2>
          <p style="margin: 2px 0 0 0; color: #64748b; font-size: 12px;">自動化郵件通道連通性測試報告</p>
        </div>
      </div>
      
      <div style="background: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 12px; padding: 16px; margin-bottom: 20px;">
        <p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 700; color: #5b21b6;">🎉 Sparkle 智能免登入自動發信通道已就緒！</p>
        <p style="margin: 0; font-size: 12px; color: #4c1d95; line-height: 1.6;">
          本測試郵件由 Gemini Sparkle 智能自主發信引擎自動生成並直接派送。日後全校任何學生出現高危字詞、連續低分或情緒急降時，系統皆會在此背景通道全自動、默默為全體主管與輔導團隊送達最新預警，<strong>無需教職員進行任何繁瑣的 Google 帳戶登入或手動刷新</strong>。
        </p>
      </div>

      <div style="font-size: 11px; color: #94a3b8; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 12px;">
        天主教善導小學 GCCPS • 學生全人發展與 4Rs 心靈成長計劃 • Sparkle AI Autonomous Engine
      </div>
    </div>
  \`;

  return await dispatchSparkleAlertEmail({
    to: targetEmail,
    subject,
    htmlBody,
    alertType: 'TEST',
    metadata: { test: true },
    gmailToken: token
  });
};`;

const newTestFunction = `/**
 * Generate a rich, realistic sample of the Gemini Spark Daily Morning Executive Report
 */
export const getSampleDailyMorningReport = (): DailyMorningReport => {
  const today = new Date().toISOString().split('T')[0];
  return {
    reportId: \`sample_morning_report_\${today}_\${Date.now()}\`,
    reportDate: \`\${today} (每日晨報範例展示)\`,
    generatedAt: new Date().toISOString(),
    totalSubmissions: 342,
    overallSchoolAvgMood: 4.1,
    highRiskCount: 1,
    consecutiveLowCount: 2,
    gradeStats: [
      { grade: 'P.1', totalSubmissions: 58, avgMood: 4.4, lowMoodCount: 1 },
      { grade: 'P.2', totalSubmissions: 56, avgMood: 4.3, lowMoodCount: 2 },
      { grade: 'P.3', totalSubmissions: 57, avgMood: 4.2, lowMoodCount: 1 },
      { grade: 'P.4', totalSubmissions: 60, avgMood: 3.9, lowMoodCount: 3 },
      { grade: 'P.5', totalSubmissions: 54, avgMood: 3.8, lowMoodCount: 4 },
      { grade: 'P.6', totalSubmissions: 57, avgMood: 3.7, lowMoodCount: 5 }
    ],
    priorityStudents: [
      {
        class: '5B',
        studentNo: '14',
        chineseName: '陳志軒',
        englishName: 'Chan Chi Hin',
        studentId: 'gccps_5b_14',
        currentMood: 1,
        reason: '🚨 觸發紅色高危言論警報 (偵測到絕望無助語意)',
        urgency: 'CRITICAL',
        recentScores: [3, 2, 1],
        studentComment: '功課壓力很大，覺得很累好想放棄，不知道找誰說...',
        aiSuggestedAction: '高危緊急個案！請班主任與駐校社工於今早晨讀時段優先進行 1 對 1 關心面談，評估情緒風險。'
      },
      {
        class: '3A',
        studentNo: '08',
        chineseName: '林巧兒',
        englishName: 'Lam Hiu Yee',
        studentId: 'gccps_3a_08',
        currentMood: 2,
        reason: '⚠️ 連續 3 天低落情緒 (Streak Alert)',
        urgency: 'ATTENTION',
        recentScores: [2, 2, 2],
        studentComment: '好朋友最近都不理我，自己一個人好孤單。',
        aiSuggestedAction: '建議科任及輔導組協助進行同儕人際融入引導，鼓勵參與常規午間 4Rs 歡樂手作坊。'
      },
      {
        class: '6C',
        studentNo: '21',
        chineseName: '黃子謙',
        englishName: 'Wong Tsz Him',
        studentId: 'gccps_6c_21',
        currentMood: 2,
        reason: '⚠️ 連續 3 天低落情緒 (升中呈分壓力)',
        urgency: 'ATTENTION',
        recentScores: [3, 2, 2],
        studentComment: '昨晚溫習英文到很晚，睡眠不足頭很痛。',
        aiSuggestedAction: '適時引導學習時間管理與睡眠調適，協同家長留意作息，避免過度疲倦。'
      }
    ],
    executiveSummary: '今日全校整體心靈幸福指數維持在 4.1 分之健康水位。初小年級（P.1-P.3）整體精神充沛，充滿校園活力；高小年級（P.4-P.6）因應呈分試與日常學業進度，部分學生呈現輕微疲勞與焦慮趨勢。全校共標記 1 名需高度關注的高危個案及 2 名連續低落同學，輔導團隊已啟動今日優先支援清單。',
    keyObservations: [
      '初小學童同儕氛圍融洽，早晨入校問候熱烈，展現高度正向情感連結。',
      '高小年級（特別是 P.5 及 P.6）對學業期待感受較高，部分同學留言反映睡眠時長略顯不足。',
      '全校未通報重大集體情緒異常，整體心理防護網運作穩健有效。'
    ],
    priorityInterventions: [
      '請 5B 班主任與駐校社工於第一小息前完成對陳同學的晨光關懷與陪伴聆聽。',
      '請 3A 及 6C 班主任在班級經營中多給予正向讚賞，促進良性同儕互動與減壓。',
      '班主任課時間提醒學生實踐 4Rs 中的「Rest 充足休息」，建立規律作息好習慣。'
    ],
    morningAssemblyTip: '親愛的同學們，早安！聖經教導我們：「你們要將一切憂慮卸給天主，因為祂必照顧你們。」在成長的路上，遇到困難與疲累是正常的，請記得身邊的老師與同學都隨時願意聆聽與陪伴你。今天就給身邊的好友一個溫暖的笑容吧！',
    status: 'generated'
  };
};

/**
 * Send a realistic sample of the Gemini Spark Daily Morning Report using Sparkle Autonomous Mailer
 */
export const testSparkleAutonomousDispatch = async (targetEmail: string, token?: string | null): Promise<SparkleDispatchResult> => {
  const sampleReport = getSampleDailyMorningReport();
  const subject = \`[晨報範例] 天主教善導小學 — 全校心靈健康與 4Rs 每日晨間情報 (Gemini Spark AI 智能生成範例)\`;
  const htmlBody = buildDailyMorningReportHtml(sampleReport);

  return await dispatchSparkleAlertEmail({
    to: targetEmail,
    subject,
    htmlBody,
    alertType: 'MORNING_REPORT',
    metadata: { test: true, isSampleReport: true },
    gmailToken: token
  });
};`;

const isCRLF = serviceContent.includes('\r\n');
let norm = serviceContent.replace(/\r\n/g, '\n');

if (norm.includes(oldTestFunction.replace(/\r\n/g, '\n'))) {
  norm = norm.replace(oldTestFunction.replace(/\r\n/g, '\n'), newTestFunction.replace(/\r\n/g, '\n'));
  serviceContent = isCRLF ? norm.replace(/\n/g, '\r\n') : norm;
  fs.writeFileSync(servicePath, serviceContent, 'utf8');
  console.log('Successfully updated sparkleEmailService.ts with sample daily report!');
} else {
  console.error('Failed to locate oldTestFunction in sparkleEmailService.ts');
}
