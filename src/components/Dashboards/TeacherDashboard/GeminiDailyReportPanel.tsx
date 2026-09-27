import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Send, 
  RefreshCw, 
  ShieldAlert, 
  Users, 
  Settings, 
  Mail, 
  Calendar, 
  CheckCircle, 
  AlertTriangle, 
  Eye, 
  EyeOff, 
  Key, 
  TrendingDown, 
  Clock, 
  FileText,
  X,
  HeartHandshake
} from 'lucide-react';
import { 
  DailyMorningReport, 
  AttentionCase,
  AttentionCategory,
  generateDailyMorningReport, 
  DEFAULT_GEMINI_CONFIG, 
  GeminiConfig, 
  getActiveGeminiApiKey, 
  buildDailyMorningReportHtml,
  STANDARD_SCHOOL_CLASSES,
  getTodayLocalStr
} from '../../../services/geminiSparkService';
import { 
  saveDailyReportToFirestore, 
  getDailyReportFromFirestore, 
  getRecentDailyReports, 
  saveGeminiConfig, 
  getGeminiConfig, 
  sendGmail, 
  refreshGmailAccessToken,
  fetchAllSchoolCompiledMoodReports,
  ScheduledReportSlot,
  markScheduledReportCompleted
} from '../../../firebase/services';
import { dispatchSparkleAlertEmail } from '../../../services/sparkleEmailService';

interface GeminiDailyReportPanelProps {
  reports: any[];
  gmailCredentials: any;
  cachedAccessToken?: string | null;
  onRefreshData?: () => void;
}

export const GeminiDailyReportPanel: React.FC<GeminiDailyReportPanelProps> = ({
  reports,
  gmailCredentials,
  cachedAccessToken,
  onRefreshData
}) => {
  const [currentReport, setCurrentReport] = useState<DailyMorningReport | null>(null);
  const [recentReports, setRecentReports] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [sendingEmail, setSendingEmail] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Slot state: 09:00 Morning Report vs 13:00 Afternoon Report
  const currentHour = new Date().getHours();
  const initialSlot: ScheduledReportSlot = currentHour >= 13 ? '13:00' : '09:00';
  const [selectedSlot, setSelectedSlot] = useState<ScheduledReportSlot>(initialSlot);
  const [slotStatusMap, setSlotStatusMap] = useState<{ '09:00'?: DailyMorningReport; '13:00'?: DailyMorningReport }>({});

  // Configuration state
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [apiKey, setApiKey] = useState<string>('');
  const [showKey, setShowKey] = useState<boolean>(false);
  const [recipientsText, setRecipientsText] = useState<string>('');
  const [autoSend, setAutoSend] = useState<boolean>(false);
  const [sendTime, setSendTime] = useState<string>('09:00');
  const [autoAfternoonSend, setAutoAfternoonSend] = useState<boolean>(false);
  const [afternoonSendTime, setAfternoonSendTime] = useState<string>('13:00');
  const [onlySchoolDays, setOnlySchoolDays] = useState<boolean>(true);
  const [showHtmlPreview, setShowHtmlPreview] = useState<boolean>(false);
  const [showPreviewModal, setShowPreviewModal] = useState<boolean>(false);
  const [isCompilingLive, setIsCompilingLive] = useState<boolean>(false);
  const [selectedAttentionFilter, setSelectedAttentionFilter] = useState<'ALL' | AttentionCategory>('ALL');

  const todayStr = getTodayLocalStr();

  // Load configuration and both slots reports on mount
  useEffect(() => {
    const initData = async () => {
      const savedConfig = await getGeminiConfig();
      if (savedConfig) {
        setApiKey(savedConfig.apiKey || getActiveGeminiApiKey());
        setRecipientsText(Array.isArray(savedConfig.recipients) ? savedConfig.recipients.join(', ') : DEFAULT_GEMINI_CONFIG.recipients.join(', '));
        setAutoSend(savedConfig.autoMorningSend !== undefined ? savedConfig.autoMorningSend : false);
        setSendTime(savedConfig.morningSendTime || '09:00');
        setAutoAfternoonSend(savedConfig.autoAfternoonSend !== undefined ? savedConfig.autoAfternoonSend : false);
        setAfternoonSendTime(savedConfig.afternoonSendTime || '13:00');
        setOnlySchoolDays(savedConfig.onlySchoolDays !== undefined ? savedConfig.onlySchoolDays : true);
      } else {
        setApiKey(getActiveGeminiApiKey());
        setRecipientsText(DEFAULT_GEMINI_CONFIG.recipients.join(', '));
      }

      // Check both slots in parallel
      const [doc09, doc13] = await Promise.all([
        getDailyReportFromFirestore(todayStr, '09:00'),
        getDailyReportFromFirestore(todayStr, '13:00')
      ]);

      const map: { '09:00'?: DailyMorningReport; '13:00'?: DailyMorningReport } = {};
      if (doc09) map['09:00'] = doc09 as DailyMorningReport;
      if (doc13) map['13:00'] = doc13 as DailyMorningReport;
      setSlotStatusMap(map);

      if (selectedSlot === '13:00' && map['13:00']) {
        setCurrentReport(map['13:00']);
      } else if (map['09:00']) {
        setCurrentReport(map['09:00']);
      } else if (map['13:00']) {
        setCurrentReport(map['13:00']);
      } else {
        // Fallback check legacy report without slot key
        const legacyDoc = await getDailyReportFromFirestore(todayStr);
        if (legacyDoc) {
          setCurrentReport(legacyDoc as DailyMorningReport);
        }
      }

      const recents = await getRecentDailyReports(7);
      setRecentReports(recents);
    };

    initData();
  }, [todayStr]);

  const handleSelectSlot = async (slot: ScheduledReportSlot) => {
    setSelectedSlot(slot);
    setLoading(true);
    try {
      const doc = await getDailyReportFromFirestore(todayStr, slot);
      if (doc) {
        setCurrentReport(doc as DailyMorningReport);
      } else {
        setCurrentReport(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    const recipientsList = recipientsText
      .split(',')
      .map(e => e.trim())
      .filter(e => e.length > 0 && e.includes('@'));

    const newConfig: GeminiConfig = {
      apiKey: apiKey.trim(),
      modelName: 'gemini-2.5-flash',
      autoMorningSend: autoSend,
      morningSendTime: sendTime,
      autoAfternoonSend: autoAfternoonSend,
      afternoonSendTime: afternoonSendTime,
      onlySchoolDays: onlySchoolDays,
      recipients: recipientsList.length > 0 ? recipientsList : DEFAULT_GEMINI_CONFIG.recipients
    };

    const ok = await saveGeminiConfig(newConfig);
    if (ok) {
      setStatusMessage({ text: '✅ Gemini Spark 配置與 09:00 / 13:00 排程收件名單已成功儲存至雲端！', type: 'success' });
      setTimeout(() => setStatusMessage(null), 4000);
      setShowSettings(false);
    } else {
      setStatusMessage({ text: '❌ 儲存配置失敗，請檢查權限或網絡連線。', type: 'error' });
    }
  };

  const handleGenerateReport = async () => {
    setLoading(true);
    const slotTitle = selectedSlot === '13:00' ? '13:00 午後追蹤報告' : '09:00 晨間情報';
    setStatusMessage({ text: `🤖 Gemini Spark 正在進行全校 23 班最新即時數據匯總與 4Rs 分析 (${slotTitle})...`, type: 'info' });

    try {
      // Direct whole-school compilation across all 23 classes
      const compiled = await fetchAllSchoolCompiledMoodReports();
      if (!compiled || compiled.length === 0) {
        throw new Error('未能從雲端讀取全校學生紀錄，請檢查網絡連線或稍後再試。');
      }

      const generated = await generateDailyMorningReport(compiled, todayStr, selectedSlot);
      const isAlreadySent = currentReport?.status === 'sent' || slotStatusMap[selectedSlot]?.status === 'sent';
      const toSave: DailyMorningReport = {
        ...generated,
        status: isAlreadySent ? 'sent' : 'generated',
        sentAt: isAlreadySent ? (currentReport?.sentAt || slotStatusMap[selectedSlot]?.sentAt) : undefined,
        sentTo: isAlreadySent ? (currentReport?.sentTo || slotStatusMap[selectedSlot]?.sentTo) : undefined
      };
      setCurrentReport(toSave);
      await saveDailyReportToFirestore(toSave, selectedSlot);

      setSlotStatusMap(prev => ({
        ...prev,
        [selectedSlot]: toSave
      }));

      setStatusMessage({ text: `🎉 ${slotTitle}已由 Gemini Spark 順利生成！共匯總 ${generated.totalSubmissions} 筆最新學生紀錄（未發送郵件）。`, type: 'success' });
      setTimeout(() => setStatusMessage(null), 5000);

      const recents = await getRecentDailyReports(7);
      setRecentReports(recents);
    } catch (err: any) {
      console.error('Report generation error:', err);
      setStatusMessage({ text: `❌ 生成報告時發生錯誤: ${err.message || String(err)}`, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handlePreviewReport = async (forceRefresh: boolean = false) => {
    // If report already exists and not forcing refresh, immediately open modal
    if (currentReport && !forceRefresh) {
      setShowPreviewModal(true);
      return;
    }

    setIsCompilingLive(true);
    const slotTitle = selectedSlot === '13:00' ? '13:00 午後追蹤報告' : '09:00 晨間情報';
    setStatusMessage({ text: `🔍 正在匯總全校 23 班最新學生數據並生成預覽 (${slotTitle})...`, type: 'info' });

    try {
      const compiled = await fetchAllSchoolCompiledMoodReports();
      if (!compiled || compiled.length === 0) {
        throw new Error('未能從雲端讀取全校學生紀錄，請檢查網絡連線或稍後再試。');
      }
      const generated = await generateDailyMorningReport(compiled, todayStr, selectedSlot);
      const isAlreadySent = currentReport?.status === 'sent' || slotStatusMap[selectedSlot]?.status === 'sent';
      const previewReport: DailyMorningReport = {
        ...generated,
        status: isAlreadySent ? 'sent' : 'generated',
        sentAt: isAlreadySent ? (currentReport?.sentAt || slotStatusMap[selectedSlot]?.sentAt) : undefined,
        sentTo: isAlreadySent ? (currentReport?.sentTo || slotStatusMap[selectedSlot]?.sentTo) : undefined
      };

      setCurrentReport(previewReport);
      setSlotStatusMap(prev => ({ ...prev, [selectedSlot]: previewReport }));
      await saveDailyReportToFirestore(previewReport, selectedSlot);
      setShowPreviewModal(true);

      setStatusMessage({ 
        text: `✅ 數據匯總完成！已更新全校 ${generated.totalSubmissions} 筆最新提交至預覽（未發送郵件）。`, 
        type: 'success' 
      });
      setTimeout(() => setStatusMessage(null), 5000);

      const recents = await getRecentDailyReports(7);
      setRecentReports(recents);
    } catch (err: any) {
      console.error('Preview report error:', err);
      setStatusMessage({ text: `❌ 匯總預覽失敗: ${err.message || String(err)}`, type: 'error' });
    } finally {
      setIsCompilingLive(false);
    }
  };

  const handleManualSendReport = async () => {
    const recipientsList = recipientsText
      .split(',')
      .map(e => e.trim())
      .filter(e => e.length > 0 && e.includes('@'));

    if (recipientsList.length === 0) {
      setStatusMessage({ text: '請在排程設定中填寫至少一個有效的收件教職員電郵。', type: 'error' });
      setShowSettings(true);
      return;
    }

    const slotLabel = selectedSlot === '13:00' ? '13:00 午後追蹤報告' : '09:00 晨間情報';
    const confirmed = window.confirm(
      `確定要立即「手動發送」全校 ${slotLabel} 嗎？\n\n系統將自動聚合全校最新學生提交數據並寄送給：\n${recipientsList.join('\n')}`
    );
    if (!confirmed) return;

    setSendingEmail(true);
    setStatusMessage({ 
      text: `🚀 正在聚合全校最新數據並派發 ${slotLabel}...`, 
      type: 'info' 
    });

    try {
      // 1. Guarantee 100% current live data across all 23 classes
      const compiled = await fetchAllSchoolCompiledMoodReports();
      if (!compiled || compiled.length === 0) {
        throw new Error('未能從雲端讀取全校學生紀錄，請檢查網絡連線或稍後再試。');
      }
      const generated = await generateDailyMorningReport(compiled, todayStr, selectedSlot);

      // 2. Token refresh if Gmail OAuth configured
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

      // 3. Build email and dispatch
      const emailHtml = buildDailyMorningReportHtml(generated);
      const isAfternoon = selectedSlot === '13:00';
      const subject = isAfternoon
        ? `[午後追蹤] 天主教善導小學 — 全校心靈健康與 4Rs 每日午後追蹤報告 (13:00 全校數據匯總) (${generated.reportDate})`
        : `[晨間情報] 天主教善導小學 — 全校心靈健康與 4Rs 每日晨報 (09:00 全校數據匯總) (${generated.reportDate})`;

      const dispatchRes = await dispatchSparkleAlertEmail({
        to: recipientsList.join(', '),
        subject,
        htmlBody: emailHtml,
        alertType: 'MORNING_REPORT',
        metadata: { reportId: generated.reportId, slot: selectedSlot },
        gmailToken: token
      });

      if (!dispatchRes.success && dispatchRes.error) {
        throw new Error(dispatchRes.error);
      }

      // 4. Update and persist sent status in daily_morning_reports
      const updatedReport: DailyMorningReport = {
        ...generated,
        reportSlot: selectedSlot,
        status: 'sent',
        sentTo: recipientsList,
        sentAt: new Date().toISOString()
      };
      setCurrentReport(updatedReport);
      await saveDailyReportToFirestore(updatedReport, selectedSlot);

      // 5. Mark scheduled atomic distributed lock as completed so automated timer never re-sends a duplicate email
      await markScheduledReportCompleted(
        todayStr,
        selectedSlot,
        generated.reportId,
        recipientsList
      );

      setSlotStatusMap(prev => ({
        ...prev,
        [selectedSlot]: updatedReport
      }));

      const recents = await getRecentDailyReports(7);
      setRecentReports(recents);

      setStatusMessage({ 
        text: `🎉 手動發送成功！已將全校 ${generated.totalSubmissions} 位同學之最新數據匯總報告送達 ${recipientsList.length} 位重要教職員信箱！`, 
        type: 'success' 
      });
      setTimeout(() => setStatusMessage(null), 6000);
      setShowPreviewModal(false);
    } catch (err: any) {
      console.error('Manual email dispatch error:', err);
      setStatusMessage({ text: `❌ 手動發送報告失敗: ${err.message || String(err)}`, type: 'error' });
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 font-sans">
      
      {/* Top Banner & Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-200">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                Gemini Spark 心靈日報與智能監控中心
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Gemini 2.5 Flash
                </span>
              </h2>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">
                全校 {STANDARD_SCHOOL_CLASSES.length} 班數據匯總 • NLP 高危即時預警 • 09:00 晨間與 13:00 午後定時自動匯總寄發
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Preview Report Button */}
          <button
            onClick={() => handlePreviewReport(false)}
            disabled={isCompilingLive}
            className="px-3.5 py-2 text-xs font-black text-indigo-700 bg-indigo-50 hover:bg-indigo-100 active:scale-95 disabled:opacity-50 border border-indigo-200 rounded-xl transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer"
            title="預覽今日全校報告與郵件外觀"
          >
            <Eye className="w-4 h-4 text-indigo-600" />
            <span>{isCompilingLive ? '匯總中...' : '🔍 預覽報告'}</span>
          </button>

          {/* Send Report Manually Button */}
          <button
            onClick={handleManualSendReport}
            disabled={sendingEmail || isCompilingLive}
            className="px-4 py-2 text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:opacity-50 rounded-xl transition-all shadow-md shadow-emerald-200 flex items-center gap-1.5 cursor-pointer"
            title="以全校最新即時數據手動寄送報告"
          >
            <Send className="w-4 h-4" />
            <span>{sendingEmail ? '發送中...' : `📧 手動發送報告 (${selectedSlot === '13:00' ? '13:00' : '09:00'})`}</span>
          </button>

          {/* Re-compile Live Data Button */}
          <button
            onClick={() => handlePreviewReport(true)}
            disabled={loading || isCompilingLive}
            className="px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 disabled:opacity-50 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
            title="重新從全校 23 班獲取最新學生提交數據"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-600 ${isCompilingLive ? 'animate-spin' : ''}`} />
            <span>重新匯總</span>
          </button>

          {/* Settings Toggle */}
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-600" />
            <span>{showSettings ? '收起設定' : '排程與名單'}</span>
          </button>
        </div>
      </div>

      {/* Slot Switcher: 09:00 Morning Report vs 13:00 Afternoon Report */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 p-2.5 rounded-2xl">
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleSelectSlot('09:00')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
              selectedSlot === '09:00'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <span>🌅 09:00 晨間情報</span>
            {slotStatusMap['09:00']?.status === 'sent' && (
              <span className="text-[10px] bg-emerald-500 text-white px-2 py-0.5 rounded-full font-bold">已寄出</span>
            )}
            {slotStatusMap['09:00'] && slotStatusMap['09:00']?.status !== 'sent' && (
              <span className="text-[10px] bg-indigo-400 text-white px-2 py-0.5 rounded-full font-bold">已生成</span>
            )}
            {!slotStatusMap['09:00'] && (
              <span className="text-[10px] bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full font-bold">未生成</span>
            )}
          </button>

          <button
            onClick={() => handleSelectSlot('13:00')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
              selectedSlot === '13:00'
                ? 'bg-teal-700 text-white shadow-md shadow-teal-100'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <span>☀️ 13:00 午後追蹤</span>
            {slotStatusMap['13:00']?.status === 'sent' && (
              <span className="text-[10px] bg-emerald-500 text-white px-2 py-0.5 rounded-full font-bold">已寄出</span>
            )}
            {slotStatusMap['13:00'] && slotStatusMap['13:00']?.status !== 'sent' && (
              <span className="text-[10px] bg-teal-500 text-white px-2 py-0.5 rounded-full font-bold">已生成</span>
            )}
            {!slotStatusMap['13:00'] && (
              <span className="text-[10px] bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full font-bold">未生成</span>
            )}
          </button>
        </div>

        <div className="text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200 font-bold flex items-center gap-2">
          <span>⚠️ 定時自動郵件報告功能已暫時停用（如需發送請點擊上方「📧 手動發送報告」）</span>
        </div>
      </div>

      {/* Status Notice */}
      {statusMessage && (
        <div className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-bold transition-all animate-in fade-in duration-200 ${
          statusMessage.type === 'success' 
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
            : statusMessage.type === 'error'
            ? 'bg-rose-50 text-rose-800 border border-rose-200'
            : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
        }`}>
          {statusMessage.type === 'success' ? <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Settings Panel (Collapsible) */}
      {showSettings && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-5 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
              <Key className="w-4 h-4 text-indigo-600" />
              Gemini Spark 智能服務與晨報寄發名單設定
            </h3>
            <span className="text-[11px] font-bold text-slate-500">雲端即時同步</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-700 flex items-center justify-between">
                <span>Gemini API Key (Google AI Studio)</span>
                <span className="text-[10px] text-indigo-600 font-semibold">支援 gemini-2.5-flash</span>
              </label>
              <div className="relative flex items-center">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="輸入 AIzaSy... 開頭之 API 金鑰"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 pr-10 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                可隨時在學校 Google Cloud 或 Google AI Studio 申請專屬金鑰，更新後自動加密儲存。
              </p>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-extrabold text-slate-700 flex items-center justify-between">
                <span>每日定時自動排程發送 (09:00 晨間 & 13:00 午後)</span>
                <span className="text-[10px] text-amber-700 font-bold bg-amber-100 px-2 py-0.5 rounded border border-amber-200">功能已暫時停用</span>
              </label>

              {/* Temporary Disabled Notice */}
              <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>背景自動定時發信已暫時關閉</span>
                </div>
                <p className="text-[11px] text-amber-800 leading-relaxed font-medium">
                  因應排程發送需調整優化，系統已暫時停用背景自動定時發送機制，避免異常發信。全校匯總晨報與午後追蹤報告仍可隨時點擊上方「<span className="font-bold underline">📧 手動發送報告</span>」進行即時彙整與手動發信。
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-indigo-600" />
              重要教職員收件名冊 (Important Personnel Email List)
            </label>
            <input
              type="text"
              value={recipientsText}
              onChange={(e) => setRecipientsText(e.target.value)}
              placeholder="例如: principal@mail.gccps.edu.hk, counselor@mail.gccps.edu.hk, social_worker@mail.gccps.edu.hk"
              className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <p className="text-[11px] text-slate-400">
              請輸入接收每日晨報的主管與專業人員信箱（校長、副校長、輔導主任、社工等，多筆請用逗號分開）。
            </p>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleSaveSettings}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm"
            >
              儲存設定並套用
            </button>
          </div>
        </div>
      )}

      {/* Main Content: Current Report View */}
      {currentReport ? (
        <div className="space-y-6">

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-4 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider">全校平均幸福感</span>
              <div className="text-2xl sm:text-3xl font-black text-indigo-950 mt-1 flex items-baseline gap-1">
                {currentReport.overallSchoolAvgMood}
                <span className="text-xs font-bold text-indigo-500">/ 10.0 分</span>
              </div>
              <span className="text-[10.5px] text-indigo-600 font-semibold mt-1">
                {currentReport.overallSchoolAvgMood >= 7.5 ? '🌟 校園整體心靈高昂陽光' : '需加強 4Rs 調適'}
              </span>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">今日填報總數</span>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1 flex items-baseline gap-1">
                {currentReport.totalSubmissions}
                <span className="text-xs font-bold text-slate-400">人次</span>
              </div>
              <span className="text-[10.5px] text-slate-500 font-semibold mt-1">涵蓋 {STANDARD_SCHOOL_CLASSES.length} 班跨學制學生</span>
            </div>

            <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                未提交班級
              </span>
              <div className="text-2xl sm:text-3xl font-black text-amber-950 mt-1 flex items-baseline gap-1">
                {(currentReport.unsubmittedClasses || []).length}
                <span className="text-xs font-bold text-amber-600">/ {STANDARD_SCHOOL_CLASSES.length} 班</span>
              </div>
              <span className="text-[10.5px] text-amber-700 font-bold mt-1">
                {(currentReport.unsubmittedClasses || []).length === 0 ? '🎉 100% 全數完成' : '需班主任提醒登入'}
              </span>
            </div>

            <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-4 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                🚨 今日嚴重個案
              </span>
              <div className="text-2xl sm:text-3xl font-black text-rose-900 mt-1 flex items-baseline gap-1">
                {(currentReport.seriousCases ? currentReport.seriousCases.length : currentReport.highRiskCount)}
                <span className="text-xs font-bold text-rose-500">位同學</span>
              </div>
              <span className="text-[10.5px] text-rose-600 font-bold mt-1">傷痛/家庭/危機即時介入</span>
            </div>

            <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1">
                <HeartHandshake className="w-3.5 h-3.5 text-amber-600" />
                💛 溫馨身心關懷
              </span>
              <div className="text-2xl sm:text-3xl font-black text-amber-950 mt-1 flex items-baseline gap-1">
                {(currentReport.attentionCases ? currentReport.attentionCases.length : currentReport.attentionCount || 0)}
                <span className="text-xs font-bold text-amber-600">位同學</span>
              </div>
              <span className="text-[10.5px] text-amber-700 font-bold mt-1">壓力/朋友/家庭/想找老師</span>
            </div>

            <div className="bg-orange-50/70 border border-orange-200 rounded-2xl p-4 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-orange-800 uppercase tracking-wider flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5 text-orange-600" />
                ⚠️ 連續 3 天 ≤ 3分
              </span>
              <div className="text-2xl sm:text-3xl font-black text-orange-950 mt-1 flex items-baseline gap-1">
                {(currentReport.consecutiveLowStudents ? currentReport.consecutiveLowStudents.length : currentReport.consecutiveLowCount)}
                <span className="text-xs font-bold text-orange-600">位同學</span>
              </div>
              <span className="text-[10.5px] text-orange-700 font-bold mt-1">僅計上課日 Streak</span>
            </div>
          </div>

          {/* Unsubmitted Classes Alert Banner */}
          {(currentReport.unsubmittedClasses || []).length > 0 ? (
            <div className="bg-amber-50/90 border-2 border-amber-300 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-amber-500 text-white rounded text-[10.5px] font-black uppercase">注意</span>
                  <h4 className="text-sm font-black text-amber-950">
                    今日尚未提交心情登記班級（共 {(currentReport.unsubmittedClasses || []).length} 班）
                  </h4>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {(currentReport.unsubmittedClasses || []).map(cls => (
                    <span key={cls} className="px-3 py-1 bg-white border border-amber-300 rounded-xl text-xs font-black text-amber-900 shadow-xs">
                      🏫 {cls} 班
                    </span>
                  ))}
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-xs font-bold text-amber-800 bg-amber-100 px-3 py-1.5 rounded-xl border border-amber-200">
                  全校提交率：{(((STANDARD_SCHOOL_CLASSES.length - (currentReport.unsubmittedClasses || []).length) / STANDARD_SCHOOL_CLASSES.length) * 100).toFixed(0)}% ({STANDARD_SCHOOL_CLASSES.length}班中完成 {STANDARD_SCHOOL_CLASSES.length - (currentReport.unsubmittedClasses || []).length} 班)
                </span>
                <p className="text-[10.5px] text-amber-700 mt-1">請上述各班班主任提醒學生完成心靈簽到</p>
              </div>
            </div>
          ) : (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between text-emerald-900 text-xs font-bold shadow-xs">
              <div className="flex items-center gap-2.5">
                <CheckCircle className="w-5 h-5 text-emerald-600" />
                <span>🎉 太棒了！全校 {STANDARD_SCHOOL_CLASSES.length} 個班級（1A 至 6D）今日已 100% 全員完成心情簽到！</span>
              </div>
              <span className="text-[11px] bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-lg">{STANDARD_SCHOOL_CLASSES.length} / {STANDARD_SCHOOL_CLASSES.length} 班全齊</span>
            </div>
          )}

          {/* Section 1: Serious Cases of the Day */}
          <div className="border-2 border-rose-200 rounded-2xl overflow-hidden shadow-xs bg-white">
            <div className="bg-rose-50 px-5 py-3.5 border-b border-rose-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                <h3 className="text-sm font-black text-rose-950">
                  🚨 第一部分：今日嚴重個案清單 (Serious Cases of the Day)
                </h3>
              </div>
              <span className="px-2.5 py-1 bg-rose-600 text-white text-[11px] font-black rounded-lg">
                {(currentReport.seriousCases || []).length} 位同學
              </span>
            </div>

            {(!currentReport.seriousCases || currentReport.seriousCases.length === 0) ? (
              <div className="p-6 text-center text-emerald-700 bg-emerald-50/40 text-xs font-bold">
                🎉 今日無觸發重大危機字眼（如喪親、自傷、嚴重創傷受傷）之個案，全校學生情緒維持平穩安全。
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-rose-50/70 text-rose-900 font-extrabold uppercase text-[10.5px]">
                      <th className="px-4 py-2.5">班級 / 座號</th>
                      <th className="px-4 py-2.5">學生姓名</th>
                      <th className="px-4 py-2.5 text-center">今日分數</th>
                      <th className="px-4 py-2.5">觸發危險言論與留言原文</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rose-100 font-sans">
                    {currentReport.seriousCases.map((st, idx) => (
                      <tr key={idx} className="hover:bg-rose-50/40 transition-colors bg-rose-50/20">
                        <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                          {st.class} 班 ({st.studentNo}號)
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                          {st.chineseName}
                          {st.englishName && <span className="block text-[10px] text-slate-400 font-normal">{st.englishName}</span>}
                          {st.studentId && <span className="block text-[9.5px] text-slate-400 font-mono">學號: {st.studentId}</span>}
                        </td>
                        <td className="px-4 py-3 text-center whitespace-nowrap">
                          <span className="px-2.5 py-1 bg-rose-600 text-white font-black rounded-lg text-xs">
                            {st.currentMood} / 10 分
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          <div className="font-bold text-[11.5px] text-rose-900">{st.reason}</div>
                          {st.comment && (
                            <div className="text-[11.5px] text-rose-800 font-semibold italic mt-1.5 bg-white p-2.5 rounded-lg border border-rose-200">
                              💭 「{st.comment}」
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section 2: Students Requiring Attention (Stress, Friendship, Family, Talk to Teacher) */}
          {(() => {
            const allAttention = currentReport.attentionCases || [];
            const countTalk = allAttention.filter(c => c.category === 'TALK_TO_TEACHER').length;
            const countStress = allAttention.filter(c => c.category === 'STRESS').length;
            const countFriendship = allAttention.filter(c => c.category === 'FRIENDSHIP').length;
            const countFamily = allAttention.filter(c => c.category === 'FAMILY').length;

            const filteredCases = selectedAttentionFilter === 'ALL'
              ? allAttention
              : allAttention.filter(c => c.category === selectedAttentionFilter);

            const getCategoryBadge = (category: AttentionCategory) => {
              switch (category) {
                case 'TALK_TO_TEACHER':
                  return {
                    label: '💬 想找班主任傾訴',
                    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
                    dotClass: 'bg-emerald-500'
                  };
                case 'STRESS':
                  return {
                    label: '💛 學業/身心壓力',
                    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
                    dotClass: 'bg-amber-500'
                  };
                case 'FRIENDSHIP':
                  return {
                    label: '🤝 朋友/同儕相處',
                    badgeClass: 'bg-sky-100 text-sky-800 border-sky-300',
                    dotClass: 'bg-sky-500'
                  };
                case 'FAMILY':
                  return {
                    label: '🏡 家庭/生活關懷',
                    badgeClass: 'bg-purple-100 text-purple-800 border-purple-300',
                    dotClass: 'bg-purple-500'
                  };
                default:
                  return {
                    label: '💛 溫馨身心關懷',
                    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
                    dotClass: 'bg-slate-500'
                  };
              }
            };

            return (
              <div className="border-2 border-amber-300 rounded-2xl overflow-hidden shadow-xs bg-white">
                <div className="bg-gradient-to-r from-amber-50 via-amber-100/60 to-amber-50 px-5 py-4 border-b border-amber-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <HeartHandshake className="w-5 h-5 text-amber-600" />
                        <h3 className="text-sm font-black text-amber-950">
                          💛 第二部分：今日需要關注／溫馨身心與人際關懷名冊 (Students Requiring Attention)
                        </h3>
                      </div>
                      <p className="text-[11px] text-amber-800 mt-1 font-medium">
                        篩選學生留言提及<strong>學業/身心壓力 (Stress)</strong>、<strong>同儕朋友 (Friendship)</strong>、<strong>家庭生活 (Family)</strong> 或<strong>想找班主任傾訴 (Want to talk to teacher)</strong> 之個案（供班主任小息溫暖陪伴，非緊急高危）。
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-3 py-1 bg-amber-500 text-white text-xs font-black rounded-xl shadow-xs">
                        共 {allAttention.length} 位同學
                      </span>
                    </div>
                  </div>

                  {/* Filter Pills */}
                  {allAttention.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-3 border-t border-amber-200/60">
                      <span className="text-[11px] font-bold text-amber-900 mr-1">篩選分類：</span>
                      <button
                        onClick={() => setSelectedAttentionFilter('ALL')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          selectedAttentionFilter === 'ALL'
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'bg-white text-amber-900 hover:bg-amber-100/80 border border-amber-200'
                        }`}
                      >
                        全部 ({allAttention.length})
                      </button>
                      <button
                        onClick={() => setSelectedAttentionFilter('TALK_TO_TEACHER')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          selectedAttentionFilter === 'TALK_TO_TEACHER'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-white text-emerald-900 hover:bg-emerald-50 border border-emerald-200'
                        }`}
                      >
                        💬 想找班主任傾訴 ({countTalk})
                      </button>
                      <button
                        onClick={() => setSelectedAttentionFilter('STRESS')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          selectedAttentionFilter === 'STRESS'
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'bg-white text-amber-900 hover:bg-amber-50 border border-amber-200'
                        }`}
                      >
                        💛 學業/身心壓力 ({countStress})
                      </button>
                      <button
                        onClick={() => setSelectedAttentionFilter('FRIENDSHIP')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          selectedAttentionFilter === 'FRIENDSHIP'
                            ? 'bg-sky-600 text-white shadow-xs'
                            : 'bg-white text-sky-900 hover:bg-sky-50 border border-sky-200'
                        }`}
                      >
                        🤝 朋友/同儕相處 ({countFriendship})
                      </button>
                      <button
                        onClick={() => setSelectedAttentionFilter('FAMILY')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          selectedAttentionFilter === 'FAMILY'
                            ? 'bg-purple-600 text-white shadow-xs'
                            : 'bg-white text-purple-900 hover:bg-purple-50 border border-purple-200'
                        }`}
                      >
                        🏡 家庭/生活關懷 ({countFamily})
                      </button>
                    </div>
                  )}
                </div>

                {allAttention.length === 0 ? (
                  <div className="p-6 text-center text-emerald-700 bg-emerald-50/40 text-xs font-bold">
                    🌱 今日全校未有學生留言反映壓力、同儕摩擦或主動尋求傾訴，校園氛圍和睦融洽！
                  </div>
                ) : filteredCases.length === 0 ? (
                  <div className="p-6 text-center text-slate-500 bg-slate-50/40 text-xs font-bold">
                    此分類下今日無符合條件之學生。
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-amber-50/80 text-amber-900 font-extrabold uppercase text-[10.5px]">
                          <th className="px-4 py-2.5">班級 / 座號</th>
                          <th className="px-4 py-2.5">學生姓名</th>
                          <th className="px-4 py-2.5 text-center">今日分數</th>
                          <th className="px-4 py-2.5">關懷類別</th>
                          <th className="px-4 py-2.5">學生留言原文與建議行動</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-amber-100 font-sans">
                        {filteredCases.map((st, idx) => {
                          const badge = getCategoryBadge(st.category);
                          return (
                            <tr key={idx} className="hover:bg-amber-50/30 transition-colors bg-white">
                              <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                                {st.class} 班 ({st.studentNo}號)
                              </td>
                              <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                                {st.chineseName}
                                {st.englishName && <span className="block text-[10px] text-slate-400 font-normal">{st.englishName}</span>}
                                {st.studentId && <span className="block text-[9.5px] text-slate-400 font-mono">學號: {st.studentId}</span>}
                              </td>
                              <td className="px-4 py-3 text-center whitespace-nowrap">
                                <span className={`px-2 py-0.5 rounded-lg text-xs font-black ${
                                  st.currentMood <= 3 ? 'bg-rose-100 text-rose-700' : (st.currentMood <= 6 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800')
                                }`}>
                                  {st.currentMood} / 10 分
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${badge.badgeClass}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${badge.dotClass}`} />
                                  {badge.label}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-slate-700">
                                <div className="text-[11px] text-slate-500 font-medium mb-1">{st.reason}</div>
                                {st.comment && (
                                  <div className="text-[11.5px] text-amber-950 font-semibold italic bg-amber-50/70 p-2.5 rounded-xl border border-amber-200">
                                    💭 「{st.comment}」
                                  </div>
                                )}
                                {st.aiSuggestedAction && (
                                  <div className="text-[11px] text-emerald-700 font-bold mt-1.5 flex items-center gap-1">
                                    <span>💡 建議行動：</span>
                                    <span>{st.aiSuggestedAction}</span>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Section 3: Students with < 3 for 3 Consecutive School Days */}
          <div className="border-2 border-orange-200 rounded-2xl overflow-hidden shadow-xs bg-white">
            <div className="bg-orange-50 px-5 py-3.5 border-b border-orange-200 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingDown className="w-5 h-5 text-orange-600" />
                  <h3 className="text-sm font-black text-orange-950">
                    ⚠️ 第三部分：連續 3 個上課日自評低於 3 分學生 (Streak &le; 3)
                  </h3>
                </div>
                <p className="text-[10.5px] text-orange-700 mt-0.5">
                  * 嚴格篩選心情 &le; 3 分（1、2或3分）且連續3個或以上上課日（週一至週五，自動跳過週末與假日）
                </p>
              </div>
              <span className="px-2.5 py-1 bg-orange-600 text-white text-[11px] font-black rounded-lg shrink-0">
                {(currentReport.consecutiveLowStudents || []).length} 位同學
              </span>
            </div>

            {(!currentReport.consecutiveLowStudents || currentReport.consecutiveLowStudents.length === 0) ? (
              <div className="p-6 text-center text-emerald-700 bg-emerald-50/40 text-xs font-bold">
                🎉 今日全校無學生達到「連續 3 個上課日自評低於 3 分」之警報標準！目前學生情緒韌性維持良好。
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-orange-50/70 text-orange-900 font-extrabold uppercase text-[10.5px]">
                      <th className="px-4 py-2.5">班級 / 座號</th>
                      <th className="px-4 py-2.5">學生姓名</th>
                      <th className="px-4 py-2.5 text-center">連續天數</th>
                      <th className="px-4 py-2.5">歷次自評軌跡</th>
                      <th className="px-4 py-2.5">填報日期與最新留言</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-orange-100 font-sans">
                    {currentReport.consecutiveLowStudents.map((st, idx) => (
                      <tr key={idx} className="hover:bg-orange-50/40 transition-colors bg-orange-50/20">
                        <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                          {st.class} 班 ({st.studentNo}號)
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                          {st.chineseName}
                          {st.englishName && <span className="block text-[10px] text-slate-400 font-normal">{st.englishName}</span>}
                        </td>
                        <td className="px-4 py-3 text-center whitespace-nowrap">
                          <span className="px-2.5 py-1 bg-orange-600 text-white font-black rounded-lg text-xs">
                            連續 {st.streakCount} 天
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-orange-900 whitespace-nowrap">
                          {st.scores.map(s => `${s}分`).join(' → ')}
                        </td>
                        <td className="px-4 py-3 text-[11.5px] text-slate-600">
                          <div className="font-mono text-[10.5px] text-slate-500">{st.dates.join(', ')}</div>
                          {st.comments && st.comments.filter(Boolean).length > 0 && (
                            <div className="italic text-orange-950 font-semibold mt-1 bg-amber-50 p-2 rounded-lg border border-amber-200">
                              💭 「{st.comments[st.comments.length - 1]}」
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section 4: Score of Each Class & Submission Status (All Classes) */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs bg-white">
            <div className="bg-slate-50 px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-600" />
                  第四部分：全校各班心情指數與填報概況 (Score of Each Class)
                </h3>
                <p className="text-[10.5px] text-slate-500 mt-0.5">
                  全校 {STANDARD_SCHOOL_CLASSES.length} 班（1A 至 6D）標準化名冊填報數據統計（滿分 10.0 分）
                </p>
              </div>
              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-lg">
                共 {STANDARD_SCHOOL_CLASSES.length} 班級
              </span>
            </div>

            <div className="p-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {(currentReport.classStats || []).map((cs) => {
                  const isUnsub = cs.status === 'NOT_SUBMITTED' || cs.totalSubmissions === 0;
                  const consecutiveCount = cs.consecutiveLowCount ?? cs.lowMoodCount ?? 0;
                  const isHighLow = consecutiveCount > 0;
                  return (
                    <div 
                      key={cs.class}
                      className={`p-3 rounded-xl border flex flex-col justify-between transition-all ${
                        isUnsub 
                          ? 'bg-rose-50/50 border-rose-200' 
                          : isHighLow 
                            ? 'bg-amber-50/40 border-amber-200' 
                            : 'bg-slate-50/60 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-slate-900">{cs.class} 班</span>
                        {isUnsub ? (
                          <span className="px-1.5 py-0.5 bg-rose-100 text-rose-800 border border-rose-300 rounded text-[9.5px] font-black">
                            尚未提交
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded text-[9.5px] font-black">
                            已填報
                          </span>
                        )}
                      </div>

                      <div className="my-2">
                        {isUnsub ? (
                          <div className="text-xs text-rose-700 font-bold italic">0 人登記</div>
                        ) : (
                          <div className="flex items-baseline gap-1">
                            <span className="text-lg font-black text-indigo-950">{cs.avgMood}</span>
                            <span className="text-[10px] text-slate-400">/ 10.0 分</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-[10.5px] text-slate-500 pt-1 border-t border-slate-200/60">
                        <span>人數: {cs.totalSubmissions}</span>
                        {consecutiveCount > 0 ? (
                          <span className="text-rose-600 font-black">連續3天低落: {consecutiveCount}人</span>
                        ) : (
                          <span className="text-emerald-600 font-semibold">良好</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>


          {/* HTML Preview Trigger */}
          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setShowHtmlPreview(!showHtmlPreview)}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              {showHtmlPreview ? '隱藏電子郵件 HTML 預覽' : '預覽即將發送的 HTML 報告郵件'}
            </button>
            <span className="text-[11px] text-slate-400">
              報告識別號: {currentReport.reportId}
            </span>
          </div>

          {/* HTML Preview Box */}
          {showHtmlPreview && (
            <div className="border border-slate-300 rounded-2xl p-4 bg-slate-100 animate-in fade-in duration-200">
              <div className="text-xs font-bold text-slate-600 mb-2">HTML 郵件實際渲染畫面 (即收件人看到之外觀)：</div>
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-inner max-h-[500px] overflow-y-auto">
                <iframe
                  title="Daily Report Preview"
                  srcDoc={buildDailyMorningReportHtml(currentReport)}
                  className="w-full h-[480px] border-none"
                />
              </div>
            </div>
          )}

        </div>
      ) : (
        /* Empty State */
        <div className="border-2 border-dashed border-indigo-200 rounded-3xl p-10 text-center space-y-4 bg-indigo-50/20">
          <div className="w-16 h-16 rounded-3xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto shadow-inner">
            <Sparkles className="w-8 h-8 animate-pulse" />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-base font-black text-slate-900">
              今日{selectedSlot === '13:00' ? '13:00 午後追蹤報告' : '09:00 晨間情報'}尚未生成
            </h3>
            <p className="text-xs text-slate-500 font-semibold mt-1 leading-relaxed">
              系統將於指定時段（09:00 晨間情報與 13:00 午後追蹤）自動匯總全校 {STANDARD_SCHOOL_CLASSES.length} 班完整填報數據並由 Gemini Spark 統一生成發送。
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => handlePreviewReport(true)}
              disabled={isCompilingLive}
              className="px-5 py-2.5 text-xs font-black text-indigo-700 bg-white hover:bg-indigo-50 active:scale-95 border border-indigo-200 rounded-xl transition-all shadow-2xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Eye className="w-4 h-4 text-indigo-600" />
              <span>{isCompilingLive ? '正在匯總最新數據...' : '🔍 立即匯總並預覽報告'}</span>
            </button>

            <button
              onClick={handleManualSendReport}
              disabled={sendingEmail || isCompilingLive}
              className="px-5 py-2.5 text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-xl transition-all shadow-md shadow-emerald-200 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{sendingEmail ? '發送中...' : '🚀 手動即時發送報告'}</span>
            </button>
          </div>

          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-bold shadow-xs">
            <Clock className="w-4 h-4 text-indigo-600 animate-pulse" />
            <span>定時自動排程中：每日 09:00 與 13:00 自動匯總全校數據發送</span>
          </div>
        </div>
      )}

      {/* Past Reports Archive Drawer */}
      {recentReports.length > 0 && (
        <div className="border-t border-slate-100 pt-6">
          <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-3">
            <Calendar className="w-4 h-4 text-slate-400" />
            過往報告歷史存檔 (Past Briefings Archive)
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
            {recentReports.map((rec) => {
              const recSlot = rec.reportSlot || '09:00';
              const isSelected = currentReport?.reportId === rec.reportId || (currentReport?.reportDate === rec.reportDate && (currentReport?.reportSlot || '09:00') === recSlot);
              return (
                <button
                  key={rec.reportId || `${rec.reportDate}_${recSlot}`}
                  onClick={() => {
                    setCurrentReport(rec);
                    if (rec.reportSlot) setSelectedSlot(rec.reportSlot);
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected 
                      ? recSlot === '13:00'
                        ? 'border-teal-500 bg-teal-50/60 shadow-xs'
                        : 'border-indigo-500 bg-indigo-50/50 shadow-xs' 
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-slate-800">{rec.reportDate}</span>
                    <span className={`text-[9px] font-bold px-1 py-0.2 rounded ${recSlot === '13:00' ? 'bg-teal-100 text-teal-800' : 'bg-indigo-100 text-indigo-800'}`}>
                      {recSlot}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">均分: {rec.overallSchoolAvgMood || '-'}</div>
                  <div className="text-[9.5px] text-rose-600 font-bold mt-0.5">高危: {rec.highRiskCount || 0} 人</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Full Preview Modal */}
      {showPreviewModal && currentReport && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-xs ${
                  selectedSlot === '13:00' ? 'bg-teal-100 text-teal-700' : 'bg-indigo-100 text-indigo-700'
                }`}>
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black text-slate-900">
                      📋 報告即時預覽 — {selectedSlot === '13:00' ? '13:00 午後追蹤報告' : '09:00 晨間情報'}
                    </h3>
                    <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                      selectedSlot === '13:00' ? 'bg-teal-100 text-teal-800' : 'bg-indigo-100 text-indigo-800'
                    }`}>
                      {selectedSlot}
                    </span>
                    {currentReport.status === 'sent' && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        已寄出
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 font-semibold mt-0.5">
                    報告日期：{currentReport.reportDate} • 最新生成時間：{new Date(currentReport.generatedAt || Date.now()).toLocaleTimeString()} • 全校數據即時匯總
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePreviewReport(true)}
                  disabled={isCompilingLive}
                  className="px-3 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="重新聚合全校最新學生提交紀錄"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-slate-600 ${isCompilingLive ? 'animate-spin' : ''}`} />
                  <span>{isCompilingLive ? '聚合中...' : '重新匯總最新數據'}</span>
                </button>
                <button
                  onClick={() => setShowPreviewModal(false)}
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-200/60 hover:bg-slate-200 text-slate-600 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="px-6 py-3 bg-indigo-50/40 border-b border-indigo-100/60 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
                <span className="text-slate-400 font-bold block text-[11px]">👥 全校填報人次</span>
                <span className="text-sm font-black text-slate-800">{currentReport.totalSubmissions} 人已提交</span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
                <span className="text-slate-400 font-bold block text-[11px]">🌈 全校平均心情</span>
                <span className="text-sm font-black text-indigo-700">{currentReport.overallSchoolAvgMood} / 10.0</span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
                <span className="text-slate-400 font-bold block text-[11px]">🏫 班級提交狀況</span>
                <span className="text-sm font-black text-slate-800">
                  {STANDARD_SCHOOL_CLASSES.length - (currentReport.unsubmittedClasses?.length || 0)} / {STANDARD_SCHOOL_CLASSES.length} 班
                </span>
                {currentReport.unsubmittedClasses && currentReport.unsubmittedClasses.length > 0 && (
                  <span className="text-[10px] text-amber-700 block mt-0.5 truncate" title={currentReport.unsubmittedClasses.join(', ')}>
                    待提交: {currentReport.unsubmittedClasses.join(', ')}
                  </span>
                )}
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
                <span className="text-slate-400 font-bold block text-[11px]">🚨 今日嚴重個案</span>
                <span className={`text-sm font-black ${(currentReport.seriousCases ? currentReport.seriousCases.length : currentReport.highRiskCount) > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                  {currentReport.seriousCases ? currentReport.seriousCases.length : currentReport.highRiskCount} 位同學
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
                <span className="text-slate-400 font-bold block text-[11px]">💛 溫馨身心關懷</span>
                <span className={`text-sm font-black ${(currentReport.attentionCases ? currentReport.attentionCases.length : currentReport.attentionCount || 0) > 0 ? 'text-amber-700' : 'text-slate-800'}`}>
                  {currentReport.attentionCases ? currentReport.attentionCases.length : currentReport.attentionCount || 0} 位同學
                </span>
              </div>
            </div>

            {/* Modal Body: Rendered HTML Email Preview */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 text-slate-500 font-bold text-xs flex items-center justify-between">
                  <span>✉️ 收件人電子郵件實際收閱外觀 (HTML 渲染)：</span>
                  <span className="text-[11px] text-slate-400 font-mono">支援 Outlook / Gmail / 智能手機</span>
                </div>
                <iframe
                  title="Daily Report Full Preview"
                  srcDoc={buildDailyMorningReportHtml(currentReport)}
                  className="w-full h-[550px] border-none"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-500 font-medium max-w-md truncate">
                <span className="font-bold text-slate-700">收件對象：</span>
                <span className="text-slate-600 font-mono text-[11px] ml-1">{recipientsText || '未設定'}</span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setShowPreviewModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
                >
                  關閉預覽
                </button>
                <button
                  onClick={handleManualSendReport}
                  disabled={sendingEmail || isCompilingLive}
                  className="px-5 py-2 text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:opacity-50 rounded-xl transition-all shadow-md shadow-emerald-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{sendingEmail ? '發送中...' : `🚀 手動發送此報告 (${selectedSlot === '13:00' ? '13:00 午後' : '09:00 晨間'})`}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};