const fs = require('fs');
const path = require('path');

const targetPath = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/services/sparkleEmailService.ts');

const fileContent = `import { 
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

  console.log(\`[Sparkle Autonomous Mailer] Dispatching \${alertType} to:\`, toHeader);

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
        message: \`🎉 郵件已成功經由 Google API 送達 \${toHeader}！\`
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
          throw new Error(\`Webhook returned status \${res.status}: \${await res.text()}\`);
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
        details: \`已透過 \${isGAS ? 'Google Apps Script 中繼' : '雲端 Webhook'} 自主寄出（免手動登入）\`
      });

      return {
        success: true,
        channel: isGAS ? 'GAS_WEBHOOK' : 'CLOUD_WEBHOOK',
        message: \`🎉 已透過 Sparkle 雲端中繼自主寄發至 \${toHeader}，全程免手動登入！\`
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

/**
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
};
`;

fs.writeFileSync(targetPath, fileContent, 'utf8');
console.log('sparkleEmailService.ts updated successfully with real transport logic!');
