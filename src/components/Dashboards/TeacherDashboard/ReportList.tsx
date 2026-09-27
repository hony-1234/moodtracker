import React, { useState, useMemo } from 'react';
import { 
  Shield, 
  Search, 
  AlertCircle, 
  CheckCircle, 
  AlertTriangle, 
  Activity, 
  HeartPulse, 
  Home,
  Calendar,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  User,
  Heart,
  MessageSquare,
  Sparkles,
  Smile,
  X
} from 'lucide-react';
import { analyzeTextNlp } from '../../../utils/sensitivityEngine';
import { getMoodColor, MOOD_EMOJIS } from '../../../constants/moodConstants';
import { getDisplayDate, formatDateObj } from '../../../utils/dateHelpers';
import { findStudentByClassAndNumber } from '../../../data/studentsRoster';
import { playCartoonSound } from '../../../utils/audioHelper';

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
  studentEmail?: string;
  email?: string;
  studentName?: string;
}

interface ReportListProps {
  selectedClass: string;
  activeTab?: string;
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
  onAcknowledgeReport?: (reportId: string, customNote?: string) => Promise<void>;
  soundEnabled?: boolean;
  hasPermissionError?: boolean;
  todayStr?: string;
  onOpenComprehensiveReport?: (studentNo: string, studentClass?: string, studentName?: string) => void;
}

export const ReportList: React.FC<ReportListProps> = ({
  selectedClass,
  activeTab,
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
  onAcknowledgeReport,
  soundEnabled = true,
  hasPermissionError,
  todayStr = formatDateObj(new Date()),
  onOpenComprehensiveReport,
}) => {
  // Collapsible state for missing students checklist
  const [isMissingListOpen, setIsMissingListOpen] = useState(false);
  // Collapsible state for resolved records
  const [isResolvedListOpen, setIsResolvedListOpen] = useState(false);
  // Filter toggle to quickly view only records with text comments
  const [filterCommentsOnly, setFilterCommentsOnly] = useState(false);

  // Sorted actual dates without '全部日期'
  const actualDates = useMemo(() => {
    const dates = uniqueDates.filter(d => d !== '全部日期');
    if (!dates.includes(todayStr)) {
      return [todayStr, ...dates];
    }
    return dates;
  }, [uniqueDates, todayStr]);

  const currentIdx = actualDates.indexOf(selectedDate);

  const handlePrevDay = () => {
    if (selectedDate === '全部日期') {
      setSelectedDate(todayStr);
      return;
    }
    if (currentIdx !== -1 && currentIdx < actualDates.length - 1) {
      setSelectedDate(actualDates[currentIdx + 1]);
    }
  };

  const handleNextDay = () => {
    if (selectedDate === '全部日期') {
      setSelectedDate(todayStr);
      return;
    }
    if (currentIdx > 0) {
      setSelectedDate(actualDates[currentIdx - 1]);
    }
  };

  // Group filteredData into:
  // 1. Priority (Unhandled red/yellow alerts, mood score < 3, personal notes, or explicit Pending)
  // 2. Regular Daily Feed (All student daily submissions and reflections)
  // 3. Resolved Follow-ups (Records where teacher explicitly recorded actionTaken)
  const { priorityItems, regularItems, resolvedItems } = useMemo(() => {
    const priority: ReportListItem[] = [];
    const regular: ReportListItem[] = [];
    const resolved: ReportListItem[] = [];

    filteredData.forEach(item => {
      // True teacher follow-up action recorded
      const isHandled = Boolean(item.actionTaken);
      if (isHandled) {
        resolved.push(item);
        return;
      }

      const commentText = (item.comment || item.有事情想向老師分享 || '').trim();
      const nlp = analyzeTextNlp(commentText);
      const score = parseInt(String(item.moodScore || item.心情指數 || '5')) || 5;
      const isCriticalAlert = nlp.level === 'red' || nlp.level === 'yellow';
      const isLowScore = score < 3;
      const isNote = /(心裡有事想告訴老師|想同老師講|想告訴老師|想同你講|秘密|救我|幫幫我)/i.test(commentText);
      const isExplicitPending = item.status === 'Pending';

      if (isCriticalAlert || isLowScore || isNote || isExplicitPending) {
        priority.push(item);
      } else {
        regular.push(item);
      }
    });

    return { priorityItems: priority, regularItems: regular, resolvedItems: resolved };
  }, [filteredData]);

  // Differentiate crisis red threats vs amber reminders in priorityItems
  const { redCountInPriority, amberCountInPriority } = useMemo(() => {
    let red = 0;
    let amber = 0;
    priorityItems.forEach(item => {
      const commentText = (item.comment || item.有事情想向老師分享 || '').trim();
      const nlp = analyzeTextNlp(commentText);
      if (nlp.level === 'red') {
        red++;
      } else {
        amber++;
      }
    });
    return { redCountInPriority: red, amberCountInPriority: amber };
  }, [priorityItems]);

  // Count items with text comments in regularItems
  const regularWithCommentsCount = useMemo(() => {
    return regularItems.filter(item => (item.comment || item.有事情想向老師分享 || '').trim() !== '').length;
  }, [regularItems]);

  // Display regular items: sort items with comments first, followed by score-only records
  const displayedRegularItems = useMemo(() => {
    let items = regularItems;
    if (filterCommentsOnly) {
      items = items.filter(item => (item.comment || item.有事情想向老師分享 || '').trim() !== '');
    }
    return [...items].sort((a, b) => {
      const commentA = (a.comment || a.有事情想向老師分享 || '').trim();
      const commentB = (b.comment || b.有事情想向老師分享 || '').trim();
      if (commentA && !commentB) return -1;
      if (!commentA && commentB) return 1;
      const numA = parseInt(String(a.studentNumber || a.學號 || '0')) || 0;
      const numB = parseInt(String(b.studentNumber || b.學號 || '0')) || 0;
      return numA - numB;
    });
  }, [regularItems, filterCommentsOnly]);

  // Handle open student history
  const handleOpenStudentDetail = (item: ReportListItem) => {
    const sNo = item.studentNumber || item.學號 || '';
    const sClass = item.class || item.班別 || selectedClass;
    const sName = item.studentName;
    if (onOpenComprehensiveReport) {
      onOpenComprehensiveReport(sNo, sClass, sName);
    } else {
      setDetailStudentId(detailStudentId === sNo ? null : sNo);
    }
  };
  // ==========================================
  // VIEW A: CLASS TEACHER DEDICATED LAYOUT
  // Warm theme aligned with student portal
  // ==========================================
  if (selectedClass !== 'GCCPS') {
    return (
      <div className="space-y-6 font-sans">
        {/* TOP FILTER & QUICK NAVIGATION BAR (WARM STUDENT PORTAL THEME) */}
        <div className="bg-white/95 border-2 border-amber-250 p-4 sm:p-5 rounded-3xl shadow-xs space-y-3.5">
          <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-3">
            {/* Quick Date Stepper & Picker */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              <button
                onClick={() => setSelectedDate(todayStr)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  selectedDate === todayStr
                    ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white shadow-sm shadow-amber-500/20 scale-[1.02]'
                    : 'bg-amber-100/70 hover:bg-amber-200/70 text-amber-950 border border-amber-300/60'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>🌟 今日 ({todayStr})</span>
              </button>

              <button
                onClick={() => setSelectedDate('全部日期')}
                className={`px-3 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  selectedDate === '全部日期'
                    ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white shadow-sm shadow-amber-500/20 scale-[1.02]'
                    : 'bg-amber-100/70 hover:bg-amber-200/70 text-amber-950 border border-amber-300/60'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>📅 全部歷史</span>
              </button>

              {/* Prev / Next Date Stepper */}
              <div className="flex items-center gap-0.5 bg-amber-50/80 border border-amber-200/90 rounded-xl p-1 shrink-0 shadow-3xs">
                <button
                  type="button"
                  onClick={handlePrevDay}
                  disabled={selectedDate === '全部日期' || (currentIdx !== -1 && currentIdx >= actualDates.length - 1)}
                  className="px-2 py-1.5 hover:bg-amber-200/70 rounded-lg text-amber-950 text-xs font-black disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-all flex items-center gap-0.5"
                  title="切換至前一日"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">前一日</span>
                </button>

                <select
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-transparent text-xs font-black text-amber-950 focus:outline-none cursor-pointer py-1 px-1.5 max-w-[125px]"
                >
                  <option value={todayStr}>今日 ({todayStr})</option>
                  <option value="全部日期">全部歷史日期</option>
                  {actualDates.filter(d => d !== todayStr).map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleNextDay}
                  disabled={selectedDate === '全部日期' || currentIdx <= 0}
                  className="px-2 py-1.5 hover:bg-amber-200/70 rounded-lg text-amber-950 text-xs font-black disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-all flex items-center gap-0.5"
                  title="切換至後一日"
                >
                  <span className="hidden sm:inline">後一日</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Multi-field search box */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-amber-600/70 absolute left-3 top-3" />
              <input
                type="search"
                placeholder="搜尋學生姓名、學號或留言內容..."
                className="w-full h-10 pl-9 pr-8 bg-amber-50/60 border border-amber-250 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 text-xs font-bold text-slate-800 placeholder-amber-800/40"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Sub-bar: Status Indicators & Interactive Filter Chips */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-amber-200/60 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-amber-950 font-bold text-xs">
                目前檢視：
                <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md font-mono font-black ml-1">
                  {selectedDate === todayStr ? `今日 (${todayStr})` : selectedDate}
                </span>
              </span>

              {/* Quick Filter Chips */}
              <button
                type="button"
                onClick={() => setFilterCommentsOnly(false)}
                className={`text-[11px] font-black px-2.5 py-1 rounded-xl border cursor-pointer transition-all flex items-center gap-1 ${
                  !filterCommentsOnly
                    ? 'bg-amber-600 text-white border-amber-700 shadow-2xs'
                    : 'bg-white hover:bg-amber-100 text-amber-950 border-amber-250'
                }`}
              >
                <span>📋 全部 ({filteredData.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setFilterCommentsOnly(!filterCommentsOnly)}
                className={`text-[11px] font-black px-2.5 py-1 rounded-xl border cursor-pointer transition-all flex items-center gap-1 ${
                  filterCommentsOnly
                    ? 'bg-amber-600 text-white border-amber-700 shadow-2xs'
                    : 'bg-white hover:bg-amber-100 text-amber-950 border-amber-250'
                }`}
                title="切換僅看有文字留言之記錄"
              >
                <MessageSquare className="w-3 h-3" />
                <span>僅看有留言 ({regularWithCommentsCount})</span>
              </button>

              {priorityItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('priority-alerts-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="bg-rose-100 hover:bg-rose-200 text-rose-800 border border-rose-300 text-[11px] font-black px-2.5 py-1 rounded-xl cursor-pointer transition-all flex items-center gap-1 animate-pulse"
                >
                  <AlertCircle className="w-3 h-3 text-rose-600" />
                  <span>需優先關注 ({priorityItems.length})</span>
                </button>
              )}
            </div>

            {/* Missing Students Tracker Button */}
            {missingStudentsToday.length > 0 ? (
              <button
                onClick={() => setIsMissingListOpen(!isMissingListOpen)}
                className="bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-250 px-3 py-1 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer transition-all text-xs"
              >
                <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                <span>⏳ 今日尚有 {missingStudentsToday.length} 人未登記</span>
                {isMissingListOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            ) : (
              <span className="bg-emerald-50 text-emerald-800 border border-emerald-250 px-2.5 py-1 rounded-xl font-bold flex items-center gap-1 text-[11px]">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                全班今日已全員填報
              </span>
            )}
          </div>

          {/* Quick Graphical Anchor Navigation Strip */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-2 border-t border-amber-100">
            <span className="text-[11px] font-black text-amber-900/60 shrink-0 flex items-center gap-1">
              <span>🧭</span>
              <span>快速跳轉：</span>
            </span>
            {redCountInPriority > 0 && (
              <button
                type="button"
                onClick={() => {
                  playCartoonSound('click');
                  const el = document.getElementById('priority-alerts-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="bg-rose-100 hover:bg-rose-200 text-rose-800 border border-rose-300 text-[11px] font-black px-2.5 py-1 rounded-xl cursor-pointer transition-all flex items-center gap-1 shrink-0 animate-pulse active:scale-95"
              >
                <span>🚨 危機介入 ({redCountInPriority})</span>
              </button>
            )}
            {amberCountInPriority > 0 && (
              <button
                type="button"
                onClick={() => {
                  playCartoonSound('click');
                  const el = document.getElementById('priority-alerts-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-[11px] font-black px-2.5 py-1 rounded-xl cursor-pointer transition-all flex items-center gap-1 shrink-0 active:scale-95"
              >
                <span>💛 身心關注 ({amberCountInPriority} · 免寫報告)</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playCartoonSound('click');
                const el = document.getElementById('regular-daily-wall');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-[11px] font-black px-2.5 py-1 rounded-xl cursor-pointer transition-all flex items-center gap-1 shrink-0 active:scale-95"
            >
              <span>💬 今日心得牆 ({displayedRegularItems.length})</span>
            </button>
            {resolvedItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  playCartoonSound('click');
                  setIsResolvedListOpen(true);
                  setTimeout(() => {
                    const el = document.getElementById('resolved-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }, 50);
                }}
                className="bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300 text-[11px] font-black px-2.5 py-1 rounded-xl cursor-pointer transition-all flex items-center gap-1 shrink-0 active:scale-95"
              >
                <span>💮 已跟進關懷 ({resolvedItems.length})</span>
              </button>
            )}
            {missingStudentsToday.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  playCartoonSound('click');
                  setIsMissingListOpen(true);
                }}
                className="bg-orange-100 hover:bg-orange-200 text-orange-900 border border-orange-300 text-[11px] font-black px-2.5 py-1 rounded-xl cursor-pointer transition-all flex items-center gap-1 shrink-0 active:scale-95"
              >
                <span>⏳ 未登記 ({missingStudentsToday.length})</span>
              </button>
            )}
          </div>

          {/* Collapsible Missing Students Checklist */}
          {isMissingListOpen && missingStudentsToday.length > 0 && (
            <div className="bg-rose-50/80 border border-rose-200 p-3.5 rounded-2xl animate-fade-in">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-black text-rose-900">
                  📋 今日尚未提交心情指數之學生座號 ({missingStudentsToday.length} 位)：
                </p>
                <span className="text-[10px] text-rose-600 font-bold">請於早讀或班主任課關懷提醒</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {missingStudentsToday.map(num => {
                  const roster = findStudentByClassAndNumber(selectedClass, String(num));
                  return (
                    <span
                      key={num}
                      className="bg-white border border-rose-200 text-rose-900 font-black text-xs px-2.5 py-1 rounded-lg shadow-3xs flex items-center gap-1"
                    >
                      <span>{num} 號</span>
                      {roster && <span className="text-slate-600 font-bold">{roster.chineseName}</span>}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Detailed Student Timeline overlay container if chosen via inline */}
        {detailStudentId && (
          <div className="bg-[#FAF7F0] border-2 border-amber-300 p-5 md:p-6 rounded-3xl space-y-4 shadow-sm">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-black text-amber-950 flex items-center gap-2">
                  <span>📊</span> 座號 {detailStudentId} 號 同學的詳細歷史心軌
                </h3>
                <p className="text-xs text-amber-800/80 font-bold mt-0.5">顯示本班該生全部歷史登錄與導師跟進記錄</p>
              </div>
              <button
                onClick={() => setDetailStudentId(null)}
                className="bg-white hover:bg-amber-100 text-amber-900 border border-amber-200 px-3.5 py-1.5 rounded-xl text-xs font-black shadow-3xs cursor-pointer transition-all"
              >
                關閉心軌
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {detailStudentReports.map(h => {
                const commentText = h.comment || h.有事情想向老師分享 || "";
                const hNlp = analyzeTextNlp(commentText);
                const wL = hNlp.level;
                const scr = parseInt(String(h.moodScore || h.心情指數 || "5")) || 5;
                return (
                  <div key={h.id} className="bg-white p-4 rounded-2xl border border-amber-200/90 shadow-3xs">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-black bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-md">
                        📅 {getDisplayDate(h)}
                      </span>
                      <span 
                        style={{ color: getMoodColor(scr) }}
                        className="text-xs font-black flex items-center gap-1"
                      >
                        <span>{MOOD_EMOJIS[scr]?.emoji || '😊'}</span>
                        心情：{scr} / 10
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 font-bold leading-relaxed">
                      {commentText ? `「${commentText}」` : <span className="text-slate-400 italic font-medium">當日未填寫留言。</span>}
                    </p>
                    {wL !== 'none' && (
                      <span className={`inline-block mt-2 text-[10px] font-black px-2 py-0.5 rounded-full ${
                        wL === 'red' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                      }`}>
                        系統關注標記 [{
                          wL === 'red' ? '🚨 嚴重預警' :
                          (hNlp.category === 'family_crisis' ? '🏥 親友變故' :
                           hNlp.category === 'mental_health' ? '💛 身心壓力' :
                           hNlp.category === 'bullying' ? '⚠️ 疑似霸警' : '關注留言')
                        }]
                      </span>
                    )}
                    {h.actionTaken && (
                      <div className="mt-2 text-[10px] bg-slate-50 p-2 rounded-lg text-slate-600 font-bold border border-slate-200">
                        ✅ 導師跟進：{h.actionTaken}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TIER 1: PRIORITIZED ATTENTION & CRITICAL ALERTS (TOP TIER) */}
        {priorityItems.length > 0 && (
          <div id="priority-alerts-section" className="bg-amber-50/40 border-2 border-amber-300/80 rounded-3xl p-5 md:p-6 shadow-xs space-y-4 font-sans scroll-mt-24">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-amber-200">
              <div>
                <h3 className="text-lg font-black text-amber-950 flex items-center gap-2">
                  <span>{redCountInPriority > 0 ? '🚨' : '💛'}</span>
                  需班導師關注之學生心聲 ({priorityItems.length} 位同學)
                </h3>
                <p className="text-xs text-amber-800 font-bold mt-0.5">
                  系統根據情緒指數 (≤4分)、身心健康/家庭變故/疑似霸凌或特別留言，自動置頂提醒。黃色/琥珀關注知悉即可，無須撰寫報告；若遇重大危機請登記處置。
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {redCountInPriority > 0 && (
                  <span className="bg-rose-600 text-white text-xs font-black px-3 py-1 rounded-full shadow-2xs animate-pulse">
                    🚨 {redCountInPriority} 筆重大危機待約談
                  </span>
                )}
                {amberCountInPriority > 0 && (
                  <span className="bg-amber-200 text-amber-950 text-xs font-black px-3 py-1 rounded-full border border-amber-300">
                    💛 {amberCountInPriority} 筆知悉即可 · 免寫報告
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-3.5">
              {priorityItems.map(item => {
                const score = parseInt(String(item.moodScore || item.心情指數 || "5")) || 5;
                const commentText = item.comment || item.有事情想向老師分享 || "";
                const itemNlp = analyzeTextNlp(commentText);
                const warningLevel = itemNlp.level;
                const isRedCrisis = warningLevel === 'red';
                const rClass = item.class || item.班別 || selectedClass;
                const rNo = item.studentNumber || item.學號 || '';
                const roster = findStudentByClassAndNumber(rClass, rNo);

                // Decide warning badge
                let warningBadge = null;
                if (warningLevel === 'red') {
                  warningBadge = (
                    <span className="bg-red-500 text-white text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 animate-pulse shadow-2xs">
                      <AlertCircle className="w-3 h-3" /> 🚨 嚴重安全隱患警告
                    </span>
                  );
                } else if (warningLevel === 'yellow') {
                  if (itemNlp.category === 'family_crisis') {
                    warningBadge = (
                      <span className="bg-purple-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-2xs">
                        <Home className="w-3 h-3" /> 🏥 親友重大健康/變故
                      </span>
                    );
                  } else if (itemNlp.category === 'mental_health') {
                    warningBadge = (
                      <span className="bg-amber-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-2xs">
                        <HeartPulse className="w-3 h-3" /> 💛 身心高度壓力關注
                      </span>
                    );
                  } else if (itemNlp.category === 'bullying') {
                    warningBadge = (
                      <span className="bg-orange-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-2xs">
                        <AlertTriangle className="w-3 h-3" /> ⚠️ 疑似霸凌或被孤立
                      </span>
                    );
                  } else {
                    warningBadge = (
                      <span className="bg-amber-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-2xs">
                        <AlertTriangle className="w-3 h-3" /> 💬 疑似特殊言論
                      </span>
                    );
                  }
                } else if (score < 3) {
                  warningBadge = (
                    <span className="bg-rose-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-2xs animate-pulse">
                      <Heart className="w-3 h-3" /> 📉 低情緒狀態預警 ({score}分 &lt; 3)
                    </span>
                  );
                } else if (score <= 4) {
                  warningBadge = (
                    <span className="bg-orange-500 text-white text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-2xs">
                      <Heart className="w-3 h-3" /> 📉 心情欠佳提醒 ({score}分)
                    </span>
                  );
                } else {
                  warningBadge = (
                    <span className="bg-indigo-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-2xs">
                      <MessageSquare className="w-3 h-3" /> 💭 學生心聲留言
                    </span>
                  );
                }

                return (
                  <div
                    key={item.id}
                    className={`bg-white border-2 ${
                      isRedCrisis ? 'border-rose-400 bg-rose-50/10' : 'border-amber-300/90 bg-amber-50/20'
                    } rounded-2xl p-4 sm:p-5 shadow-sm hover:shadow-md transition-all space-y-3`}
                  >
                    {/* Student Identity and Score Header */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-2.5 border-b border-slate-100">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="bg-amber-100 text-amber-950 border border-amber-300 font-black text-xs px-2.5 py-1 rounded-xl">
                          {rNo ? `${rNo} 號` : '同學'}
                        </span>
                        <span className="text-sm font-black text-slate-900">
                          {roster ? `${roster.chineseName} (${roster.englishName})` : (item.studentName || '同學')}
                        </span>
                        {roster?.studentId && (
                          <span className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono font-bold">
                            {roster.studentId}
                          </span>
                        )}
                        <span className="text-xs text-slate-400 font-bold ml-1">
                          📅 {getDisplayDate(item)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {warningBadge}
                        {!isRedCrisis && (
                          <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black px-2 py-0.5 rounded-full shadow-3xs">
                            👀 知悉即可 · 免填報告
                          </span>
                        )}
                        <span
                          style={{ backgroundColor: getMoodColor(score) + '22', borderColor: getMoodColor(score), color: getMoodColor(score) }}
                          className="border font-black text-xs px-2.5 py-1 rounded-xl flex items-center gap-1"
                        >
                          <span>{MOOD_EMOJIS[score]?.emoji || '😊'}</span>
                          <span>心情 {score} / 10</span>
                        </span>
                      </div>
                    </div>

                    {/* Student Comment Body */}
                    <div className={`${
                      isRedCrisis ? 'bg-rose-50/50 border-rose-250/70 text-rose-950' : 'bg-amber-50/40 border-amber-200/80 text-amber-950'
                    } border p-3.5 rounded-2xl`}>
                      <p className="text-sm font-black leading-relaxed">
                        {commentText ? `「${commentText}」` : <span className="text-slate-400 italic font-medium">該學生今天無留言，但情緒指數偏低。</span>}
                      </p>
                    </div>

                    {/* Action Bar */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pt-1">
                      <span className={`text-xs font-bold flex items-center gap-1 ${
                        isRedCrisis ? 'text-rose-800' : 'text-amber-800'
                      }`}>
                        {isRedCrisis ? (
                          <>
                            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                            重大危機言論預警，請儘快實施約談干預並記錄。
                          </>
                        ) : (
                          <>
                            <span>👀</span>
                            班導師知悉關心即可，無須填寫處理報告。
                          </>
                        )}
                      </span>

                      <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
                        <button
                          onClick={() => handleOpenStudentDetail(item)}
                          className="bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-250 font-bold text-xs px-3 py-1.5 rounded-xl cursor-pointer transition-all flex items-center gap-1"
                        >
                          <User className="w-3.5 h-3.5 text-amber-700" />
                          <span>查看心軌</span>
                        </button>

                        {!isRedCrisis ? (
                          <>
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
                              className="bg-amber-500 hover:bg-amber-600 text-white font-black text-xs px-3.5 py-1.5 rounded-xl cursor-pointer shadow-2xs hover:scale-[1.02] transition-all flex items-center gap-1"
                              title="確認已看閱此留言，無須填寫報告"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>👁️ 班導師確認已閱</span>
                            </button>
                            <button
                              onClick={() => {
                                setActiveReportId(item.id);
                                setActionText('');
                                setActionModalVisible(true);
                              }}
                              className="bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs px-2.5 py-1.5 rounded-xl cursor-pointer transition-all flex items-center gap-1"
                              title="選填：若想額外記錄簡短關懷筆記可點擊"
                            >
                              <span>✏️ 附加備註 (選填)</span>
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => {
                              setActiveReportId(item.id);
                              setActionText('');
                              setActionModalVisible(true);
                            }}
                            className="bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 text-white font-black text-xs px-3.5 py-1.5 rounded-xl cursor-pointer shadow-2xs hover:scale-[1.02] transition-all flex items-center gap-1"
                          >
                            <span>✍️ 填寫約談/處理進展</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TIER 2: GENERAL STUDENT FEED (DAILY SHARING & REFLECTIONS) */}
        <div id="regular-daily-wall" className="bg-white/95 border-2 border-amber-250 rounded-3xl p-5 md:p-6 shadow-xs space-y-4 font-sans scroll-mt-24">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-amber-200">
            <div>
              <h3 className="text-lg font-black text-amber-950 flex items-center gap-2">
                <span>🌱</span> 今日班級日常心得與生活分享 ({displayedRegularItems.length} 則)
              </h3>
              <p className="text-xs text-amber-800/80 font-bold mt-0.5">
                同學們分享的校園生活、學習收穫、友誼點滴與心情日記。
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setFilterCommentsOnly(!filterCommentsOnly)}
                className={`text-xs font-black px-3 py-1.5 rounded-full border cursor-pointer transition-all flex items-center gap-1.5 ${
                  filterCommentsOnly
                    ? 'bg-amber-600 text-white border-amber-700 shadow-2xs'
                    : 'bg-amber-100 hover:bg-amber-200 text-amber-950 border-amber-300'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{filterCommentsOnly ? `僅看有留言 (${regularWithCommentsCount})` : `全部記錄 (${regularItems.length})`}</span>
              </button>
              <span className="text-xs font-black text-amber-900 bg-amber-100 px-3 py-1 rounded-full border border-amber-300 hidden sm:inline-block">
                班級心情牆
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {displayedRegularItems.map(item => {
              const score = parseInt(String(item.moodScore || item.心情指數 || "5")) || 5;
              const commentText = item.comment || item.有事情想向老師分享 || "";
              const rClass = item.class || item.班別 || selectedClass;
              const rNo = item.studentNumber || item.學號 || '';
              const roster = findStudentByClassAndNumber(rClass, rNo);

              return (
                <div
                  key={item.id}
                  className="bg-white/95 border-2 border-amber-200/90 hover:border-amber-400 p-4 rounded-2xl shadow-3xs hover:shadow-xs transition-all flex flex-col justify-between space-y-3 group"
                >
                  {/* Top: Student badge + Mood circular halo */}
                  <div className="flex justify-between items-center gap-2 pb-2.5 border-b border-amber-100">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-full bg-amber-50 border-2 border-amber-200/80 flex items-center justify-center text-xl shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                        <span>{MOOD_EMOJIS[score]?.emoji || '😊'}</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="bg-amber-100 text-amber-950 font-black text-xs px-2 py-0.5 rounded-lg border border-amber-250">
                            {rNo ? `${rNo} 號` : '同學'}
                          </span>
                          <span className="text-xs font-black text-slate-800">
                            {roster ? `${roster.chineseName} (${roster.englishName})` : (item.studentName || '同學')}
                          </span>
                        </div>
                        <span className="text-[10px] text-amber-900/60 font-bold block mt-0.5">
                          📅 {getDisplayDate(item)}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span
                        style={{ backgroundColor: getMoodColor(score) + '18', color: getMoodColor(score), borderColor: getMoodColor(score) + '50' }}
                        className="font-black text-xs px-2.5 py-1 rounded-xl border flex items-center gap-1 shadow-3xs"
                      >
                        <span>{score} / 10 分</span>
                      </span>
                    </div>
                  </div>

                  {/* Comment Diary Sticky Note */}
                  <div className={`p-3.5 rounded-2xl border flex-1 transition-all ${
                    commentText 
                      ? 'bg-amber-50/80 border-amber-250 text-slate-900 shadow-3xs' 
                      : 'bg-slate-50/60 border-slate-200/70 text-slate-400'
                  }`}>
                    {commentText ? (
                      <p className="text-xs font-bold text-slate-800 leading-relaxed flex items-start gap-1.5">
                        <span className="text-amber-500 shrink-0 mt-0.5">💬</span>
                        <span>「{commentText}」</span>
                      </p>
                    ) : (
                      <p className="text-xs italic font-medium text-slate-400">
                        該同學今日僅完成心情評分，未額外撰寫文字留言。
                      </p>
                    )}
                  </div>

                  {/* If actionTaken exists, show authentic rubber stamp */}
                  {item.actionTaken && (
                    <div className="bg-emerald-50/90 border border-emerald-300 p-2.5 rounded-xl flex items-center justify-between text-[11px] shadow-3xs">
                      <span className="font-bold text-emerald-900 truncate mr-2">
                        💮 導師關懷已完成：{item.actionTaken}
                      </span>
                      <span className="bg-emerald-200 text-emerald-900 text-[9px] font-black px-1.5 py-0.5 rounded tracking-wider shrink-0">
                        STAMPED
                      </span>
                    </div>
                  )}

                  {/* Quick Card Footer */}
                  <div className="flex justify-between items-center pt-0.5 text-[11px]">
                    <span className="text-emerald-700 font-bold flex items-center gap-1">
                      <Smile className="w-3.5 h-3.5 text-emerald-600" />
                      <span>心情平穩記錄</span>
                    </span>
                    <button
                      onClick={() => handleOpenStudentDetail(item)}
                      className="text-amber-900 hover:text-amber-950 font-black hover:underline cursor-pointer flex items-center gap-0.5"
                    >
                      <span>查看心軌 →</span>
                    </button>
                  </div>
                </div>
              );
            })}

            {displayedRegularItems.length === 0 && regularItems.length > 0 && filterCommentsOnly && (
              <div className="col-span-full py-8 text-center bg-amber-50/50 rounded-2xl border border-dashed border-amber-200 space-y-2">
                <p className="text-xs font-bold text-amber-900">
                  所選日期之 {regularItems.length} 位同學皆為純評分登記，暫無填寫文字留言。
                </p>
                <button
                  onClick={() => setFilterCommentsOnly(false)}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl cursor-pointer"
                >
                  切換顯示全部登記記錄
                </button>
              </div>
            )}

            {regularItems.length === 0 && priorityItems.length === 0 && resolvedItems.length === 0 && (
              <div className="col-span-full py-12 text-center bg-amber-50/40 rounded-2xl border border-dashed border-amber-200 space-y-3">
                <span className="text-4xl block">🌻</span>
                <p className="text-amber-950 font-black text-sm">
                  {selectedDate === todayStr ? '今日班級尚無學生提交留言內容' : '所選條件下無符合的留言記錄'}
                </p>
                <p className="text-xs text-amber-800/70 font-bold">
                  可點擊下方按鈕瀏覽過往心情報告
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {(() => {
                    const latestDate = uniqueDates.find(d => d !== '全部日期' && d !== todayStr);
                    return latestDate ? (
                      <button
                        onClick={() => setSelectedDate(latestDate)}
                        className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>切換至最近有記錄日期 ({latestDate})</span>
                      </button>
                    ) : null;
                  })()}
                  {selectedDate !== '全部日期' && (
                    <button
                      onClick={() => setSelectedDate('全部日期')}
                      className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>切換至全部歷史紀錄</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* TIER 3: RESOLVED FOLLOW-UP RECORDS (COLLAPSIBLE) */}
        {resolvedItems.length > 0 && (
          <div id="resolved-section" className="bg-slate-50/90 border-2 border-emerald-250/80 rounded-2xl p-4 font-sans scroll-mt-24">
            <button
              onClick={() => setIsResolvedListOpen(!isResolvedListOpen)}
              className="w-full flex justify-between items-center text-left cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="text-base">💮</span>
                <span className="text-xs font-black text-slate-800">
                  已完成約談與輔導處置之記錄 ({resolvedItems.length} 則)
                </span>
              </div>
              <span className="text-xs text-slate-500 font-bold flex items-center gap-1">
                {isResolvedListOpen ? '收合' : '展開檢視'}
                {isResolvedListOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </span>
            </button>

            {isResolvedListOpen && (
              <div className="space-y-2.5 mt-3 pt-3 border-t border-slate-200">
                {resolvedItems.map(item => {
                  const commentText = item.comment || item.有事情想向老師分享 || "";
                  const rClass = item.class || item.班別 || selectedClass;
                  const rNo = item.studentNumber || item.學號 || '';
                  const roster = findStudentByClassAndNumber(rClass, rNo);

                  return (
                    <div key={item.id} className="bg-white p-3.5 rounded-xl border border-emerald-200 shadow-3xs text-xs relative overflow-hidden">
                      <div className="flex justify-between items-center mb-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="bg-amber-100 text-amber-950 font-black text-xs px-2 py-0.5 rounded-md">
                            {rNo ? `${rNo}號` : '同學'}
                          </span>
                          <span className="font-black text-slate-800">
                            {roster ? `${roster.chineseName} (${roster.englishName})` : (item.studentName || '同學')}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono ml-1">📅 {getDisplayDate(item)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="border border-emerald-300 bg-emerald-50 text-emerald-800 font-black text-[10px] px-2 py-0.5 rounded-full shadow-3xs flex items-center gap-1">
                            <span>💮</span>
                            <span>跟進完成 ({item.resolvedBy || '導師團隊'})</span>
                          </span>
                        </div>
                      </div>
                      <p className="text-slate-600 italic bg-amber-50/50 p-2 rounded-lg border border-amber-100">
                        「{commentText || '無留言'}」
                      </p>
                      {item.actionTaken && (
                        <p className="text-emerald-950 font-bold mt-2 bg-emerald-50/70 p-2 rounded-lg border border-emerald-200 flex items-start gap-1">
                          <span className="text-emerald-600">{item.actionTaken.includes('已看閱') ? '👁️' : '✍️'}</span>
                          <span>{item.actionTaken.includes('已看閱') ? '導師看閱紀錄：' : '導師跟進紀錄：'}{item.actionTaken}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // VIEW B: GCCPS HEADMASTER / ADMIN VIEW
  // Administrative sidebar + matrix
  // ==========================================
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start font-sans">
      
      {/* LEFT CONSOLE - SIDE LIST FILTER & STUDENT LIST */}
      <div className="md:col-span-1 space-y-4 font-sans">
        
        {/* SEARCH PINPOINT */}
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2.5">精準篩選</h4>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
            <input
              type="search"
              placeholder="搜尋學生學號..."
              className="w-full h-11 pl-9 pr-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 text-xs font-bold text-slate-800"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* CHOOSE REGISTERED DATES */}
        {(selectedClass !== 'GCCPS' || activeTab === 'ALL_COMMENTS') && (
          <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2.5">登記日期篩選</h4>
            <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
              {uniqueDates.map(d => {
                const isSel = selectedDate === d;
                return (
                  <button
                    key={d}
                    onClick={() => setSelectedDate(d)}
                    className={`w-full text-left px-3 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      isSel ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TODAY'S UNSUBMITTED STUDENTS FOR CLASS */}
        {selectedClass !== 'GCCPS' && (
          <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm">
            <h4 className="text-xs font-bold text-rose-500 uppercase tracking-widest mb-2.5 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" />
              今日尚未登分學生 (快速追蹤)
            </h4>
            {(() => {
              const missingStudents = missingStudentsToday;

              if (missingStudents.length === 0) {
                return (
                  <div className="bg-emerald-50 text-emerald-700 text-xs font-bold p-3 rounded-xl flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    太棒了！全班今日已全數完成登錄。
                  </div>
                );
              }

              return (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {missingStudents.map(num => (
                    <span key={num} className="bg-rose-50 border border-rose-200 text-rose-700 font-extrabold text-[11px] px-2.5 py-1 rounded-lg">
                      {num} 號
                    </span>
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {/* ACTIVE STUDENT DIRECTORY BRIEF */}
        {selectedClass !== 'GCCPS' && (
          <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2.5">
              全班學生通訊名單 ({studentDirectoryList.length} 人)
            </h4>
            <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
              {studentDirectoryList.map(st => (
                <button
                  key={st.studentNo}
                  onClick={() => setDetailStudentId(detailStudentId === st.studentNo ? null : st.studentNo)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                    detailStudentId === st.studentNo 
                      ? 'bg-slate-100 border-slate-300' 
                      : 'bg-white border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <p className="text-xs font-black text-slate-800">{st.studentNo} 號 同學</p>
                    <p className="text-[10px] text-slate-400">總體心情提交共 {st.totalEntries} 次</p>
                  </div>
                  <span 
                    style={{ backgroundColor: getMoodColor(st.avgScore) }}
                    className="text-white text-[10px] font-black px-2 py-0.5 rounded"
                  >
                    均 {st.avgScore}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* RIGHT CONSOLE - CARD PRESENTATION */}
      <div className="md:col-span-3 space-y-4 font-sans">
        {/* Detailed Student Timeline overlay container if chosen */}
        {detailStudentId && (
          <div className="bg-[#EEF2F6] border-2 border-slate-300 p-6 rounded-2xl space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-black text-slate-800">📊 學號 {detailStudentId} 同學的詳細歷史心軌</h3>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">顯示本班級中該學生的所有登記日程與備註記錄</p>
              </div>
              <button
                onClick={() => setDetailStudentId(null)}
                className="bg-white hover:bg-slate-100 px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm cursor-pointer"
              >
                關閉詳情
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {detailStudentReports.map(h => {
                const commentText = h.comment || h.有事情想向老師分享 || "";
                const hNlp = analyzeTextNlp(commentText);
                const wL = hNlp.level;
                const scr = parseInt(String(h.moodScore || h.心情指數 || "5"));
                return (
                  <div key={h.id} className="bg-white p-4 rounded-xl border border-slate-200">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-xs font-black bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                        {getDisplayDate(h)}
                      </span>
                      <span 
                        style={{ color: getMoodColor(scr) }}
                        className="text-xs font-black"
                      >
                        心情：{scr} / 10
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 italic">
                      「{commentText || "今日無填寫留言內容。"}」
                    </p>
                    {wL !== 'none' && (
                      <span className={`block mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full w-max ${
                        wL === 'red' ? 'bg-red-100 text-red-700' :
                        (hNlp.category === 'family_crisis' ? 'bg-purple-100 text-purple-700' :
                         hNlp.category === 'mental_health' ? 'bg-amber-100 text-amber-700' :
                         hNlp.category === 'bullying' ? 'bg-orange-100 text-orange-700' :
                         hNlp.category === 'distress' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700')
                      }`}>
                        系統標記預警 [{
                          wL === 'red' ? '紅色高危言論' :
                          (hNlp.category === 'family_crisis' ? '親友健康變故' :
                           hNlp.category === 'mental_health' ? '身心高度壓力' :
                           hNlp.category === 'bullying' ? '疑似霸凌' :
                           hNlp.category === 'distress' ? '常態學業疲累' : '關注留言')
                        }]
                      </span>
                    )}
                    {h.actionTaken && (
                      <div className="mt-2 text-[10px] bg-slate-50 p-2 rounded-lg text-slate-500 font-bold">
                        跟進作法：{h.actionTaken}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Mood Reports Matrix */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-6">
            <h4 className="text-sm font-black text-[#0F172A] tracking-wider uppercase">
              {activeTab === 'ALL_COMMENTS' ? '💬 全校學生心情留言一覽' : '🚨 危機與身心關注事件一覽'}
            </h4>
            <span className="text-xs font-extrabold text-[#64748B] bg-slate-100 px-2.5 py-1.5 rounded-lg border border-slate-200">
              目前符合搜尋數據：{filteredData.length} 筆
            </span>
          </div>

          <div className="space-y-4">
            {filteredData.map(item => {
              const score = parseInt(String(item.moodScore || item.心情指數 || "5"));
              const commentText = item.comment || item.有事情想向老師分享 || "";
              const itemNlp = analyzeTextNlp(commentText);
              const warningLevel = itemNlp.level;
              const isResolved = item.status === "Resolved";

              // Decide warning visuals
              let warningBadge = null;
              let cardBackground = "bg-white border-slate-200";

              if (!isResolved) {
                if (warningLevel === 'red') {
                  warningBadge = <span className="bg-red-100 text-red-700 text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> 🚨 嚴重安全隱患警告</span>;
                  cardBackground = "bg-red-50/50 border-red-300";
                } else if (warningLevel === 'yellow') {
                  if (itemNlp.category === 'family_crisis') {
                    warningBadge = <span className="bg-purple-100 text-purple-700 text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1"><Home className="w-3.5 h-3.5" /> 🏥 親友健康/重大變故</span>;
                    cardBackground = "bg-purple-50/50 border-purple-300";
                  } else if (itemNlp.category === 'mental_health') {
                    warningBadge = <span className="bg-amber-100 text-amber-700 text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1"><HeartPulse className="w-3.5 h-3.5" /> 💛 身心健康/壓力關注</span>;
                    cardBackground = "bg-amber-50/50 border-amber-300";
                  } else if (itemNlp.category === 'bullying') {
                    warningBadge = <span className="bg-orange-100 text-orange-700 text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> ⚠️ 疑似霸凌或被孤立</span>;
                    cardBackground = "bg-orange-50/50 border-orange-300";
                  } else {
                    warningBadge = <span className="bg-amber-100 text-amber-700 text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> 💬 疑似不當言論</span>;
                    cardBackground = "bg-amber-50/50 border-amber-300";
                  }
                } else if (warningLevel === 'green') {
                  warningBadge = <span className="bg-emerald-100 text-emerald-700 text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1"><Activity className="w-3.5 h-3.5" /> 輕微學業疲累</span>;
                  cardBackground = "bg-emerald-50/50 border-emerald-300";
                }
              }

              return (
                <div 
                  key={item.id}
                  className={`p-5 border-2 rounded-2xl transition-all shadow-sm flex flex-col justify-between ${cardBackground} ${
                    isResolved ? 'opacity-50' : ''
                  }`}
                >
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 mb-3 border-b border-dashed border-slate-200">
                    <div>
                      {(() => {
                        const rClass = item.class || item.班別 || selectedClass;
                        const rNo = item.studentNumber || item.學號 || '';
                        const roster = findStudentByClassAndNumber(rClass, rNo);
                        return (
                          <span className="text-sm font-black text-[#0F172A]">
                            {`${rClass} 班 `}
                            {rNo ? `${rNo} 號 ` : ''}
                            {roster ? `${roster.chineseName} (${roster.englishName})` : (item.studentName || '同學')}
                            {roster?.studentId && (
                              <span className="text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-mono font-bold ml-1.5">
                                {roster.studentId}
                              </span>
                            )}
                          </span>
                        );
                      })()}
                      {(item.studentEmail || item.email) && (
                        <span className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-md ml-1.5 font-mono font-bold inline-flex items-center gap-1" title="學生 Gmail 帳號">
                          📧 {item.studentEmail || item.email}
                        </span>
                      )}
                      <span className="text-xs text-slate-400 font-semibold ml-2 inline-flex items-center gap-1">
                        日期：{getDisplayDate(item)}
                        {item.ipAddress && (
                          <span className="ml-1 px-1.5 py-0.5 bg-slate-100 rounded text-[10px] text-slate-500 font-mono tracking-tighter" title="發送來源 IP 位置">
                            IP: {item.ipAddress}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {warningBadge}
                      <span 
                        style={{ backgroundColor: getMoodColor(score) + '22', borderColor: getMoodColor(score), color: getMoodColor(score) }}
                        className="border font-black text-xs px-2.5 py-1 rounded-lg"
                      >
                        得分 {score} / 10
                      </span>
                    </div>
                  </div>

                  <p className="text-sm font-bold text-slate-700 mb-3 leading-relaxed">
                    {commentText ? `「${commentText}」` : <span className="text-slate-400 italic font-medium">該學生今天沒有留下留言。</span>}
                  </p>

                  <div className="bg-slate-50 p-4 rounded-xl flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
                    {isResolved ? (
                      <div className="space-y-1">
                        <p className="text-xs font-black text-emerald-700 flex items-center gap-1">
                          <CheckCircle className="w-4 h-4" />
                          已完成評估與干預處置 (由 {item.resolvedBy || "教師團隊"})
                        </p>
                        {item.actionTaken && (
                          <p className="text-xs font-bold text-slate-600 mt-1">
                            處置方式：{item.actionTaken}
                          </p>
                        )}
                      </div>
                    ) : (
                      <>
                        <span className="text-xs font-semibold">
                          {warningLevel === 'red' ? (
                            <span className="text-rose-600 font-bold">🚨 嚴重危機言論，等待教師介入約談並記錄。</span>
                          ) : warningLevel === 'yellow' ? (
                            <span className="text-amber-700 font-bold">💛 琥珀色提醒（知悉即可，無須填寫報告）</span>
                          ) : (
                            <span className="text-[#64748B]">✅ 正常提交，目前無文字警報。</span>
                          )}
                        </span>
                        {warningLevel === 'yellow' && (
                          <div className="flex items-center gap-2">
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
                              className="bg-amber-500 hover:bg-amber-600 text-white font-black text-xs px-3 py-1.5 rounded-xl h-9 cursor-pointer transition-all flex items-center gap-1"
                              title="確認已看閱此留言，無須填寫報告"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>確認已閱 (免寫報告)</span>
                            </button>
                            <button
                              onClick={() => {
                                setActiveReportId(item.id);
                                setActionText('');
                                setActionModalVisible(true);
                              }}
                              className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-3 py-1.5 rounded-xl h-9 cursor-pointer transition-all"
                            >
                              附加備註 (選填)
                            </button>
                          </div>
                        )}
                        {warningLevel === 'red' && (
                          <button
                            onClick={() => {
                              setActiveReportId(item.id);
                              setActionText('');
                              setActionModalVisible(true);
                            }}
                            className="bg-red-600 hover:bg-rose-700 text-white font-black text-xs px-4 py-2 rounded-xl h-9 cursor-pointer transition-all"
                          >
                            填寫約談/處理進展
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredData.length === 0 && (
              hasPermissionError ? (
                <div className="bg-amber-50/50 border-2 border-amber-250 rounded-2xl p-6 text-center space-y-4 max-w-xl mx-auto font-sans shadow-xs mt-4">
                  <div className="mx-auto w-14 h-14 bg-amber-100 rounded-full flex items-center justify-center text-amber-600 animate-pulse">
                    <Shield className="w-7 h-7" />
                  </div>
                  <h4 className="text-sm font-black text-amber-900">🔒 學生心情報告安全驗證</h4>
                  <p className="text-xs text-amber-700 leading-relaxed font-semibold">
                    為了落實《個人資料（私隱）條例》 (PDPO) 並完整保護學生的留言與個人隱私安全，系統限制未經安全授權的終端機查詢。
                  </p>
                  <p className="text-xs text-amber-700 leading-relaxed font-semibold">
                    當前瀏覽器尚未與您的學校 Google 帳戶完成安全身份繫結。
                  </p>
                  <div className="bg-white/80 p-4 rounded-xl border border-amber-200 shadow-3xs text-left">
                    <p className="text-xs text-amber-800 font-extrabold flex items-center gap-1.5 justify-center">
                      💡 如何解鎖：
                    </p>
                    <p className="text-[11.5px] text-slate-600 font-semibold mt-1.5 leading-relaxed text-center">
                      請點擊本頁面上方的 <strong className="text-amber-800 font-black">「🔑 啟用/刷新 Google 授權」</strong> 按鈕，使用您的學校 Google 帳戶登入，即可安全地為您加載此班級的所有留言內容與分析。
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-16">
                  <span className="text-4xl text-slate-200 block mb-4">📂</span>
                  <p className="text-slate-400 font-extrabold text-sm tracking-wider">今日目前無任何學生留言或警示報告！安全極速前行中。</p>
                </div>
              )
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
