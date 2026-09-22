const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';
const { initializeApp } = require(path.join(basePath, 'node_modules/firebase/app'));
const { getFirestore, doc, getDoc, updateDoc, setDoc } = require(path.join(basePath, 'node_modules/firebase/firestore'));
const https = require('https');

const firebaseConfig = {
  apiKey: 'AIzaSyCeF5DcXx8MKxNAK9RWHKaP5dwiltROtYQ',
  authDomain: 'schoolmoodsystem.firebaseapp.com',
  projectId: 'schoolmoodsystem'
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

function postWebhook(urlStr, payload) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const body = JSON.stringify(payload);
    const req = https.request(u, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body)
      }
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode === 302 && res.headers.location) {
          https.get(res.headers.location, redRes => {
            let redData = '';
            redRes.on('data', c => redData += c);
            redRes.on('end', () => resolve(redData));
          }).on('error', reject);
        } else {
          resolve(data);
        }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function sendTodayMorningReport() {
  const gSnap = await getDoc(doc(db, 'system_settings', 'gemini_config'));
  const config = gSnap.data();
  const sSnap = await getDoc(doc(db, 'system_settings', 'sparkle_email_config'));
  const sparkleConfig = sSnap.data();
  const repSnap = await getDoc(doc(db, 'daily_morning_reports', '2026-09-14'));
  const report = repSnap.data();

  const recipients = config.recipients || ['hony@mail.gccps.edu.hk'];

  const studentRows = report.priorityStudents.map(st => `
    <tr style="border-bottom: 1px solid #E2E8F0;">
      <td style="padding: 10px 12px; font-weight: bold; font-size: 12px;">${st.class} 班 (${st.studentNo}號)</td>
      <td style="padding: 10px 12px; font-weight: bold; font-size: 12px;">${st.chineseName} <span style="font-size: 10px; color: #64748B;">${st.englishName}</span></td>
      <td style="padding: 10px 12px;"><span style="background-color: #FEE2E2; color: #991B1B; padding: 4px 8px; border-radius: 6px; font-weight: bold; font-size: 11px;">🚨 突發關注</span></td>
      <td style="padding: 10px 12px; font-size: 11px;"><strong>${st.reason}</strong>${st.studentComment ? `<div style="margin-top: 4px; color: #64748B; font-style: italic;">「${st.studentComment}」</div>` : ''}</td>
      <td style="padding: 10px 12px; font-size: 11px; color: #4338CA; font-weight: 600;">${st.aiSuggestedAction}</td>
    </tr>
  `).join('');

  const gradeBars = report.gradeStats.map(g => `
    <div style="display: inline-block; width: 14%; min-width: 80px; text-align: center; margin: 4px; padding: 8px 4px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px;">
      <div style="font-size: 11px; font-weight: bold; color: #64748B;">${g.grade}</div>
      <div style="font-size: 15px; font-weight: 800; color: ${g.avgMood < 3.5 ? '#E11D48' : '#059669'}; margin: 2px 0;">${g.avgMood > 0 ? g.avgMood : '-'}</div>
      <div style="font-size: 10px; color: #94A3B8;">${g.totalSubmissions} 筆</div>
    </div>
  `).join('');

  const html = `
  <!DOCTYPE html>
  <html>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #F8FAFC; padding: 20px;">
    <div style="max-width: 680px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; overflow: hidden; border: 1px solid #E2E8F0;">
      <div style="background: linear-gradient(135deg, #312E81 0%, #4338CA 100%); padding: 24px; color: white;">
        <h2 style="margin: 0; font-size: 20px;">天主教善導小學 — 每日全校心靈健康晨報</h2>
        <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">日期: ${report.reportDate} • 由 Gemini Spark 智能系統晨間自動彙整</p>
      </div>

      <div style="padding: 16px 24px; background: #EEF2FF; border-bottom: 1px solid #E0E7FF; display: flex; justify-content: space-around;">
        <div style="text-align: center;"><div style="font-size: 10px; color: #4338CA;">全校平均</div><div style="font-size: 22px; font-weight: 900;">${report.overallSchoolAvgMood} / 5.0</div></div>
        <div style="text-align: center;"><div style="font-size: 10px; color: #4338CA;">填報人次</div><div style="font-size: 22px; font-weight: 900;">${report.totalSubmissions}</div></div>
        <div style="text-align: center;"><div style="font-size: 10px; color: #DC2626;">🚨 需關注學生</div><div style="font-size: 22px; font-weight: 900; color: #DC2626;">${report.highRiskCount} 人</div></div>
      </div>

      <div style="padding: 20px 24px;">
        <h3 style="margin-top: 0; font-size: 14px; color: #1E293B;">🤖 晨間校園心靈宏觀總評</h3>
        <p style="background: #F8FAFC; border-left: 4px solid #4F46E5; padding: 12px; font-size: 13px; line-height: 1.6; color: #334155;">
          ${report.executiveSummary}
        </p>

        <h3 style="font-size: 14px; color: #1E293B; margin-top: 20px;">🚨 今日優先關懷個案 (${report.priorityStudents.length} 位同學)</h3>
        <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 12px;">
          <thead><tr style="background: #F1F5F9; color: #475569;"><th style="padding: 8px;">班別</th><th style="padding: 8px;">姓名</th><th style="padding: 8px;">狀態</th><th style="padding: 8px;">原因</th><th style="padding: 8px;">AI建議</th></tr></thead>
          <tbody>${studentRows}</tbody>
        </table>

        <h3 style="font-size: 14px; color: #1E293B; margin-top: 20px;">📊 各年級概況</h3>
        <div style="text-align: center;">${gradeBars}</div>

        <div style="margin-top: 20px; padding: 14px; background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 8px;">
          <strong style="color: #B45309; font-size: 11px;">💡 今日早會廣播 / 晨光小錦囊：</strong>
          <div style="font-size: 12px; color: #78350F; margin-top: 4px;">「${report.morningAssemblyTip}」</div>
        </div>
      </div>
      <div style="padding: 12px; background: #F8FAFC; text-align: center; font-size: 11px; color: #94A3B8;">
        天主教善導小學 Good Counsel Catholic Primary School
      </div>
    </div>
  </body>
  </html>`;

  const subject = `[晨間情報] 天主教善導小學 — 全校心靈健康與 4Rs 每日晨報 (${report.reportDate})`;
  console.log('Dispatching via Webhook to:', recipients.join(', '));
  const res = await postWebhook(sparkleConfig.webhookUrl, {
    to: recipients,
    subject,
    html
  });
  console.log('Webhook response:', res);

  // Update status in Firestore
  await updateDoc(doc(db, 'daily_morning_reports', '2026-09-14'), {
    status: 'sent',
    sentAt: new Date().toISOString(),
    sentTo: recipients
  });

  // Record dispatch in sparkle_alert_dispatches
  const dispatchRef = doc(db, 'sparkle_alert_dispatches', `dispatch_${Date.now()}`);
  await setDoc(dispatchRef, {
    alertType: 'MORNING_REPORT',
    channel: 'GAS_WEBHOOK',
    createdAt: new Date().toISOString(),
    details: '已透過 Google Apps Script 成功自主補發今日晨報',
    status: 'DELIVERED',
    subject,
    timestamp: new Date().toLocaleString('zh-HK'),
    to: recipients
  });

  console.log('Successfully recorded dispatch in Firestore!');
}

sendTodayMorningReport()
  .then(() => {
    console.log('All done!');
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
