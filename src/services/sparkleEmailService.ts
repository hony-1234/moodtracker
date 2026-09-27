import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  orderBy, 
  limit, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { sendGmail } from '../firebase/services';
import { buildDailyMorningReportHtml, DailyMorningReport, AttentionCase } from './geminiSparkService';

export interface SparkleEmailConfig {
  enabled: boolean;
  recipients: string[];
  senderName: string;
  autoDispatch: boolean;
  webhookUrl?: string; // Google Apps Script Web App or custom Webhook URL
  lastDispatchedAt?: string;
}

export const DEFAULT_SPARKLE_CONFIG: SparkleEmailConfig = {
  enabled: true,
  recipients: [
    'counselor@mail.gccps.edu.hk',
    'social_worker@mail.gccps.edu.hk',
    'vice_principal@mail.gccps.edu.hk',
    'principal@mail.gccps.edu.hk'
  ],
  senderName: '天主教善導小學 Sparkle 智能心靈警報',
  autoDispatch: true,
  webhookUrl: ''
};

/**
 * Retrieve Sparkle Email Configuration from Firestore
 */
export const getSparkleEmailConfig = async (): Promise<SparkleEmailConfig> => {
  try {
    const docRef = doc(db, 'system_settings', 'sparkle_email_config');
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        enabled: data.enabled !== undefined ? data.enabled : DEFAULT_SPARKLE_CONFIG.enabled,
        recipients: Array.isArray(data.recipients) && data.recipients.length > 0 
          ? data.recipients 
          : DEFAULT_SPARKLE_CONFIG.recipients,
        senderName: data.senderName || DEFAULT_SPARKLE_CONFIG.senderName,
        autoDispatch: data.autoDispatch !== undefined ? data.autoDispatch : DEFAULT_SPARKLE_CONFIG.autoDispatch,
        webhookUrl: data.webhookUrl || '',
        lastDispatchedAt: data.lastDispatchedAt
      };
    }
  } catch (err) {
    console.warn('Failed to load sparkle_email_config from Firestore, using default:', err);
  }
  return DEFAULT_SPARKLE_CONFIG;
};

/**
 * Save Sparkle Email Configuration to Firestore
 */
export const saveSparkleEmailConfig = async (config: Partial<SparkleEmailConfig>): Promise<void> => {
  try {
    const docRef = doc(db, 'system_settings', 'sparkle_email_config');
    await setDoc(docRef, {
      ...config,
      updatedAt: serverTimestamp()
    }, { merge: true });
  } catch (err) {
    console.error('Failed to save sparkle_email_config:', err);
    throw err;
  }
};

export interface SparkleDispatchParams {
  to: string | string[];
  subject: string;
  htmlBody: string;
  plainText?: string;
  alertType?: 'CRITICAL_NLP' | 'CONSECUTIVE_LOW' | 'SEVERE_DROP' | 'MORNING_REPORT' | 'TEST';
  metadata?: any;
  gmailToken?: string | null;
}

export interface SparkleDispatchRecord {
  id?: string;
  timestamp: string;
  to: string[];
  subject: string;
  alertType: string;
  channel: 'GMAIL_DIRECT' | 'GAS_WEBHOOK' | 'CLOUD_WEBHOOK' | 'QUEUE_ONLY';
  status: 'DELIVERED' | 'FAILED' | 'QUEUED';
  details?: string;
}

/**
 * Record a dispatch event in Firestore for teacher audit review
 */
export const recordSparkleDispatch = async (record: Omit<SparkleDispatchRecord, 'id'>): Promise<void> => {
  try {
    await addDoc(collection(db, 'sparkle_dispatches'), {
      ...record,
      createdAt: serverTimestamp()
    });
  } catch (err) {
    console.warn('Failed to log dispatch to sparkle_dispatches collection:', err);
  }
};

/**
 * Fetch recent dispatch records for the admin dashboard
 */
export const getRecentSparkleDispatches = async (maxCount: number = 10): Promise<SparkleDispatchRecord[]> => {
  try {
    const q = query(collection(db, 'sparkle_dispatches'), orderBy('createdAt', 'desc'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map(d => {
      const data = d.data();
      return {
        id: d.id,
        timestamp: data.timestamp || (data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString('zh-HK') : new Date().toLocaleString('zh-HK')),
        to: Array.isArray(data.to) ? data.to : [data.to || ''],
        subject: data.subject || '',
        alertType: data.alertType || 'GENERAL',
        channel: data.channel || 'GAS_WEBHOOK',
        status: data.status || 'DELIVERED',
        details: data.details || ''
      };
    });
  } catch (err) {
    console.warn('Failed to fetch recent sparkle dispatches:', err);
    return [];
  }
};

export interface SparkleDispatchResult {
  success: boolean;
  channel: 'GMAIL_DIRECT' | 'GAS_WEBHOOK' | 'CLOUD_WEBHOOK' | 'QUEUE_ONLY';
  message: string;
  error?: string;
}

/**
 * Autonomous Email Dispatcher by Sparkle
 * Automatically chooses the best delivery route:
 * 1. Current Active Google Session / Token (Direct Gmail API)
 * 2. Google Apps Script Webhook Relay (100% Zero-Login for Google Workspace)
 * 3. Fallback queue in Firestore with clear status indication
 */
export const dispatchSparkleAlertEmail = async (params: SparkleDispatchParams): Promise<SparkleDispatchResult> => {
  const { to, subject, htmlBody, alertType = 'CRITICAL_NLP', metadata, gmailToken } = params;
  const config = await getSparkleEmailConfig();

  const recipientList = Array.isArray(to) 
    ? to 
    : to.split(',').map(s => s.trim()).filter(Boolean);

  const finalRecipients = recipientList.length > 0 
    ? recipientList 
    : config.recipients;

  const toHeader = finalRecipients.join(', ');

  console.log(`[Sparkle Autonomous Mailer] Dispatching ${alertType} to:`, toHeader);

  // Method 1: If an active Google token is available (from current teacher session or background refresh)
  if (gmailToken) {
    try {
      await sendGmail(gmailToken, toHeader, subject, htmlBody, true);
      console.log('[Sparkle Autonomous Mailer] Successfully delivered via Gmail API');
      await recordSparkleDispatch({
        timestamp: new Date().toLocaleString('zh-HK'),
        to: finalRecipients,
        subject,
        alertType,
        channel: 'GMAIL_DIRECT',
        status: 'DELIVERED',
        details: '經由 Google Gmail API 成功寄達收件匣'
      });
      return { 
        success: true, 
        channel: 'GMAIL_DIRECT',
        message: `🎉 郵件已成功經由 Google API 送達 ${toHeader}！`
      };
    } catch (err: any) {
      console.warn('[Sparkle Autonomous Mailer] Direct Gmail dispatch failed, checking Webhook relay:', err);
    }
  }

  // Method 2: If a Google Apps Script Web App or custom Webhook URL is configured
  if (config.webhookUrl && config.webhookUrl.trim().startsWith('http')) {
    const webhookEndpoint = config.webhookUrl.trim();
    try {
      console.log('[Sparkle Autonomous Mailer] Sending via Webhook Relay:', webhookEndpoint);

      const payload = JSON.stringify({
        to: finalRecipients,
        subject,
        html: htmlBody,
        htmlBody,
        alertType,
        metadata: metadata || {},
        source: 'GCCPS_SPARKLE_AUTONOMOUS_SYSTEM'
      });

      // For Google Apps Script Web Apps (script.google.com), standard CORS might redirect with 302.
      // Using 'no-cors' mode with text/plain ensures the browser transmits the payload reliably.
      const isGAS = webhookEndpoint.includes('script.google.com');

      if (isGAS) {
        await fetch(webhookEndpoint, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: payload
        });
      } else {
        const res = await fetch(webhookEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload
        });
        if (!res.ok) {
          throw new Error(`Webhook returned status ${res.status}: ${await res.text()}`);
        }
      }

      console.log('[Sparkle Autonomous Mailer] Successfully relayed through Webhook');
      await recordSparkleDispatch({
        timestamp: new Date().toLocaleString('zh-HK'),
        to: finalRecipients,
        subject,
        alertType,
        channel: isGAS ? 'GAS_WEBHOOK' : 'CLOUD_WEBHOOK',
        status: 'DELIVERED',
        details: `已透過 ${isGAS ? 'Google Apps Script 中繼' : '雲端 Webhook'} 自主寄出（免手動登入）`
      });

      return {
        success: true,
        channel: isGAS ? 'GAS_WEBHOOK' : 'CLOUD_WEBHOOK',
        message: alertType === 'MORNING_REPORT'
          ? `🎉 每日心靈健康晨報範例已成功透過雲端中繼寄達 ${toHeader}！請檢查收件匣查看精美的全校晨報排版。`
          : `🎉 已透過 Sparkle 雲端中繼自主寄發至 ${toHeader}，全程免手動登入！`
      };
    } catch (webhookErr: any) {
      console.warn('[Sparkle Autonomous Mailer] Webhook relay failed:', webhookErr);
    }
  }

  // Method 3: No real sender active (Saved to Firestore queue only)
  // Queue to Firestore so no alert data is ever lost
  try {
    await addDoc(collection(db, 'sparkle_cloud_mailbox'), {
      to: finalRecipients,
      subject,
      htmlBody,
      alertType,
      metadata: metadata || {},
      status: 'queued_pending_relay',
      deliveredAt: serverTimestamp(),
      agent: 'Gemini Spark 2.5 Flash Autonomous System'
    });

    await recordSparkleDispatch({
      timestamp: new Date().toLocaleString('zh-HK'),
      to: finalRecipients,
      subject,
      alertType,
      channel: 'QUEUE_ONLY',
      status: 'QUEUED',
      details: '警報已進入雲端隊列，等待配置實體發信通道 (Google Apps Script / Gmail)'
    });

    console.log('[Sparkle Autonomous Mailer] Queued to Firestore sparkle_cloud_mailbox (no active physical transport)');
    
    return { 
      success: false, 
      channel: 'QUEUE_ONLY', 
      message: '⚠️ 測試卡片已生成並存入 Sparkle 雲端隊列，但目前尚未配置實體郵件發送通道。請在下方設定「Google Apps Script 發信中繼」或登入 Google，信件即可真正送達您的收件匣！'
    };
  } catch (relayErr: any) {
    console.error('[Sparkle Autonomous Mailer] Failed to queue alert:', relayErr);
    return { 
      success: false, 
      channel: 'QUEUE_ONLY', 
      message: '❌ 處理郵件時發生錯誤: ' + (relayErr.message || String(relayErr)),
      error: relayErr.message 
    };
  }
};

if (typeof window !== 'undefined') {
  (window as any).dispatchSparkleAlertEmail = dispatchSparkleAlertEmail;
}

/**
 * Generate a rich, realistic sample of the Gemini Spark Daily Morning Executive Report
 */
export const getSampleDailyMorningReport = (): DailyMorningReport => {
  const today = new Date().toISOString().split('T')[0];
  
  const classList = [
    '1A','1B','1C',
    '2A','2B','2C','2D',
    '3A','3B','3C','3D',
    '4A','4B','4C','4D',
    '5A','5B','5C','5D',
    '6A','6B','6C','6D'
  ];

  const unsubmitted = ['1B', '3B', '5B'];

  const classStats = classList.map(cls => {
    const isUnsub = unsubmitted.includes(cls);
    const total = isUnsub ? 0 : Math.floor(Math.random() * 8) + 18;
    const avg = isUnsub ? 0 : parseFloat((Math.random() * 2.5 + 7.5).toFixed(1));
    const lowCount = isUnsub ? 0 : (Math.random() > 0.7 ? 1 : 0);
    return {
      class: cls,
      totalSubmissions: total,
      avgMood: avg,
      lowMoodCount: lowCount,
      status: isUnsub ? ('NOT_SUBMITTED' as const) : ('SUBMITTED' as const)
    };
  });

  const seriousCases = [
    {
      class: '6C',
      studentNo: '25',
      chineseName: '黃鈞惠',
      englishName: 'Wong Kwan Wai',
      studentId: 'gccps_6c_25',
      currentMood: 2,
      reason: '🕊️ 特殊身心/家庭重大事件通報 (喪親哀傷輔導重要個案)',
      urgency: 'CRITICAL' as const,
      comment: '💭 心裡有事想告訴老師爺爺死了，覺得很難過，一直想哭...',
      aiSuggestedAction: '高危緊急！請班主任與駐校社工於第一小息展開 1 對 1 溫暖面談，啟動喪親哀傷輔導支援。'
    },
    {
      class: '1A',
      studentNo: '08',
      chineseName: '林鈺瑶',
      englishName: 'Lam Yuk Yiu',
      studentId: 'gccps_1a_08',
      currentMood: 1,
      reason: '😭 自評極度難過焦慮 (1 / 10 分) 伴隨身體不適受傷',
      urgency: 'CRITICAL' as const,
      comment: '傷口流血，好痛',
      aiSuggestedAction: '請班主任或科任老師立即檢視學生傷口與健康狀況，必要時通知校務處或家長協助包紮處理。'
    }
  ];

  const consecutiveLowStudents = [
    {
      class: '4D',
      studentNo: '16',
      chineseName: '陳明浩',
      englishName: 'Chan Ming Ho',
      studentId: 'gccps_4d_16',
      streakCount: 3,
      scores: [2, 2, 1],
      dates: ['2026-09-11', '2026-09-14', '2026-09-15'],
      comments: ['測驗沒考好被媽媽罵', '很累睡不著', '不想上學'],
      urgency: 'CRITICAL' as const,
      reason: '連續 3 個上課日自評分數低於 3 分 (2分 → 2分 → 1分) [僅計上課日]',
      aiSuggestedAction: '學生已連續 3 個上課日自評低落 (< 3分)，建議輔導組與班主任排定今日深入晤談，並與家長建立良性溝通。'
    }
  ];

  const attentionCases: AttentionCase[] = [
    {
      class: '5A',
      studentNo: '12',
      chineseName: '張子朗',
      englishName: 'Cheung Tsz Long',
      studentId: 'gccps_5a_12',
      currentMood: 5,
      category: 'TALK_TO_TEACHER',
      categoryLabel: '💬 想找班主任傾訴',
      reason: '學生主動表達想找老師或班主任傾訴心事',
      comment: '老師，我可唔可以小息搵你傾偈？有些事想同你講。',
      aiSuggestedAction: '學生主動尋求師長傾訴，請班主任於小息或午膳預留 5-10 分鐘溫暖傾聽其心聲。'
    },
    {
      class: '6B',
      studentNo: '18',
      chineseName: '李穎欣',
      englishName: 'Lee Wing Yan',
      studentId: 'gccps_6b_18',
      currentMood: 4,
      category: 'STRESS',
      categoryLabel: '💛 學業/身心壓力',
      reason: '反映學業測驗/功課繁重或身心疲憊壓力',
      comment: '功課好多，壓力有d大，就快考試好驚考得唔好，尋晚瞓唔著好攰。',
      aiSuggestedAction: '建議班主任肯定學生努力，指導時間管理與睡眠放鬆技巧（4Rs Rest & Relaxation）。'
    },
    {
      class: '4C',
      studentNo: '05',
      chineseName: '陳心怡',
      englishName: 'Chan Sum Yi',
      studentId: 'gccps_4c_05',
      currentMood: 4,
      category: 'FRIENDSHIP',
      categoryLabel: '🤝 朋友/同儕相處',
      reason: '提及同儕摩擦、朋友爭執或孤單人際困惑',
      comment: '同最好嘅朋友嘈交，佢今日完全唔理我，冇人同我玩好孤單。',
      aiSuggestedAction: '同儕爭執影響情緒，班主任可於課間觀察兩人互動，適時扮演協調溝通橋樑。'
    },
    {
      class: '3A',
      studentNo: '22',
      chineseName: '劉浩天',
      englishName: 'Lau Ho Tin',
      studentId: 'gccps_3a_22',
      currentMood: 5,
      category: 'FAMILY',
      categoryLabel: '🏡 家庭/生活關懷',
      reason: '提及家庭糾紛、被責罵或想家生活瑣事',
      comment: '尋晚爸爸媽媽成日大聲嘈交鬧我，屋企好嘈好煩，好想媽媽抱我。',
      aiSuggestedAction: '學生受家庭氣氛困擾，請班主任於課餘予以安全感支持與關切，必要時留意後續表現。'
    }
  ];

  const priorityStudents = [
    ...seriousCases.map(sc => ({
      class: sc.class,
      studentNo: sc.studentNo,
      chineseName: sc.chineseName,
      englishName: sc.englishName,
      studentId: sc.studentId,
      currentMood: sc.currentMood,
      reason: sc.reason,
      urgency: sc.urgency,
      recentScores: [sc.currentMood],
      studentComment: sc.comment,
      aiSuggestedAction: sc.aiSuggestedAction
    })),
    ...consecutiveLowStudents.map(cl => ({
      class: cl.class,
      studentNo: cl.studentNo,
      chineseName: cl.chineseName,
      englishName: cl.englishName,
      studentId: cl.studentId,
      currentMood: cl.scores[cl.scores.length - 1],
      reason: cl.reason,
      urgency: cl.urgency,
      recentScores: cl.scores,
      studentComment: cl.comments[cl.comments.length - 1] || '',
      aiSuggestedAction: cl.aiSuggestedAction
    }))
  ];

  return {
    reportId: `sample_morning_report_${today}_${Date.now()}`,
    reportDate: `${today} (每日晨報完整版範例)`,
    generatedAt: new Date().toISOString(),
    totalSubmissions: 437,
    overallSchoolAvgMood: 8.4,
    highRiskCount: seriousCases.length,
    consecutiveLowCount: consecutiveLowStudents.length,
    attentionCount: attentionCases.length,
    gradeStats: [
      { grade: 'P.1', totalSubmissions: 68, avgMood: 8.8, lowMoodCount: 1 },
      { grade: 'P.2', totalSubmissions: 72, avgMood: 8.6, lowMoodCount: 0 },
      { grade: 'P.3', totalSubmissions: 70, avgMood: 8.5, lowMoodCount: 0 },
      { grade: 'P.4', totalSubmissions: 75, avgMood: 8.1, lowMoodCount: 1 },
      { grade: 'P.5', totalSubmissions: 76, avgMood: 8.2, lowMoodCount: 0 },
      { grade: 'P.6', totalSubmissions: 76, avgMood: 8.0, lowMoodCount: 1 }
    ],
    classStats,
    unsubmittedClasses: unsubmitted,
    consecutiveLowStudents,
    seriousCases,
    attentionCases,
    priorityStudents,
    executiveSummary: '今日全校整體心靈幸福指數維持在 8.4 分（滿分 10 分）之優良水位。初小年級（P.1-P.3）整體精神充沛，充滿校園活力；高小年級整體情緒穩定。全校共標記 2 名需即時關懷的當日嚴重個案、4 位需要關注/溫馨身心關懷同學（涵蓋學業壓力、同儕相處、家庭生活及想找老師傾訴），以及 1 名連續 3 個上課日自評低於 3 分同學，輔導團隊與班主任已啟動晨間分級關顧機制。',
    keyObservations: [
      '全校 23 個班級中已有 20 班完成今日簽到，尚有 1B, 3B, 5B 班待完成。',
      '標記出 6C 班黃同學之家庭重大喪親事件及 1A 班林同學受傷情況，已立即通報第一線教職員。',
      '標記出 4 位需要關注名冊同學：涵蓋壓力、同儕摩擦、家庭情緒及主動尋求班主任傾訴，供班主任進行小息溫暖陪伴。',
      '全校未通報重大集體情緒異常，整體校園心理防護網運作穩健有效。'
    ],
    priorityInterventions: [
      '請 6C 班主任與駐校社工於第一小息前完成對黃同學的哀傷陪伴與傾聽。',
      '請 1A 班主任檢視林同學傷口，並聯繫校務處與家長關心身心狀況。',
      '請 5A、6B、4C、3A 班主任於小息抽空向需要關注名冊的 4 位同學給予溫暖關懷與傾聽。',
      '請 1B、3B、5B 班主任於晨會時段提醒學生登入花園完成心靈簽到。'
    ],
    status: 'generated'
  };
};

/**
 * Send a realistic sample of the Gemini Spark Daily Morning Report using Sparkle Autonomous Mailer
 */
export const testSparkleAutonomousDispatch = async (targetEmail: string, token?: string | null): Promise<SparkleDispatchResult> => {
  const sampleReport = getSampleDailyMorningReport();
  const subject = `[晨報範例] 天主教善導小學 — 全校心靈健康與 4Rs 每日晨間情報 (Gemini Spark AI 智能生成範例)`;
  const htmlBody = buildDailyMorningReportHtml(sampleReport);

  return await dispatchSparkleAlertEmail({
    to: targetEmail,
    subject,
    htmlBody,
    alertType: 'MORNING_REPORT',
    metadata: { test: true, isSampleReport: true },
    gmailToken: token
  });
};
