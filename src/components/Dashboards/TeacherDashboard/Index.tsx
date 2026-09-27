import React, { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { 
  Shield, Sliders, Trash2, AlertCircle, CheckCircle, 
  AlertTriangle, FileText, Activity, Key, Clock, 
  Download, Upload, Bell, Sparkles, BookOpen, Users,
  MessageSquare, Calendar, TrendingUp, Heart, Smile, User,
  ArrowUp, Award, Edit3, Sun, CloudSun, CloudRain, Volume2, VolumeX,
  Compass, Sparkle, RotateCcw, HeartPulse
} from 'lucide-react';

import { getPublicAssetUrl, getWebpUrl } from '../../../utils/assetHelper';
import { playCartoonSound } from '../../../utils/audioHelper';

// Child components
import { ReportList } from './ReportList';
import { Analytics } from './Analytics';
import { Passwords } from './Passwords';
import { AuditLogs } from './AuditLogs';
import { PushNotificationPanel } from './PushNotificationPanel';
import { DiaryHub } from './DiaryHub/Index';
import { StudentProfiles } from './StudentProfiles';
import { DualTrackStudentReportModal } from '../../Reports/DualTrackStudentReportModal';
import { testSparkleAutonomousDispatch, getRecentSparkleDispatches, getSparkleEmailConfig, saveSparkleEmailConfig, SparkleDispatchRecord } from '../../../services/sparkleEmailService';
import { SparkleAlertCenter } from './SparkleAlertCenter';

// Utilities & Data
import { getMoodColor, MOOD_EMOJIS } from '../../../constants/moodConstants';
import { getDisplayDate } from '../../../utils/dateHelpers';
import { analyzeTextNlp } from '../../../utils/sensitivityEngine';
import { getStudentsByClass, findStudentByClassAndNumber } from '../../../data/studentsRoster';

interface StudentDirectoryItem {
  studentNo: string;
  totalEntries: number;
  avgScore: string;
}

interface ReportListItem {
  id: string;
  studentNumber?: string;
  學號?: string;
  class?: string;
  班別?: string;
  moodScore?: number | 'N/A';
  心情指數?: number | 'N/A';
  comment?: string;
  有事情想向老師分享?: string;
  status?: string;
  resolvedBy?: string;
  actionTaken?: string;
  ipAddress?: string;
  sentimentLevel?: string;
  category?: string;
  timestamp?: any;
  dateStr?: string;
  createdAt?: any;
  studentName?: string;
  englishName?: string;
}

interface TeacherDashboardProps {
  onOpenPointsSystem?: () => void;
  onNavigateToP13Batch?: () => void;
  selectedClass: string;
  reports: any[];
  analyticsData: any;
  activeTab: 'REPORTS' | 'ANALYTICS' | 'DIARIES' | 'PROFILES' | 'PASSWORDS' | 'LOGS' | 'ALL_COMMENTS' | 'PUSH_NOTIFICATIONS' | 'GEMINI_REPORT' | 'SPARKLE_ALERTS';
  setActiveTab: (tab: any) => void;
  alertEmails: string;
  setAlertEmails: (emails: string) => void;
  handleSaveAlertSettings: () => Promise<void>;
  currentUser: any;
  handleGoogleLogin: () => Promise<void>;
  handleGoogleLogout: () => Promise<void>;
  isLoggingIn: boolean;
  threatCount: number;
  amberThreatCount?: number;
  onAcknowledgeReport?: (reportId: string, customNote?: string) => Promise<void>;
  consecutiveLowMoodStudents: any[];
  exportStartDate: string;
  setExportStartDate: (d: string) => void;
  exportEndDate: string;
  setExportEndDate: (d: string) => void;
  handleCSVExport: () => Promise<void> | void;
  isExporting: boolean;
  handleCSVUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void> | void;
  uploadProgress: { current: number; total: number };
  handleClearTestData: () => Promise<void>;
  setUpdateSummaryVisible: (v: boolean) => void;
  todayStr: string;
  uncompletedList: string[];

  // ReportList child props
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  uniqueDates: string[];
  selectedDate: string;
  setSelectedDate: (d: string) => void;
  missingStudentsToday: number[];
  studentDirectoryList: StudentDirectoryItem[];
  detailStudentId: string | null;
  setDetailStudentId: (id: string | null) => void;
  detailStudentReports: ReportListItem[];
  filteredData: ReportListItem[];
  setActiveReportId: (id: string) => void;
  setActionText: (text: string) => void;
  setActionModalVisible: (v: boolean) => void;

  // Passwords child props
  passwordsData: Record<string, string>;
  setPasswordsData: (data: Record<string, string>) => void;
  editingStudentPasswords: Record<string, string>;
  setEditingStudentPasswords: (data: Record<string, string>) => void;
  currentEditClass: string;
  setCurrentEditClass: (cls: string) => void;
  handleSavePasswords: () => Promise<void>;
  handleSaveStudentPasswords: () => Promise<void>;
  isSavingPass: boolean;

  // AuditLogs child props
  loginHistory: any[];
  handleRefreshLogs?: () => void;

  tokenExpiryTime?: number | null;
  cachedAccessToken?: string | null;
  hasPendingUndispatchedAlerts?: boolean;
  hasPermissionError?: boolean;

  gmailCredentials?: {
    client_id: string;
    client_secret: string;
    refresh_token: string;
    authorized_email: string;
  } | null;
  handleSaveOAuthCredentials?: (clientId: string, clientSecret: string) => Promise<void>;
  handleDisconnectGmail?: () => Promise<void>;
  handleStartGoogleOAuth?: () => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  onOpenPointsSystem,
  onNavigateToP13Batch,
  selectedClass,
  reports,
  analyticsData,
  activeTab,
  setActiveTab,
  alertEmails,
  setAlertEmails,
  handleSaveAlertSettings,
  currentUser,
  handleGoogleLogin,
  tokenExpiryTime,
  cachedAccessToken,
  hasPendingUndispatchedAlerts,
  hasPermissionError,
  handleGoogleLogout,
  gmailCredentials,
  handleSaveOAuthCredentials,
  handleDisconnectGmail,
  handleStartGoogleOAuth,
  isLoggingIn,
  threatCount,
  amberThreatCount = 0,
  onAcknowledgeReport,
  consecutiveLowMoodStudents,
  exportStartDate,
  setExportStartDate,
  exportEndDate,
  setExportEndDate,
  handleCSVExport,
  isExporting,
  handleCSVUpload,
  uploadProgress,
  handleClearTestData,
  setUpdateSummaryVisible,
  todayStr,
  uncompletedList,

  // ReportList child props
  searchQuery,
  setSearchQuery,
  uniqueDates,
  selectedDate,
  setSelectedDate,
  missingStudentsToday,
  studentDirectoryList,
  detailStudentId,
  setDetailStudentId,
  detailStudentReports,
  filteredData,
  setActiveReportId,
  setActionText,
  setActionModalVisible,

  // Passwords child props
  passwordsData,
  setPasswordsData,
  editingStudentPasswords,
  setEditingStudentPasswords,
  currentEditClass,
  setCurrentEditClass,
  handleSavePasswords,
  handleSaveStudentPasswords,
  isSavingPass,

  // AuditLogs child props
  loginHistory,
  handleRefreshLogs,
}) => {
  const [oauthClientId, setOauthClientId] = useState('');
  const [oauthClientSecret, setOauthClientSecret] = useState('');
  const [showOauthSettings, setShowOauthSettings] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [isMissingListExpanded, setIsMissingListExpanded] = useState(false);
  const [comprehensiveReportTarget, setComprehensiveReportTarget] = useState<{
    studentNumber: string;
    studentClass: string;
    studentName?: string;
  } | null>(null);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('teacher_sound_enabled') === 'true';
    } catch {
      return false;
    }
  });

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    try {
      localStorage.setItem('teacher_sound_enabled', String(next));
    } catch {}
    if (next) playCartoonSound('chime', true);
  };

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowBackToTop(true);
      } else {
        setShowBackToTop(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Sparkle Autonomous Email States
  const [isTestingSparkle, setIsTestingSparkle] = useState(false);
  const [sparkleTestStatus, setSparkleTestStatus] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [recentDispatches, setRecentDispatches] = useState<SparkleDispatchRecord[]>([]);
  const [sparkleWebhookUrl, setSparkleWebhookUrl] = useState('');
  const [showGasGuide, setShowGasGuide] = useState(false);
  const [isSavingWebhook, setIsSavingWebhook] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const refreshDispatches = async () => {
    try {
      const records = await getRecentSparkleDispatches(5);
      setRecentDispatches(records);
    } catch (e) {
      console.warn('Failed to fetch recent dispatches:', e);
    }
  };

  useEffect(() => {
    refreshDispatches();
    getSparkleEmailConfig().then(cfg => {
      if (cfg.webhookUrl) setSparkleWebhookUrl(cfg.webhookUrl);
    });
  }, []);

  const handleSaveSparkleWebhook = async () => {
    setIsSavingWebhook(true);
    try {
      await saveSparkleEmailConfig({ webhookUrl: sparkleWebhookUrl.trim() });
      alert('✅ Sparkle 雲端發信中繼網址已成功儲存！');
      setSparkleTestStatus({
        message: '✅ 發信中繼網址已更新，現在可點擊「測試 Sparkle 自動發信」進行實體郵件連通測試！',
        type: 'success'
      });
    } catch (err: any) {
      alert('❌ 儲存失敗：' + (err?.message || String(err)));
    } finally {
      setIsSavingWebhook(false);
    }
  };

  const handleCopyGasScript = () => {
    const gasCode = `function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var to = Array.isArray(data.to) ? data.to.join(', ') : data.to;
    MailApp.sendEmail({
      to: to,
      subject: data.subject,
      htmlBody: data.html || data.htmlBody
    });
    return ContentService.createTextOutput(JSON.stringify({ status: "success" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;
    navigator.clipboard.writeText(gasCode);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 3000);
  };

  const handleTestSparkle = async () => {
    const targetEmail = alertEmails.split(',')[0]?.trim() || 'counselor@mail.gccps.edu.hk';
    setIsTestingSparkle(true);
    setSparkleTestStatus(null);
    try {
      const res = await testSparkleAutonomousDispatch(targetEmail, cachedAccessToken);
      setSparkleTestStatus({
        message: res.message,
        type: res.success ? 'success' : 'error'
      });
      await refreshDispatches();
    } catch (err: any) {
      setSparkleTestStatus({
        message: `❌ 發送測試時發生錯誤: ${err?.message || String(err)}`,
        type: 'error'
      });
    } finally {
      setIsTestingSparkle(false);
    }
  };

  // Sync inputs with gmailCredentials prop when loaded
  useEffect(() => {
    if (gmailCredentials) {
      setOauthClientId(gmailCredentials.client_id || '');
      setOauthClientSecret(gmailCredentials.client_secret || '');
    }
  }, [gmailCredentials]);

  // Protect class teachers: strictly restrict active tab to REPORTS, PROFILES, or ANALYTICS
  useEffect(() => {
    if (selectedClass !== 'GCCPS') {
      if (activeTab !== 'REPORTS' && activeTab !== 'PROFILES' && activeTab !== 'ANALYTICS') {
        setActiveTab('REPORTS');
      }
    }
  }, [selectedClass, activeTab, setActiveTab]);

  // Reports of this class for today
  const todayClassReports = useMemo(() => {
    if (selectedClass === 'GCCPS') return [];
    return reports.filter(r => {
      const cls = (r.class || r.班別 || '').toUpperCase();
      return (cls === selectedClass.toUpperCase() || !cls) && getDisplayDate(r) === todayStr;
    });
  }, [reports, selectedClass, todayStr]);

  // Low score students today (< 3) in selected class
  const lowScoreStudentsToday = useMemo(() => {
    if (selectedClass === 'GCCPS') return [];
    return todayClassReports
      .filter(r => {
        const rawScore = r.moodScore || r.心情指數;
        if (rawScore === 'N/A' || !rawScore) return false;
        const score = parseInt(String(rawScore));
        return !isNaN(score) && score < 3 && score > 0;
      })
      .sort((a, b) => {
        const scoreA = parseInt(String(a.moodScore || a.心情指數 || '5')) || 5;
        const scoreB = parseInt(String(b.moodScore || b.心情指數 || '5')) || 5;
        if (scoreA !== scoreB) return scoreA - scoreB;
        const numA = parseInt(String(a.studentNumber || a.學號 || '0')) || 0;
        const numB = parseInt(String(b.studentNumber || b.學號 || '0')) || 0;
        return numA - numB;
      });
  }, [todayClassReports, selectedClass]);

  const handleOpenStudentDetailFromCard = (item: any) => {
    const sNo = item.studentNumber || item.學號;
    if (sNo) {
      setDetailStudentId(String(sNo));
      setActiveTab('REPORTS');
    }
  };

  // Class Teacher Quick Stats for Morning Caring Console
  const classStats = useMemo(() => {
    if (selectedClass === 'GCCPS') return null;

    const rosterStudents = getStudentsByClass(selectedClass) || [];
    const totalRosterCount = rosterStudents.length > 0 ? rosterStudents.length : 35;

    // Unique students submitted today
    const submittedStudentNumbers = new Set(
      todayClassReports.map(r => String(r.studentNumber || r.學號 || '')).filter(Boolean)
    );
    const completedCount = submittedStudentNumbers.size;
    const completionRate = Math.round((completedCount / (totalRosterCount || 1)) * 100);

    // Comments count today
    const commentsCount = todayClassReports.filter(r => (r.comment || r.有事情想向老師分享 || '').trim() !== '').length;

    // Attention count today (unhandled red/yellow or score < 3 or notes to teacher, excluding records with actionTaken)
    const attentionItems = todayClassReports.filter(r => {
      if (r.actionTaken) return false;
      const commentText = (r.comment || r.有事情想向老師分享 || '').trim();
      const nlp = analyzeTextNlp(commentText);
      const score = parseInt(String(r.moodScore || r.心情指數 || '5')) || 5;
      const isNote = /(心裡有事想告訴老師|想同老師講|想告訴老師|想同你講|秘密|救我|幫幫我)/i.test(commentText);
      return nlp.level === 'red' || nlp.level === 'yellow' || score < 3 || isNote || r.status === 'Pending';
    });

    const redAttentionCount = attentionItems.filter(r => {
      const commentText = (r.comment || r.有事情想向老師分享 || '').trim();
      const nlp = analyzeTextNlp(commentText);
      const score = parseInt(String(r.moodScore || r.心情指數 || '5')) || 5;
      return nlp.level === 'red' || score < 3;
    }).length;
    const amberAttentionCount = attentionItems.length - redAttentionCount;

    // Class average score today
    const validScores = todayClassReports
      .map(r => parseInt(String(r.moodScore || r.心情指數 || '')))
      .filter(s => !isNaN(s) && s > 0);
    const avgScore = validScores.length > 0
      ? (validScores.reduce((a, b) => a + b, 0) / validScores.length).toFixed(1)
      : '暫無';

    return {
      totalRosterCount,
      completedCount,
      completionRate,
      commentsCount,
      attentionCount: attentionItems.length,
      redAttentionCount,
      amberAttentionCount,
      avgScore
    };
  }, [todayClassReports, selectedClass]);

  return (
    <motion.div
      key="teacher_dashboard"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-6 max-w-7xl mx-auto px-4 md:px-6"
    >
      {/* === SPARKLE AUTONOMOUS MONITOR STATUS BANNER === */}
      {selectedClass === 'GCCPS' && (
        <div className="bg-gradient-to-r from-indigo-50/80 via-purple-50/80 to-blue-50/80 border border-indigo-200/70 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4 font-sans text-indigo-950">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-xs shrink-0">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-extrabold text-sm text-indigo-950">✨ Sparkle 智能自動郵件警報全時守護中</h4>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] rounded-full font-bold">免手動登入</span>
                <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 text-[10px] rounded-full font-bold">24小時自動監控</span>
              </div>
              <p className="text-xs text-slate-600 font-medium mt-0.5">
                當學生出現高危言論、連續低分或情緒急降時，Sparkle 智能引擎將全自動於雲端生成專業輔導卡並自動發信，全程免人工登入。
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-slate-500 font-medium bg-white/80 px-3 py-1.5 rounded-xl border border-indigo-100 shadow-2xs">
              每日晨報自動派發：<strong className="text-indigo-700">08:30（上課日）</strong>
            </span>
            <button
              onClick={() => setActiveTab('SPARKLE_ALERTS')}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer transition flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              進入警報中心
            </button>
          </div>
        </div>
      )}

      {/* === GCCPS SAFETY MONITOR: TODAY'S TRACKING & CAMPUS MASCOT (全校心情登記追蹤及安全中心) === */}
      {selectedClass === 'GCCPS' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5 font-sans">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-600" />
                👑 全校心情登記追蹤及安全中心 (今日：{todayStr})
              </h3>
              <p className="text-xs text-slate-400 mt-1 font-semibold">
                實時排查今日尚無登記心情記錄的班別，以提醒導師跟進登錄，並管理校園全局設定。
              </p>
            </div>
            
            {/* Buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setUpdateSummaryVisible(true)}
                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-black min-h-[38px] px-4 rounded-xl border border-emerald-250 cursor-pointer transition-all flex items-center gap-1.5 active:scale-95"
              >
                <Sliders className="w-3.5 h-3.5" />
                📊 查看今日登記進度綜合彙報
              </button>
              <button
                onClick={handleClearTestData}
                className="bg-red-50 hover:bg-red-100 text-red-600 text-xs font-black min-h-[38px] px-4 rounded-xl border border-red-200 cursor-pointer transition-all flex items-center gap-1.5 active:scale-95"
              >
                <Trash2 className="w-3.5 h-3.5" />
                🗑️ 清除 'TEST' 測試數據
              </button>
            </div>
          </div>

          {(() => {
            const displayUncompleted = uncompletedList.filter(c => c !== 'TEST' && c !== 'GCCPS');
            return displayUncompleted.length > 0 ? (
              <div className="bg-amber-50/70 border border-amber-200 p-4 rounded-xl space-y-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span className="text-xs font-black text-amber-800">
                    今日未完成登記的班級：尚有 {displayUncompleted.length} 個班級未同步今日數據 (P.1-P.3 可由導師快速批量代錄分數)
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {displayUncompleted.map(cls => (
                    <span 
                      key={cls}
                      className="bg-white border border-amber-250 text-amber-800 font-extrabold text-[11px] px-2.5 py-1 rounded-lg shadow-3xs"
                    >
                      ⚠️ {cls} 班
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl flex items-center gap-2 text-xs font-bold shadow-3xs">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                完美！全校 23 個學制班級今日均已順利、全員完成心情登記同步！
              </div>
            );
          })()}

        </div>
      )}

      {/* === CLASS TEACHER WARM MORNING CARING CONSOLE === */}
      {selectedClass !== 'GCCPS' && classStats && (() => {
        const avgNum = parseFloat(classStats.avgScore) || 7.0;
        const weather = avgNum >= 8.0 
          ? { icon: '☀️', name: '艷陽晴空', sub: '全班活力滿滿 · 朝氣蓬勃', badgeClass: 'bg-amber-100 text-amber-900 border-amber-300' }
          : avgNum >= 6.5
          ? { icon: '⛅', name: '舒心微雲', sub: '情緒溫和放鬆 · 步調穩健', badgeClass: 'bg-sky-100 text-sky-900 border-sky-300' }
          : avgNum >= 5.0
          ? { icon: '☁️', name: '平和微風', sub: '心情一般平常 · 專注日常', badgeClass: 'bg-teal-100 text-teal-900 border-teal-300' }
          : { icon: '🌧️', name: '偶有微雨', sub: '低分同學需溫暖關愛與陪伴', badgeClass: 'bg-rose-100 text-rose-900 border-rose-300' };

        return (
          <div className="bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-amber-500/15 border-2 border-amber-250/90 rounded-3xl p-5 md:p-6 shadow-xs font-sans space-y-4">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="bg-amber-100 text-amber-900 border border-amber-300/80 text-[11px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <span>🏫</span> {selectedClass} 班 班導師心靈關懷專區
                  </span>
                  <span className="bg-white/80 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-amber-200">
                    📅 今日：{todayStr}
                  </span>
                  <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${weather.badgeClass}`}>
                    <span>{weather.icon}</span> 今日心晴：{weather.name}
                  </span>
                </div>
                <h2 className="text-xl md:text-2xl font-black text-amber-950 flex items-center gap-2 flex-wrap">
                  <span>☀️</span> {selectedClass} 班 · 晨間學生心靈關懷控制台
                </h2>
                <p className="text-xs text-amber-800/80 font-bold">
                  守護本班每位同學的心靈晴雨 · 仁愛、忍耐、陪伴成長
                </p>
              </div>

              {/* Quick Unsubmitted Alert or Praise */}
              <div className="w-full lg:w-auto lg:max-w-md xl:max-w-lg min-w-0">
                {missingStudentsToday.length > 0 ? (
                  <div className="bg-rose-50/95 border border-rose-250 text-rose-900 px-3.5 py-2.5 rounded-2xl text-xs font-bold shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-black text-rose-700 min-w-0">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        <span className="truncate">
                          今日尚有 <span className="font-mono text-sm underline decoration-rose-400">{missingStudentsToday.length}</span> 人未登記
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {onNavigateToP13Batch && (
                          <button
                            type="button"
                            onClick={() => {
                              playCartoonSound('click');
                              onNavigateToP13Batch();
                            }}
                            className="text-[11px] font-black px-2.5 py-0.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-all flex items-center gap-1 cursor-pointer active:scale-95 shadow-3xs"
                            title="前往為學生快速代登記今日心情"
                          >
                            <span>✏️</span>
                            <span>全班代登記</span>
                          </button>
                        )}
                        {missingStudentsToday.length > 5 && (
                          <button
                            type="button"
                            onClick={() => {
                              playCartoonSound('click');
                              setIsMissingListExpanded(!isMissingListExpanded);
                            }}
                            className="text-[11px] font-black px-2 py-0.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 transition-colors flex items-center gap-0.5 shrink-0 cursor-pointer active:scale-95"
                            title={isMissingListExpanded ? '收起名單' : '展開完整座號名單'}
                          >
                            <span>{isMissingListExpanded ? '收起名單 ▴' : '查看座號 ▾'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Unsubmitted Seat Numbers List */}
                    {isMissingListExpanded || missingStudentsToday.length <= 5 ? (
                      <div className="mt-2 pt-2 border-t border-rose-200/70">
                        <div className="max-h-28 overflow-y-auto pr-1 flex flex-wrap gap-1">
                          {missingStudentsToday.map(num => {
                            const roster = findStudentByClassAndNumber(selectedClass, String(num));
                            return (
                              <span
                                key={num}
                                className="bg-white border border-rose-200/90 text-rose-900 font-mono text-[11px] font-bold px-2 py-0.5 rounded-md shadow-3xs flex items-center gap-1 shrink-0"
                              >
                                <span>{num}號</span>
                                {roster && <span className="text-slate-600 font-sans text-[10px]">{roster.chineseName}</span>}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="font-mono text-[11px] text-rose-800/85 mt-1 truncate">
                        {missingStudentsToday.slice(0, 6).map(n => n + '號').join('、')}
                        {missingStudentsToday.length > 6 && ` ... 等共 ${missingStudentsToday.length} 位`}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-emerald-50 border border-emerald-250 text-emerald-800 px-4 py-2 rounded-2xl text-xs font-bold shadow-2xs flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>🎉 太棒了！全班今日已全員完成心情登記！</span>
                  </div>
                )}
              </div>
            </div>

            {/* Mascot Companion & Class Sunshine Weather Banner */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Mascot Companion Card */}
              <div className="md:col-span-2 bg-white/90 backdrop-blur-xs border-2 border-amber-200/90 rounded-2xl p-3.5 shadow-3xs flex items-center gap-3.5">
                <motion.div
                  animate={{ y: [0, -3, 0] }}
                  transition={{ repeat: Infinity, duration: 2.8, ease: "easeInOut" }}
                  className="w-14 h-14 shrink-0 relative bg-amber-50 rounded-2xl p-1 border border-amber-200 flex items-center justify-center overflow-hidden"
                >
                  <img
                    src={getPublicAssetUrl('/學校圖檔/吉祥物/costumes/enen_tea.png')}
                    alt="恩恩吉祥物"
                    className="w-full h-full object-contain filter drop-shadow-sm"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = getPublicAssetUrl('/mascots/costumes/enen_tea.png');
                    }}
                  />
                </motion.div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-black text-amber-900">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                    <span>恩恩晨間暖心陪伴</span>
                  </div>
                  <p className="text-xs font-bold text-amber-950 mt-1 leading-relaxed">
                    {classStats.attentionCount > 0 
                      ? `敬愛的老師早安！今日班上有 ${classStats.attentionCount} 位小夥伴心情微雨需關注，讓我們一起用愛為他們撐傘！🌱✨` 
                      : classStats.completionRate === 100 
                        ? `早安老師！全班今日全員完成登記，平均心晴 ${classStats.avgScore} 分，朝氣蓬勃、陽光普照！☀️💪` 
                        : `敬愛的老師早安！晨光正好，記得提醒孩子們早會時間完成今日心情登記哦～ 📚🎒`}
                  </p>
                </div>
              </div>

              {/* Class Sunshine Gauge & Progress Meter */}
              <div className="bg-white/90 backdrop-blur-xs border-2 border-amber-200/90 rounded-2xl p-3.5 shadow-3xs flex flex-col justify-between space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-amber-900 flex items-center gap-1">
                    <span>{weather.icon}</span>
                    <span>班級心晴氣象站</span>
                  </span>
                  <span className="text-xs font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded-lg border border-amber-200">
                    {classStats.avgScore} / 10 分
                  </span>
                </div>
                <div>
                  <div className="flex justify-between items-center text-[10px] font-bold text-amber-900/70 mb-1">
                    <span>全班晨間填報進度</span>
                    <span className="font-extrabold text-amber-900">{classStats.completedCount}/{classStats.totalRosterCount} 人 ({classStats.completionRate}%)</span>
                  </div>
                  <div className="w-full bg-amber-100 h-2.5 rounded-full overflow-hidden p-0.5 border border-amber-200">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${classStats.completionRate}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      className="bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 h-full rounded-full shadow-2xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Interactive Quick Stat Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
              {/* Card 1: 今日填報進度 */}
              <button
                type="button"
                onClick={() => {
                  playCartoonSound('pop', soundEnabled);
                  setActiveTab('REPORTS');
                  setSelectedDate(todayStr);
                }}
                className="bg-white/95 hover:bg-white border-2 border-amber-200/90 hover:border-amber-400 p-3.5 rounded-2xl shadow-3xs hover:shadow-xs hover:scale-[1.02] flex items-center gap-3 transition-all text-left cursor-pointer group"
                title="點擊查看今日登記進度與學生名單"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-100 group-hover:bg-amber-200 flex items-center justify-center text-amber-700 font-black text-base shrink-0 transition-colors shadow-2xs">
                  📝
                </div>
                <div>
                  <p className="text-[11px] font-bold text-amber-900/70 group-hover:text-amber-950 flex items-center gap-1">
                    今日填報進度
                    <span className="opacity-0 group-hover:opacity-100 text-[10px] text-amber-600 transition-opacity">→</span>
                  </p>
                  <p className="text-base font-black text-slate-800">
                    {classStats.completedCount} / {classStats.totalRosterCount} 人 
                    <span className="text-xs font-extrabold text-amber-700 ml-1">({classStats.completionRate}%)</span>
                  </p>
                </div>
              </button>

              {/* Card 2: 需優先關注 */}
              <button
                type="button"
                onClick={() => {
                  playCartoonSound('pop', soundEnabled);
                  setActiveTab('REPORTS');
                  setSelectedDate(todayStr);
                  setTimeout(() => {
                    const el = document.getElementById('priority-alerts-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }}
                className={`p-3.5 rounded-2xl shadow-3xs hover:shadow-xs hover:scale-[1.02] flex items-center gap-3 border-2 transition-all text-left cursor-pointer group ${
                  classStats.redAttentionCount > 0
                    ? 'bg-rose-50/95 hover:bg-rose-100/90 border-rose-300 hover:border-rose-400 text-rose-900'
                    : classStats.amberAttentionCount > 0
                    ? 'bg-amber-50/95 hover:bg-amber-100/90 border-amber-300 hover:border-amber-400 text-amber-950'
                    : 'bg-white/95 hover:bg-white border-amber-200/90 hover:border-emerald-300 text-slate-800'
                }`}
                title="點擊前往身心關注專區"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-base shrink-0 transition-colors shadow-2xs ${
                  classStats.redAttentionCount > 0
                    ? 'bg-rose-200 group-hover:bg-rose-300 text-rose-700'
                    : classStats.amberAttentionCount > 0
                    ? 'bg-amber-200 group-hover:bg-amber-300 text-amber-800'
                    : 'bg-emerald-100 group-hover:bg-emerald-200 text-emerald-700'
                }`}>
                  {classStats.redAttentionCount > 0 ? '🚨' : classStats.amberAttentionCount > 0 ? '💛' : '🌱'}
                </div>
                <div>
                  <p className="text-[11px] font-bold opacity-75 flex items-center gap-1">
                    {classStats.redAttentionCount > 0 ? '需介入處置' : classStats.amberAttentionCount > 0 ? '身心關注提醒' : '身心關注'}
                    <span className="opacity-0 group-hover:opacity-100 text-[10px] transition-opacity">→</span>
                  </p>
                  <p className="text-base font-black">
                    {classStats.redAttentionCount > 0 ? (
                      <span className="text-rose-600 font-black flex items-center gap-1">
                        {classStats.redAttentionCount} 位需介入
                        <span className="text-[10px] bg-rose-200/80 px-1.5 py-0.5 rounded font-extrabold">點擊約談</span>
                      </span>
                    ) : classStats.amberAttentionCount > 0 ? (
                      <span className="text-amber-800 font-black flex items-center gap-1">
                        {classStats.amberAttentionCount} 位同學
                        <span className="text-[10px] bg-amber-200/90 text-amber-950 px-1.5 py-0.5 rounded font-extrabold">免寫報告</span>
                      </span>
                    ) : (
                      <span className="text-emerald-700 font-extrabold text-sm">全班心情平穩</span>
                    )}
                  </p>
                </div>
              </button>

              {/* Card 3: 今日心聲留言 */}
              <button
                type="button"
                onClick={() => {
                  playCartoonSound('pop', soundEnabled);
                  setActiveTab('REPORTS');
                  setSelectedDate(todayStr);
                  setTimeout(() => {
                    const el = document.getElementById('regular-daily-wall');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }}
                className="bg-white/95 hover:bg-white border-2 border-amber-200/90 hover:border-indigo-400 p-3.5 rounded-2xl shadow-3xs hover:shadow-xs hover:scale-[1.02] flex items-center gap-3 transition-all text-left cursor-pointer group"
                title="點擊查看今日班級學生分享留言"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-100 group-hover:bg-indigo-200 flex items-center justify-center text-indigo-700 font-black text-base shrink-0 transition-colors shadow-2xs">
                  💬
                </div>
                <div>
                  <p className="text-[11px] font-bold text-amber-900/70 group-hover:text-indigo-950 flex items-center gap-1">
                    今日心聲留言
                    <span className="opacity-0 group-hover:opacity-100 text-[10px] text-indigo-600 transition-opacity">→</span>
                  </p>
                  <p className="text-base font-black text-slate-800">
                    {classStats.commentsCount} <span className="text-xs font-extrabold text-slate-500">則留言</span>
                  </p>
                </div>
              </button>

              {/* Card 4: 班級平均心晴 */}
              <button
                type="button"
                onClick={() => {
                  playCartoonSound('pop', soundEnabled);
                  setActiveTab('ANALYTICS');
                }}
                className="bg-white/95 hover:bg-white border-2 border-amber-200/90 hover:border-orange-400 p-3.5 rounded-2xl shadow-3xs hover:shadow-xs hover:scale-[1.02] flex items-center gap-3 transition-all text-left cursor-pointer group"
                title="點擊切換至班級趨勢分析圖表"
              >
                <div className="w-10 h-10 rounded-xl bg-orange-100 group-hover:bg-orange-200 flex items-center justify-center text-orange-700 font-black text-base shrink-0 transition-colors shadow-2xs">
                  🌈
                </div>
                <div>
                  <p className="text-[11px] font-bold text-amber-900/70 group-hover:text-orange-950 flex items-center gap-1">
                    班級平均心晴
                    <span className="opacity-0 group-hover:opacity-100 text-[10px] text-orange-600 transition-opacity">→</span>
                  </p>
                  <p className="text-base font-black text-slate-800">
                    {classStats.avgScore} <span className="text-xs font-extrabold text-slate-500">/ 10 分</span>
                  </p>
                </div>
              </button>
            </div>

          {/* === DEDICATED LOW SCORE (< 3) CARING ROSTER === */}
          <div className="pt-2">
            {lowScoreStudentsToday.length > 0 ? (
              <div className="bg-rose-500/10 border-2 border-rose-300 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-2.5 border-b border-rose-200">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-rose-600 text-white flex items-center justify-center font-black text-sm shrink-0 shadow-2xs">
                      ⚠️
                    </span>
                    <div>
                      <h4 className="text-sm md:text-base font-black text-rose-950 flex items-center gap-2">
                        今日低情緒學生預警 (心情 &lt; 3 分)
                        <span className="bg-rose-600 text-white text-[11px] font-black px-2.5 py-0.5 rounded-full shadow-2xs">
                          {lowScoreStudentsToday.length} 位同學需即時關懷
                        </span>
                      </h4>
                      <p className="text-[11px] text-rose-800/80 font-bold mt-0.5">
                        情緒指數評為 1 分或 2 分之同學，建請班導師於早會、小息或午膳時間主動表達關心。
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-rose-700 bg-rose-100/90 px-2.5 py-1 rounded-xl border border-rose-250">
                    晨間首要關懷名單
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {lowScoreStudentsToday.map(item => {
                    const rClass = item.class || item.班別 || selectedClass;
                    const rNo = item.studentNumber || item.學號 || '';
                    const roster = findStudentByClassAndNumber(rClass, rNo);
                    const score = parseInt(String(item.moodScore || item.心情指數 || '1'));
                    const commentText = (item.comment || item.有事情想向老師分享 || '').trim();
                    const isHandled = Boolean(item.actionTaken);

                    return (
                      <div
                        key={item.id}
                        className="bg-white border-2 border-rose-250 hover:border-rose-400 rounded-2xl p-3.5 shadow-3xs space-y-2.5 transition-all flex flex-col justify-between"
                      >
                        <div>
                          {/* Student Header */}
                          <div className="flex justify-between items-center gap-2 pb-2 border-b border-rose-100">
                            <div className="flex items-center gap-1.5">
                              <span className="bg-rose-100 text-rose-900 border border-rose-300 text-xs font-black px-2 py-0.5 rounded-lg">
                                {rNo ? `${rNo}號` : '同學'}
                              </span>
                              <span className="text-sm font-black text-slate-900">
                                {roster ? `${roster.chineseName} (${roster.englishName})` : (item.studentName || '同學')}
                              </span>
                            </div>
                            <span
                              style={{ backgroundColor: getMoodColor(score) + '22', borderColor: getMoodColor(score), color: getMoodColor(score) }}
                              className="border font-black text-xs px-2.5 py-0.5 rounded-xl flex items-center gap-1 shrink-0"
                            >
                              <span>{MOOD_EMOJIS[score]?.emoji || '😭'}</span>
                              <span>{score} 分</span>
                            </span>
                          </div>

                          {/* Comment or Note */}
                          <div className="bg-rose-50/70 p-2.5 rounded-xl border border-rose-200/80 mt-2">
                            <p className="text-xs font-bold text-rose-950 leading-relaxed">
                              {commentText ? `「${commentText}」` : <span className="text-rose-500 italic font-medium">該同學今日純登記低分，未填寫留言。</span>}
                            </p>
                          </div>

                          {isHandled && (
                            <div className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg mt-2 font-bold flex items-center gap-1">
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate">已跟進：{item.actionTaken}</span>
                            </div>
                          )}
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-rose-100 text-xs">
                          <button
                            onClick={() => handleOpenStudentDetailFromCard(item)}
                            className="text-amber-900 hover:text-amber-950 bg-amber-50 hover:bg-amber-100 border border-amber-250 px-2.5 py-1.5 rounded-xl font-bold cursor-pointer transition flex items-center gap-1"
                          >
                            <User className="w-3.5 h-3.5 text-amber-700" />
                            <span>心靈軌跡</span>
                          </button>
                          {!isHandled && (
                            <button
                              onClick={async () => {
                                playCartoonSound('chime', soundEnabled);
                                if (onAcknowledgeReport) {
                                  await onAcknowledgeReport(item.id, '班導師已看閱關注');
                                } else {
                                  setActiveReportId(item.id);
                                  setActionText('班導師已看閱關注');
                                  setActionModalVisible(true);
                                }
                              }}
                              className="bg-amber-500 hover:bg-amber-600 text-white font-black px-3 py-1.5 rounded-xl shadow-2xs cursor-pointer transition flex items-center gap-1"
                              title="標記已看閱此學生，免寫報告"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>👁️ 已看閱</span>
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setActiveReportId(item.id);
                              setActionText('');
                              setActionModalVisible(true);
                            }}
                            className="bg-rose-600 hover:bg-rose-700 text-white font-black px-3 py-1.5 rounded-xl shadow-2xs cursor-pointer transition flex items-center gap-1"
                          >
                            <span>✍️ 登記關懷約談</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="bg-emerald-500/10 border border-emerald-300/80 rounded-2xl p-3.5 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-black text-xs shrink-0">
                    ✓
                  </span>
                  <div>
                    <span className="font-black text-emerald-950">今日班級心晴穩定：</span>
                    <span className="text-emerald-800 font-bold ml-1">全班今日無評分低於 3 分之低情緒預警同學。</span>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100/90 px-2.5 py-0.5 rounded-full border border-emerald-250 hidden sm:inline-block">
                  心靈晴朗 ✨
                </span>
              </div>
            )}
          </div>
        </div>
      );
    })()}

      {/* ALERT BOX if any danger warnings are detected */}
      {threatCount > 0 && (
        <div className="bg-[#FFF1F2] border border-[#FDA4AF] border-l-4 border-l-[#F43F5E] p-4 rounded-xl text-slate-800 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-pulse-short font-sans">
          <div className="flex gap-3">
            <div className="bg-[#F43F5E] text-white p-2.5 rounded-xl flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-slate-900 text-sm">🚨 學生重大危機安全警戒 ({threatCount} 筆需介入約談與記錄)</h4>
              <p className="text-xs text-slate-600 font-semibold mt-0.5">
                系統探測到極高危機言論（自殘/暴力等），請教師儘速實施約談干預並記錄處置作法。
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedDate('全部日期');
              setActiveTab('REPORTS');
            }}
            className="bg-[#F43F5E] hover:bg-rose-700 text-white font-black text-xs px-4 py-2 rounded-lg transition-all cursor-pointer whitespace-nowrap"
          >
            點擊快速過濾危機報告
          </button>
        </div>
      )}

      {/* AMBER ALERT BOX: Class Teacher Awareness Reminder (NO REPORT WRITING REQUESTED) */}
      {amberThreatCount > 0 && (
        <div className="bg-amber-50/95 border border-amber-300 border-l-4 border-l-amber-500 p-4 rounded-2xl text-slate-800 shadow-2xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 font-sans">
          <div className="flex gap-3 items-center">
            <div className="bg-amber-500 text-white p-2.5 rounded-xl flex items-center justify-center flex-shrink-0 shadow-2xs">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-extrabold text-amber-950 text-sm">
                  💛 學生身心關注提示 ({amberThreatCount} 筆心聲)
                </h4>
                <span className="text-[11px] bg-amber-200/90 text-amber-900 font-black px-2.5 py-0.5 rounded-full border border-amber-300">
                  👀 班導師知悉即可 · 無須撰寫報告
                </span>
              </div>
              <p className="text-xs text-amber-800 font-medium mt-0.5">
                系統探測到本班學生提及壓力、家庭狀況或身心疲倦等心聲。已為您置頂整理，班導師知悉留意即可，無須填寫處理報告。
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              playCartoonSound('pop', soundEnabled);
              setSearchQuery('');
              setSelectedDate(todayStr);
              setActiveTab('REPORTS');
              setTimeout(() => {
                const el = document.getElementById('priority-alerts-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }, 100);
            }}
            className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-black text-xs px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap shadow-2xs"
          >
            👀 查閱關注學生名單
          </button>
        </div>
      )}

      {/* CONSECUTIVE LOW MOOD WARNINGS (STRICTLY 3 CONSECUTIVE SCHOOL DAYS LOW SCORES) */}
      {(() => {
        const filteredAlerts = consecutiveLowMoodStudents
          .filter(st => (selectedClass === 'GCCPS' || st.class === selectedClass) && st.type === 'consecutive_low');
        if (filteredAlerts.length === 0) return null;

        const bannerTitle = `⚠️ 連續情緒低落預警：連續 3 個上課日心情 ≤ 3 分 (${filteredAlerts.length} 位同學)`;

        return (
          <div className="bg-[#FEF3C7] border border-[#FCD34D] border-l-4 border-l-[#D97706] p-4 rounded-xl text-slate-800 shadow-sm font-sans">
            <div className="flex gap-3">
              <div className="bg-[#D97706] text-white p-2.5 rounded-xl flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-extrabold text-slate-900 text-sm">
                  {bannerTitle}
                </h4>
                <p className="text-xs text-slate-600 font-semibold mt-0.5">
                  系統自動監測學生心理動態，針對「連續 3 個上課日情緒偏低 (≤3分)」之學生發出關懷提醒：
                </p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {filteredAlerts.map((st, idx) => {
                    const lastComment = st.comments && st.comments.length > 0 ? st.comments[st.comments.length - 1] : '';
                    return (
                      <div key={idx} className="bg-white px-3.5 py-2.5 rounded-xl border border-amber-200 text-xs shadow-xs hover:border-amber-300 transition-all">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="text-slate-800 font-bold text-xs">
                            {st.studentNo}號同學 {selectedClass === 'GCCPS' && `(${st.class}班)`}
                          </span>
                          <span className="bg-amber-100 text-amber-800 text-[10px] px-1.5 py-0.5 rounded font-black flex items-center gap-0.5">
                            ⚠️ 連續{st.streakCount || 3}天低分
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 block">
                          填報日期: {st.dates.join(' → ')}
                        </span>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span className="text-[11px] text-rose-600 font-bold">
                            心情指數: {st.scores.join('分 → ')}分
                          </span>
                        </div>
                        {lastComment && (
                          <div className="text-[10px] text-slate-500 italic mt-0.5 max-w-[220px] truncate">
                            💭 留言：「{lastComment}」
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Dashboard Control Navigation Bar */}
      {selectedClass !== 'GCCPS' ? (
        <div className="sticky top-[68px] z-20 backdrop-blur-md bg-white/95 border-2 border-amber-250 p-2 sm:p-2.5 rounded-2xl shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 font-sans transition-all">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            {/* Page 1: 今日學生留言 (心情報告) */}
            <button
              type="button"
              onClick={() => {
                playCartoonSound('page_turn', soundEnabled);
                setActiveTab('REPORTS');
              }}
              className={`px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 active:scale-95 ${
                activeTab === 'REPORTS'
                  ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white shadow-md shadow-amber-500/25 scale-[1.02]'
                  : 'bg-amber-50/70 hover:bg-amber-100 text-amber-950 font-extrabold border border-amber-200'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>💬 今日留言</span>
              {classStats && classStats.attentionCount > 0 && (
                <span className="bg-rose-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-black animate-pulse shadow-xs">
                  {classStats.attentionCount} 需關注
                </span>
              )}
            </button>

            {/* Page 2: 👤 學生檔案 (本班名冊) */}
            <button
              type="button"
              onClick={() => {
                playCartoonSound('page_turn', soundEnabled);
                setActiveTab('PROFILES');
              }}
              className={`px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 active:scale-95 ${
                activeTab === 'PROFILES'
                  ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white shadow-md shadow-amber-500/25 scale-[1.02]'
                  : 'bg-amber-50/70 hover:bg-amber-100 text-amber-950 font-extrabold border border-amber-200'
              }`}
            >
              <Users className="w-4 h-4 text-emerald-600" />
              <span>👤 學生檔案</span>
              {classStats && (
                <span className="text-[10px] font-extrabold opacity-70 bg-black/5 px-1.5 py-0.5 rounded-md">
                  {classStats.totalRosterCount}人
                </span>
              )}
            </button>

            {/* Page 3: 📊 圖表趨勢分析 */}
            <button
              type="button"
              onClick={() => {
                playCartoonSound('page_turn', soundEnabled);
                setActiveTab('ANALYTICS');
              }}
              className={`px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 active:scale-95 ${
                activeTab === 'ANALYTICS'
                  ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white shadow-md shadow-amber-500/25 scale-[1.02]'
                  : 'bg-amber-50/70 hover:bg-amber-100 text-amber-950 font-extrabold border border-amber-200'
              }`}
            >
              <Activity className="w-4 h-4 text-blue-600" />
              <span>📊 趨勢分析</span>
              {classStats && (
                <span className="text-[10px] font-extrabold opacity-70 bg-black/5 px-1.5 py-0.5 rounded-md">
                  {classStats.avgScore}分
                </span>
              )}
            </button>
          </div>

          {/* Controls: Audio FX Toggle & CSV Export */}
          <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
            {/* Audio Toggle Button */}
            <button
              type="button"
              onClick={toggleSound}
              className={`px-3 py-1.5 rounded-xl text-xs font-black border transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                soundEnabled
                  ? 'bg-amber-100 text-amber-900 border-amber-300 shadow-3xs'
                  : 'bg-white/80 text-slate-500 border-slate-200 hover:bg-slate-100'
              }`}
              title={soundEnabled ? '點擊切換為靜音模式' : '點擊開啟操作趣味音效'}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? '音效開' : '靜音'}</span>
            </button>

            {/* Compact Export Interface for Class Teacher */}
            <div className="border border-amber-200/90 rounded-xl px-2.5 py-1.5 bg-amber-50/50 flex items-center gap-1.5 shadow-3xs">
              <span className="text-[11px] font-bold text-amber-900/70 whitespace-nowrap">區間:</span>
              <input
                type="date"
                className="bg-transparent border-0 text-xs text-slate-700 font-bold focus:outline-none w-24 sm:w-auto"
                value={exportStartDate}
                onChange={(e) => setExportStartDate(e.target.value)}
              />
              <span className="text-[11px] font-bold text-amber-900/40">至</span>
              <input
                type="date"
                className="bg-transparent border-0 text-xs text-slate-700 font-bold focus:outline-none w-24 sm:w-auto"
                value={exportEndDate}
                onChange={(e) => setExportEndDate(e.target.value)}
              />
              <button
                onClick={() => {
                  playCartoonSound('click', soundEnabled);
                  handleCSVExport();
                }}
                disabled={isExporting}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 cursor-pointer disabled:bg-slate-350 shadow-2xs"
              >
                <Download className="w-3.5 h-3.5" />
                {isExporting ? "匯出中..." : "匯出 CSV"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] p-3 sm:p-4 rounded-2xl flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 font-sans">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full lg:w-auto py-1">
            <button
              onClick={() => setActiveTab('REPORTS')}
              className={`px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                activeTab === 'REPORTS' ? 'bg-[#1E293B] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-4 h-4" />
              心情報告清單
            </button>
            <button
              onClick={() => setActiveTab('ANALYTICS')}
              className={`px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                activeTab === 'ANALYTICS' ? 'bg-[#1E293B] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <Activity className="w-4 h-4" />
              圖表趨勢分析
            </button>
            <button
              onClick={() => setActiveTab('DIARIES')}
              className={`px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                activeTab === 'DIARIES' ? 'bg-[#1E293B] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <BookOpen className="w-4 h-4 text-amber-500" />
              📚 心靈日記管理
            </button>
            <button
              onClick={() => setActiveTab('PROFILES')}
              className={`px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                activeTab === 'PROFILES' ? 'bg-[#1E293B] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <Users className="w-4 h-4 text-emerald-500" />
              👤 學生檔案 (全校名冊)
            </button>
            <button
              onClick={() => setActiveTab('ALL_COMMENTS')}
              className={`px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                activeTab === 'ALL_COMMENTS' ? 'bg-[#1E293B] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-4 h-4 text-indigo-600" />
              💬 全校留言一覽
            </button>
            <button
              onClick={() => setActiveTab('PASSWORDS')}
              className={`px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                activeTab === 'PASSWORDS' ? 'bg-[#1E293B] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <Key className="w-4 h-4" />
              密碼安全管理
            </button>
            <button
              onClick={() => setActiveTab('LOGS')}
              className={`px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                activeTab === 'LOGS' ? 'bg-[#1E293B] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <Clock className="w-4 h-4" />
              登入安全日誌
            </button>
            <button
              onClick={() => setActiveTab('SPARKLE_ALERTS')}
              className={`px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                (activeTab === 'SPARKLE_ALERTS' || activeTab === 'PUSH_NOTIFICATIONS') ? 'bg-[#1E293B] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
              Sparkle 智能自動郵件警報中心
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {/* Export Interface */}
            <div className="border border-slate-200 rounded-xl px-2.5 py-1.5 bg-slate-50 flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
              <div className="flex items-center gap-1.5 w-full sm:w-auto justify-between sm:justify-start">
                <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">日期區間:</span>
                <input
                  type="date"
                  className="bg-transparent border-0 text-xs text-slate-700 font-bold focus:outline-none w-28 sm:w-auto"
                  value={exportStartDate}
                  onChange={(e) => setExportStartDate(e.target.value)}
                />
                <span className="text-[11px] font-bold text-slate-400">至</span>
                <input
                  type="date"
                  className="bg-transparent border-0 text-xs text-slate-700 font-bold focus:outline-none w-28 sm:w-auto"
                  value={exportEndDate}
                  onChange={(e) => setExportEndDate(e.target.value)}
                />
              </div>
              <button
                onClick={handleCSVExport}
                disabled={isExporting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] px-2.5 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer disabled:bg-slate-350 w-full sm:w-auto"
              >
                <Download className="w-3.5 h-3.5" />
                {isExporting ? "匯出中" : " CSV 匯出"}
              </button>
            </div>

            {/* Import CSV tool */}
            <label className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl cursor-pointer flex items-center justify-center gap-1 shadow hover:scale-105 transition-all w-full sm:w-auto text-center">
              <Upload className="w-3.5 h-3.5" />
              <span>批次匯入 CSV</span>
              <input
                type="file"
                accept=".csv"
                onChange={handleCSVUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>
      )}

      {/* CSV Import Progress Bar */}
      {uploadProgress.total > 0 && (
        <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl space-y-2 font-sans">
          <div className="flex justify-between text-xs font-black text-blue-700">
            <span>正在與 GCP Firestore 安全同步中...</span>
            <span>{uploadProgress.current} / {uploadProgress.total} 筆已完成</span>
          </div>
          <div className="w-full bg-blue-100 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-blue-600 h-full transition-all duration-150" 
              style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Render selected active Tab */}
      <AnimatePresence mode="wait">
        {(activeTab === 'REPORTS' || activeTab === 'ALL_COMMENTS') && (
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
          >
            <ReportList
              selectedClass={selectedClass}
              activeTab={activeTab}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              uniqueDates={uniqueDates}
              selectedDate={selectedDate}
              setSelectedDate={setSelectedDate}
              missingStudentsToday={missingStudentsToday}
              studentDirectoryList={studentDirectoryList}
              detailStudentId={detailStudentId}
              setDetailStudentId={setDetailStudentId}
              detailStudentReports={detailStudentReports}
              filteredData={filteredData}
              setActiveReportId={setActiveReportId}
              setActionText={setActionText}
              setActionModalVisible={setActionModalVisible}
              onAcknowledgeReport={onAcknowledgeReport}
              hasPermissionError={hasPermissionError}
              todayStr={todayStr}
              onOpenComprehensiveReport={(studentNo, studentClass, studentName) =>
                setComprehensiveReportTarget({ studentNumber: studentNo, studentClass: studentClass || selectedClass, studentName })
              }
            />
          </motion.div>
        )}

        {activeTab === 'ANALYTICS' && analyticsData && (
          <motion.div
            key="analytics"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
          >
            <Analytics
              reports={reports}
              analyticsData={analyticsData}
            />
          </motion.div>
        )}

        {activeTab === 'DIARIES' && selectedClass === 'GCCPS' && (
          <motion.div
            key="diaries_hub"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
          >
            <DiaryHub
              selectedClass={selectedClass}
              currentUser={currentUser}
              onOpenStudentReport={(studentNo) => setComprehensiveReportTarget({ studentNumber: studentNo, studentClass: selectedClass })}
            />
          </motion.div>
        )}

        {activeTab === 'PROFILES' && (
          <motion.div
            key="profiles"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
          >
            <StudentProfiles
              selectedClass={selectedClass}
              reports={reports}
              todayStr={todayStr}
              onOpenStudentReport={(studentNo, studentClass, studentName) => setComprehensiveReportTarget({ studentNumber: studentNo, studentClass, studentName })}
            />
          </motion.div>
        )}

        {activeTab === 'PASSWORDS' && selectedClass === 'GCCPS' && (
          <Passwords
            passwordsData={passwordsData}
            setPasswordsData={setPasswordsData}
            editingStudentPasswords={editingStudentPasswords}
            setEditingStudentPasswords={setEditingStudentPasswords}
            currentEditClass={currentEditClass}
            setCurrentEditClass={setCurrentEditClass}
            handleSavePasswords={handleSavePasswords}
            handleSaveStudentPasswords={handleSaveStudentPasswords}
            isSavingPass={isSavingPass}
          />
        )}

        {activeTab === 'LOGS' && selectedClass === 'GCCPS' && (
          <AuditLogs
            loginHistory={loginHistory}
            onRefresh={handleRefreshLogs}
          />
        )}

        {(activeTab === 'SPARKLE_ALERTS' || activeTab === 'PUSH_NOTIFICATIONS') && selectedClass === 'GCCPS' && (
          <motion.div
            key="sparkle_alert_center"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
          >
            <SparkleAlertCenter
              selectedClass={selectedClass}
              reports={reports}
              alertEmails={alertEmails}
              setAlertEmails={setAlertEmails}
              handleSaveAlertSettings={handleSaveAlertSettings}
              currentUser={currentUser}
              cachedAccessToken={cachedAccessToken}
              gmailCredentials={gmailCredentials}
              handleGoogleLogin={handleGoogleLogin}
              handleSaveOAuthCredentials={handleSaveOAuthCredentials}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Comprehensive Dual-Track Student Report Modal */}
      {comprehensiveReportTarget && (
        <DualTrackStudentReportModal
          visible={!!comprehensiveReportTarget}
          onClose={() => setComprehensiveReportTarget(null)}
          studentNumber={comprehensiveReportTarget.studentNumber}
          studentClass={comprehensiveReportTarget.studentClass}
          studentName={comprehensiveReportTarget.studentName || `學生 (${comprehensiveReportTarget.studentNumber})`}
          dailyMoodLogs={reports.filter((r) => {
            const cls = (r.class || r.班別 || '').toUpperCase();
            const num = String(r.studentNumber || r.學號 || '').trim();
            const targetCls = comprehensiveReportTarget.studentClass.toUpperCase();
            const targetNum = String(comprehensiveReportTarget.studentNumber).trim();
            return (
              (cls === targetCls || !targetCls) &&
              (num === targetNum || parseInt(num, 10) === parseInt(targetNum, 10))
            );
          })}
        />
      )}

      {/* Floating Back to Top Button */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            onClick={scrollToTop}
            className="fixed bottom-6 right-6 z-50 bg-gradient-to-r from-amber-500 to-orange-500 text-white p-3.5 rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center cursor-pointer border-2 border-white/80"
            title="返回頂部晨會控制台"
            aria-label="返回頂部晨會控制台"
          >
            <ArrowUp className="w-5 h-5 stroke-[2.5]" />
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
export default TeacherDashboard;
