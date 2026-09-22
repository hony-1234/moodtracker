const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';
const { initializeApp } = require(path.join(basePath, 'node_modules/firebase/app'));
const { getFirestore, doc, getDoc } = require(path.join(basePath, 'node_modules/firebase/firestore'));

const firebaseConfig = {
  apiKey: "AIzaSyCeF5DcXx8MKxNAK9RWHKaP5dwiltROtYQ",
  authDomain: "schoolmoodsystem.firebaseapp.com",
  projectId: "schoolmoodsystem",
  storageBucket: "schoolmoodsystem.firebasestorage.app",
  messagingSenderId: "508492659912",
  appId: "1:508492659912:web:480225fdce49c77dd239fd"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Mock the Daily Report HTML generator
function buildDailyMorningReportHtml(report) {
  const urgencyBadge = (urgency) => {
    if (urgency === 'CRITICAL') {
      return '<span style="background-color: #FEE2E2; color: #991B1B; padding: 4px 8px; border-radius: 6px; font-weight: bold; font-size: 11px;">🚨 高危緊急</span>';
    }
    return '<span style="background-color: #FEF3C7; color: #92400E; padding: 4px 8px; border-radius: 6px; font-weight: bold; font-size: 11px;">⚠️ 持續關注</span>';
  };

  const studentRows = report.priorityStudents.map((st, idx) => `
    <tr style="border-bottom: 1px solid #E2E8F0; ${idx % 2 === 1 ? 'background-color: #F8FAFC;' : ''}">
      <td style="padding: 10px 12px; font-size: 12px; font-weight: bold; color: #1E293B;">${st.class} 班 (${st.studentNo}號)</td>
      <td style="padding: 10px 12px; font-size: 12px; font-weight: bold; color: #0F172A;">${st.chineseName} <span style="font-size: 10px; color: #64748B;">${st.englishName}</span></td>
      <td style="padding: 10px 12px; font-size: 12px;">${urgencyBadge(st.urgency)}</td>
      <td style="padding: 10px 12px; font-size: 11px; color: #334155; line-height: 1.4;">
        <strong>${st.reason}</strong>
        ${st.studentComment ? `<div style="margin-top: 4px; color: #64748B; font-style: italic;">「${st.studentComment}」</div>` : ''}
      </td>
      <td style="padding: 10px 12px; font-size: 11px; color: #4338CA; font-weight: 600;">${st.aiSuggestedAction}</td>
    </tr>
  `).join('');

  const gradeBars = report.gradeStats.map(g => `
    <div style="display: inline-block; width: 15%; min-width: 80px; text-align: center; margin: 4px; padding: 8px 4px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px;">
      <div style="font-size: 11px; font-weight: bold; color: #64748B;">${g.grade}</div>
      <div style="font-size: 15px; font-weight: 800; color: ${g.avgMood < 3.5 ? '#E11D48' : '#059669'}; margin: 2px 0;">${g.avgMood > 0 ? g.avgMood : '-'}</div>
      <div style="font-size: 10px; color: #94A3B8;">${g.totalSubmissions} 筆登記</div>
    </div>
  `).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>天主教善導小學 — 每日心靈健康晨報</title>
</head>
<body style="margin: 0; padding: 20px; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans TC', sans-serif;">

<div style="max-width: 720px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06); border: 1px solid #E2E8F0;">
  
  <!-- Header Banner -->
  <div style="background: linear-gradient(135deg, #1E1B4B 0%, #312E81 50%, #4338CA 100%); padding: 24px; color: #FFFFFF;">
    <div style="font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; color: #A5B4FC; font-weight: 800;">Good Counsel Catholic Primary School</div>
    <h1 style="margin: 8px 0 4px 0; font-size: 20px; font-weight: 900; color: #FFFFFF;">🌅 全校學生心靈健康與 4Rs 每日晨間情報 (範例)</h1>
    <div style="font-size: 12px; color: #C7D2FE;">
      報告日期：<strong>${report.reportDate}</strong> &nbsp;|&nbsp; 智能生成引擎：<strong>Gemini 2.5 Flash Spark</strong>
    </div>
  </div>

  <!-- Key Metrics Row -->
  <div style="padding: 16px 24px; background: #EEF2FF; border-bottom: 1px solid #E0E7FF; display: flex; flex-wrap: wrap; justify-content: space-between;">
    <div style="text-align: center; padding: 8px 12px;">
      <div style="font-size: 10px; font-weight: bold; color: #4338CA; text-transform: uppercase;">全校平均幸福感</div>
      <div style="font-size: 24px; font-weight: 900; color: #1E1B4B;">${report.overallSchoolAvgMood} <span style="font-size: 12px; color: #6366F1;">/ 5.0</span></div>
    </div>
    <div style="text-align: center; padding: 8px 12px;">
      <div style="font-size: 10px; font-weight: bold; color: #4338CA; text-transform: uppercase;">本日登記人數</div>
      <div style="font-size: 24px; font-weight: 900; color: #1E1B4B;">${report.totalSubmissions} <span style="font-size: 12px; color: #6366F1;">人次</span></div>
    </div>
    <div style="text-align: center; padding: 8px 12px;">
      <div style="font-size: 10px; font-weight: bold; color: #DC2626; text-transform: uppercase;">🚨 高危言論警示</div>
      <div style="font-size: 24px; font-weight: 900; color: #DC2626;">${report.highRiskCount} <span style="font-size: 12px; color: #F87171;">人</span></div>
    </div>
    <div style="text-align: center; padding: 8px 12px;">
      <div style="font-size: 10px; font-weight: bold; color: #D97706; text-transform: uppercase;">⚠️ 連續低分關注</div>
      <div style="font-size: 24px; font-weight: 900; color: #D97706;">${report.consecutiveLowCount} <span style="font-size: 12px; color: #FBBF24;">人</span></div>
    </div>
  </div>

  <!-- Executive Summary Card -->
  <div style="padding: 24px; border-bottom: 1px solid #F1F5F9;">
    <h3 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 900; color: #1E293B;">
      🤖 Gemini Spark 晨間校園心靈宏觀總評
    </h3>
    <div style="background-color: #F8FAFC; border-left: 4px solid #4F46E5; padding: 14px 16px; border-radius: 0 8px 8px 0; font-size: 13px; line-height: 1.6; color: #334155;">
      ${report.executiveSummary}
    </div>

    <!-- Observations & Interventions Grid -->
    <div style="margin-top: 16px;">
      <div style="background: #FAFAFA; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px 16px; margin-bottom: 12px;">
        <h4 style="margin: 0 0 8px 0; font-size: 12px; font-weight: 800; color: #0284C7;">📌 重點觀察指標 (Key Insights)</h4>
        <ul style="margin: 0; padding-left: 18px; font-size: 11.5px; color: #475569; line-height: 1.5;">
          ${report.keyObservations.map(o => `<li>${o}</li>`).join('')}
        </ul>
      </div>
      <div style="background: #FAFAFA; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px 16px;">
        <h4 style="margin: 0 0 8px 0; font-size: 12px; font-weight: 800; color: #16A34A;">🛡️ 今日輔導處置行動指引</h4>
        <ul style="margin: 0; padding-left: 18px; font-size: 11.5px; color: #475569; line-height: 1.5;">
          ${report.priorityInterventions.map(i => `<li>${i}</li>`).join('')}
        </ul>
      </div>
    </div>
  </div>

  <!-- Priority Care List -->
  <div style="padding: 24px; border-bottom: 1px solid #F1F5F9;">
    <h3 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 900; color: #1E293B;">
      🚨 今日優先關懷個案名冊 (${report.priorityStudents.length} 位同學)
    </h3>
    <div style="overflow-x: auto;">
      <table style="width: 100%; border-collapse: collapse; text-align: left;">
        <thead>
          <tr style="background: #F1F5F9; color: #475569; font-size: 11px; text-transform: uppercase;">
            <th style="padding: 8px 12px;">班別</th>
            <th style="padding: 8px 12px;">學生姓名</th>
            <th style="padding: 8px 12px;">狀態等級</th>
            <th style="padding: 8px 12px;">觸發原因與留言</th>
            <th style="padding: 8px 12px;">AI 輔導建議</th>
          </tr>
        </thead>
        <tbody>
          ${studentRows}
        </tbody>
      </table>
    </div>
  </div>

  <!-- Grade-Level Health Bar -->
  <div style="padding: 20px 24px; background: #FFFFFF; border-bottom: 1px solid #F1F5F9;">
    <h3 style="margin: 0 0 10px 0; font-size: 13px; font-weight: 800; color: #334155;">
      📊 各年級心靈活力概況 (P.1 ~ P.6)
    </h3>
    <div style="text-align: center;">
      ${gradeBars}
    </div>
  </div>

  <!-- Morning Assembly Quote -->
  <div style="padding: 20px 24px; background: #FFFBEB; border-bottom: 1px solid #FDE68A;">
    <div style="font-size: 11px; font-weight: 800; color: #B45309; text-transform: uppercase;">💡 今日早會廣播 / 班主任晨光關懷小錦囊</div>
    <div style="margin-top: 6px; font-size: 13px; font-weight: 600; color: #78350F; line-height: 1.5; font-style: italic;">
      「${report.morningAssemblyTip}」
    </div>
  </div>

  <!-- Footer -->
  <div style="padding: 16px 24px; background: #F8FAFC; text-align: center; color: #94A3B8; font-size: 11px;">
    天主教善導小學 Good Counsel Catholic Primary School • 學生身心靈健康全方位守護系統<br>
    此晨報由 Gemini Spark 智能系統每日清晨自動彙整發送。若有任何急迫狀況，請逕洽學校輔導組及社工室。
  </div>

</div>

</body>
</html>`;
}

async function testDispatchSampleDailyReport() {
  const docRef = doc(db, "system_settings", "sparkle_email_config");
  const snap = await getDoc(docRef);
  const webhookUrl = snap.data()?.webhookUrl;
  console.log("Loaded webhookUrl:", webhookUrl);

  const today = new Date().toISOString().split('T')[0];
  const sampleReport = {
    reportId: `sample_morning_report_${today}`,
    reportDate: `${today} (每日晨報範例展示)`,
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
    morningAssemblyTip: '親愛的同學們，早安！聖經教導我們：「你們要將一切憂慮卸給天主，因為祂必照顧你們。」在成長的路上，遇到困難與疲累是正常的，請記得身邊的老師與同學都隨時願意聆聽與陪伴你。今天就給身邊的好友一個溫暖的笑容吧！'
  };

  const html = buildDailyMorningReportHtml(sampleReport);
  console.log("HTML length:", html.length);

  console.log("Sending sample daily report to webhook...");
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      to: 'hony@mail.gccps.edu.hk',
      subject: `[晨報範例] 天主教善導小學 — 全校心靈健康與 4Rs 每日晨間情報 (Gemini Spark AI 智能生成範例)`,
      html: html,
      alertType: 'MORNING_REPORT'
    }),
    redirect: 'follow'
  });

  console.log("Response status:", res.status);
  const text = await res.text();
  console.log("Response body:", text);
}

testDispatchSampleDailyReport().then(() => process.exit(0)).catch(err => {
  console.error("Test failed:", err);
  process.exit(1);
});
