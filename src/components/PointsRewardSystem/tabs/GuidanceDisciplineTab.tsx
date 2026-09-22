import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, 
  Sparkles, 
  CheckCircle2, 
  Lock, 
  AlertCircle, 
  Star, 
  Award, 
  Users, 
  GraduationCap, 
  School, 
  Crown, 
  Search, 
  Filter, 
  History, 
  Radio, 
  HeartHandshake, 
  BookOpen, 
  Flame, 
  Smile, 
  Send, 
  Check, 
  RefreshCw,
  ChevronRight,
  UserCheck,
  Zap
} from 'lucide-react';
import { pointsDbService, PointStudent, GCCPS_ASPECTS, GccpsAspect, PointTransaction } from '../data/pointsDbService';
import { UnifiedAccount } from '../../../utils/unifiedAccount';
import { playChimeSound } from '../common/RfidSimulatorDrawer';

interface GuidanceDisciplineTabProps {
  currentAccount?: UnifiedAccount | null;
  onNavigateTab: (tab: string) => void;
}

// 23 Standard School Classes
const ALL_CLASSES = [
  '1A', '1B', '1C',
  '2A', '2B', '2C', '2D',
  '3A', '3B', '3C', '3D',
  '4A', '4B', '4C', '4D',
  '5A', '5B', '5C', '5D',
  '6A', '6B', '6C', '6D'
];

const GRADE_LEVELS = [
  { id: 'P.1', label: '小一年級 (P.1)', classes: ['1A', '1B', '1C'], color: 'from-amber-500 to-orange-500' },
  { id: 'P.2', label: '小二年級 (P.2)', classes: ['2A', '2B', '2C', '2D'], color: 'from-blue-500 to-cyan-500' },
  { id: 'P.3', label: '小三年級 (P.3)', classes: ['3A', '3B', '3C', '3D'], color: 'from-emerald-500 to-teal-500' },
  { id: 'P.4', label: '小四年級 (P.4)', classes: ['4A', '4B', '4C', '4D'], color: 'from-purple-500 to-indigo-500' },
  { id: 'P.5', label: '小五年級 (P.5)', classes: ['5A', '5B', '5C', '5D'], color: 'from-rose-500 to-pink-500' },
  { id: 'P.6', label: '小六年級 (P.6)', classes: ['6A', '6B', '6C', '6D'], color: 'from-violet-500 to-purple-600' },
];

// 訓輔卓越行為特質 (Discipline & Virtue Categories)
const VIRTUE_CATEGORIES = [
  { id: 'rule_model', label: '守規小楷模', icon: ShieldCheck, color: 'text-indigo-600 bg-indigo-50 border-indigo-200', defaultAspect: '宗德' as GccpsAspect, desc: '遵守校規、早會排隊快靜齊、秩序井然' },
  { id: 'courtesy_angel', label: '禮貌小天使', icon: HeartHandshake, color: 'text-pink-600 bg-pink-50 border-pink-200', defaultAspect: '宗德' as GccpsAspect, desc: '主動向師長問好、待人熱情溫柔、常說謝謝' },
  { id: 'mutual_hero', label: '互助小英雄', icon: Star, color: 'text-amber-600 bg-amber-50 border-amber-200', defaultAspect: '達成指標' as GccpsAspect, desc: '樂於助人、關顧同學、團隊合作齊心協力' },
  { id: 'clean_guardian', label: '整潔環保衛士', icon: Sparkles, color: 'text-emerald-600 bg-emerald-50 border-emerald-200', defaultAspect: '達成指標' as GccpsAspect, desc: '愛護課室整潔、主動做好回收與環保' },
  { id: 'honest_treasure', label: '誠實守信寶貝', icon: BookOpen, color: 'text-cyan-600 bg-cyan-50 border-cyan-200', defaultAspect: '宗德' as GccpsAspect, desc: '誠實待人、信守承諾、拾金不昧坦蕩真誠' },
  { id: 'resilience_warrior', label: '毅力小勇士', icon: Flame, color: 'text-orange-600 bg-orange-50 border-orange-200', defaultAspect: '達成指標' as GccpsAspect, desc: '面對挑戰堅持到底、積極克服困難、百折不撓' },
  { id: '4rs_cheer', label: '4Rs 心靈打氣', icon: Smile, color: 'text-teal-600 bg-teal-50 border-teal-200', defaultAspect: '達成指標' as GccpsAspect, desc: '休息放鬆、良好人際、抗逆精神、身心健康' },
  { id: 'motto_virtue', label: '仁愛忍耐品德', icon: Award, color: 'text-rose-600 bg-rose-50 border-rose-200', defaultAspect: '宗德' as GccpsAspect, desc: '實踐校訓「仁愛、忍耐」，慈愛包容、行善謙遜' },
];

const PRESET_QUICK_PHRASES = [
  '早會集隊快靜齊，全體表現卓越！',
  '課室整潔比賽獲全級第一名！',
  '校外參觀守規有禮，展現善導良好風範！',
  '全班認真專注，課堂學習氣氛熱烈！',
  '互助關愛，同心合力完成班級使命！',
  '全班自律守時，展現高度團隊紀律！'
];

type AwardScopeMode = 'class' | 'year' | 'school';

export const GuidanceDisciplineTab: React.FC<GuidanceDisciplineTabProps> = ({
  currentAccount,
  onNavigateTab
}) => {
  // Authentication check
  const isTeacherUser = Boolean(
    currentAccount?.role === 'teacher' || 
    (currentAccount?.email && !currentAccount.email.toLowerCase().startsWith('s') && currentAccount.email.includes('gccps.edu.hk'))
  );

  const [isUnlocked, setIsUnlocked] = useState(isTeacherUser);
  const [pinCode, setPinCode] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  // Scope Selection State
  const [scopeMode, setScopeMode] = useState<AwardScopeMode>('class');
  const [selectedClasses, setSelectedClasses] = useState<string[]>(['1A']);
  const [selectedGrade, setSelectedGrade] = useState<string>('P.1');
  const [classGradeFilter, setClassGradeFilter] = useState<string>('ALL'); // for class selector view

  // Virtue and Category State
  const [selectedVirtueId, setSelectedVirtueId] = useState<string>('rule_model');
  const [selectedAspect, setSelectedAspect] = useState<GccpsAspect>('宗德');
  const [customReason, setCustomReason] = useState<string>('早會集隊快靜齊，全體表現卓越！');

  // Points State
  const [selectedPoints, setSelectedPoints] = useState<number>(5);
  const [customPointsInput, setCustomPointsInput] = useState<string>('');

  // Live Roster Search & Deselected Student IDs
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [excludedStudentIds, setExcludedStudentIds] = useState<Set<string>>(new Set());

  // Execution & Animation State
  const [isAwarding, setIsAwarding] = useState<boolean>(false);
  const [awardSuccessNotice, setAwardSuccessNotice] = useState<string | null>(null);
  const [awardedStudentIds, setAwardedStudentIds] = useState<Set<string>>(new Set());
  const [floatingPoints, setFloatingPoints] = useState<number | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);
  const [batchHistory, setBatchHistory] = useState<PointTransaction[]>([]);

  // Refresh history
  const loadHistory = () => {
    setBatchHistory(pointsDbService.getBulkAwardHistory(30));
  };

  useEffect(() => {
    loadHistory();
    const handleUpdate = () => loadHistory();
    window.addEventListener('gccps:transactions-updated', handleUpdate);
    return () => window.removeEventListener('gccps:transactions-updated', handleUpdate);
  }, []);

  // When virtue changes, sync default aspect if desired
  const handleVirtueSelect = (v: typeof VIRTUE_CATEGORIES[0]) => {
    setSelectedVirtueId(v.id);
    setSelectedAspect(v.defaultAspect);
    if (!customReason || PRESET_QUICK_PHRASES.some(p => p === customReason) || VIRTUE_CATEGORIES.some(vc => vc.desc === customReason)) {
      setCustomReason(v.desc);
    }
  };

  // Compute targeted students
  const targetStudents = useMemo(() => {
    const all = pointsDbService.getAllStudents().filter(s => s.id !== 's_test_hony' && s.class !== 'TEST');
    if (scopeMode === 'school') {
      return all.sort((a, b) => {
        if (a.class !== b.class) return a.class.localeCompare(b.class);
        return Number(a.number) - Number(b.number);
      });
    }

    if (scopeMode === 'year') {
      const yearNum = selectedGrade.replace(/[^0-9]/g, '');
      return all
        .filter(s => s.class.startsWith(yearNum))
        .sort((a, b) => {
          if (a.class !== b.class) return a.class.localeCompare(b.class);
          return Number(a.number) - Number(b.number);
        });
    }

    // scopeMode === 'class'
    const classSet = new Set(selectedClasses.map(c => c.toUpperCase()));
    return all
      .filter(s => classSet.has(s.class.toUpperCase()))
      .sort((a, b) => {
        if (a.class !== b.class) return a.class.localeCompare(b.class);
        return Number(a.number) - Number(b.number);
      });
  }, [scopeMode, selectedClasses, selectedGrade]);

  // Filtered by search and exclusions
  const displayStudents = useMemo(() => {
    if (!searchKeyword.trim()) return targetStudents;
    const kw = searchKeyword.trim().toLowerCase();
    return targetStudents.filter(s => 
      s.name.toLowerCase().includes(kw) ||
      s.nameEn.toLowerCase().includes(kw) ||
      s.class.toLowerCase().includes(kw) ||
      String(s.number).includes(kw)
    );
  }, [targetStudents, searchKeyword]);

  // Actual awarded students (excluding unchecked)
  const finalRecipients = useMemo(() => {
    return targetStudents.filter(s => !excludedStudentIds.has(s.id));
  }, [targetStudents, excludedStudentIds]);

  // Effective points
  const effectivePoints = customPointsInput && !isNaN(Number(customPointsInput)) && Number(customPointsInput) > 0
    ? Number(customPointsInput)
    : selectedPoints;

  // Toggle student exclusion
  const toggleStudentExclusion = (studentId: string) => {
    setExcludedStudentIds(prev => {
      const next = new Set(prev);
      if (next.has(studentId)) {
        next.delete(studentId);
      } else {
        next.add(studentId);
      }
      return next;
    });
  };

  const selectAllStudents = () => setExcludedStudentIds(new Set());
  const deselectAllStudents = () => {
    setExcludedStudentIds(new Set(targetStudents.map(s => s.id)));
  };

  // Class selection helpers
  const handleToggleClass = (cls: string) => {
    setSelectedClasses(prev => {
      if (prev.includes(cls)) {
        if (prev.length === 1) return prev; // keep at least 1
        return prev.filter(c => c !== cls);
      } else {
        return [...prev, cls].sort();
      }
    });
  };

  const selectSingleClass = (cls: string) => {
    setSelectedClasses([cls]);
  };

  const selectGradeClasses = (gradeNum: string) => {
    const gradeClasses = ALL_CLASSES.filter(c => c.startsWith(gradeNum));
    setSelectedClasses(gradeClasses);
  };

  // Unlock Handler
  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinCode.trim() === '510971' || pinCode.trim() === 'admin' || pinCode.trim() === 'teacher') {
      setIsUnlocked(true);
      setPinError(null);
    } else {
      setPinError('解鎖通行碼不正確，請重新輸入 (預設代碼：510971)');
    }
  };

  // Execution: Batch Awarding
  const handleExecuteBatchAward = () => {
    if (finalRecipients.length === 0) {
      alert('請先選擇至少一位受獎學生！');
      return;
    }

    if (effectivePoints <= 0) {
      alert('請設定大於 0 的嘉許積點！');
      return;
    }

    const currentVirtue = VIRTUE_CATEGORIES.find(v => v.id === selectedVirtueId);
    const virtueLabel = currentVirtue ? currentVirtue.label : '訓輔嘉許';
    const finalReason = customReason.trim() 
      ? `【${virtueLabel}】${customReason.trim()}`
      : `【${virtueLabel}】全體優良品德嘉許`;

    // Safety confirm for school-wide or large award
    if (scopeMode === 'school' || finalRecipients.length > 50) {
      const confirmMsg = `確定要為 ${scopeMode === 'school' ? '全校' : ''} 共 ${finalRecipients.length} 位同學，每人發放 +${effectivePoints} 點積點嗎？\n總計發放：${finalRecipients.length * effectivePoints} 點\n理由：${finalReason}`;
      if (!window.confirm(confirmMsg)) {
        return;
      }
    }

    setIsAwarding(true);
    setFloatingPoints(effectivePoints);

    // Play harmonious chime sound
    playChimeSound('success');

    // Trigger visual highlight on cards
    const recipientIds = new Set(finalRecipients.map(s => s.id));
    setAwardedStudentIds(recipientIds);

    // Call atomic bulk awarding in service
    const teacherDisplayName = currentAccount?.chineseName || '善導訓輔處老師';
    const result = pointsDbService.awardPointsBulk(
      finalRecipients,
      effectivePoints,
      finalReason,
      teacherDisplayName,
      selectedAspect
    );

    setTimeout(() => {
      setIsAwarding(false);
      setAwardSuccessNotice(
        `🎉 成功完成集體嘉許！已為 ${result.count} 位同學每人頒發 +${effectivePoints} 點「${selectedAspect}」積點！（共發放 ${result.totalPoints} 點）`
      );
      loadHistory();

      // Clear card highlights after 3.5s
      setTimeout(() => {
        setAwardedStudentIds(new Set());
        setFloatingPoints(null);
      }, 3500);
    }, 450);
  };

  // Passcode Lock View if not unlocked
  if (!isUnlocked) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] p-6 text-center">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white border-2 border-indigo-200 rounded-3xl p-8 max-w-md w-full shadow-xl"
        >
          <div className="w-16 h-16 bg-gradient-to-tr from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-white shadow-lg">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-slate-800 mb-1">
            🛡️ 善導小學 · 訓輔魔法大殿
          </h2>
          <p className="text-xs text-slate-500 mb-6 font-bold">
            此為訓輔處「全班 / 全級集體大加分」專屬功能，請輸入教師授權通行碼解鎖
          </p>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <input
                type="password"
                placeholder="請輸入教師通行碼 (預設: 510971)"
                value={pinCode}
                onChange={(e) => {
                  setPinCode(e.target.value);
                  setPinError(null);
                }}
                className="w-full px-4 py-3 rounded-xl border-2 border-indigo-200 focus:border-indigo-500 focus:outline-none text-center text-lg tracking-widest font-mono font-bold"
                autoFocus
              />
              {pinError && (
                <p className="text-xs text-rose-500 font-bold mt-1.5 flex items-center justify-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{pinError}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-black rounded-xl shadow-md transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>解鎖並進入訓輔大殿</span>
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400 font-bold">
            <button
              onClick={() => onNavigateTab('student-profile')}
              className="hover:text-slate-600 cursor-pointer"
            >
              返回學生查詢
            </button>
            <span>天主教善導小學 · 訓輔處</span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Mode Switcher */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 text-white rounded-3xl p-5 md:p-6 shadow-xl relative overflow-hidden border border-indigo-700/50">
        <div className="absolute right-0 top-0 bottom-0 opacity-10 pointer-events-none flex items-center pr-6">
          <ShieldCheck className="w-72 h-72 text-white" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="bg-amber-400 text-indigo-950 font-black text-[11px] px-2.5 py-0.5 rounded-full shadow-xs flex items-center gap-1">
                <Crown className="w-3 h-3" />
                訓輔處專用 · 集體能量大殿
              </span>
              <span className="text-[11px] text-indigo-200 font-bold bg-indigo-800/80 px-2 py-0.5 rounded-full border border-indigo-700">
                無需逐一嗶卡
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-black tracking-tight text-white flex items-center gap-2">
              <span>🛡️ 訓輔魔法大加分大殿 🛡️</span>
            </h1>
            <p className="text-xs md:text-sm text-indigo-200 font-medium mt-1 max-w-2xl">
              直接為全班、全年級或全校同學集體施放魔法積點，激勵優良品德、良好常規與團隊精神！
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => onNavigateTab('award-points')}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 flex items-center gap-1.5 transition-all cursor-pointer backdrop-blur-xs"
              title="切換到單人 RFID 實體卡嗶卡模式"
            >
              <Radio className="w-3.5 h-3.5 text-amber-300" />
              <span>切換回 RFID 嗶卡模式</span>
            </button>

            <button
              onClick={() => setShowHistoryModal(true)}
              className="px-3.5 py-2 rounded-xl bg-indigo-700/70 hover:bg-indigo-700 text-indigo-100 font-bold text-xs border border-indigo-500/50 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-indigo-300" />
              <span>集體嘉許日誌 ({batchHistory.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Success Notification Alert */}
      <AnimatePresence>
        {awardSuccessNotice && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-950 font-bold text-sm shadow-md flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-600 shrink-0 animate-bounce" />
              <span>{awardSuccessNotice}</span>
            </div>
            <button
              onClick={() => setAwardSuccessNotice(null)}
              className="text-emerald-700 hover:text-emerald-900 text-xs px-2 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 font-black cursor-pointer"
            >
              關閉提示
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Control Station Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Side: Scope & Virtue & Points Controls (5 cols on lg) */}
        <div className="lg:col-span-5 space-y-5">
          
          {/* STEP 1: 選擇大嘉許範圍 */}
          <div className="bg-white rounded-3xl p-5 border-2 border-indigo-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-black text-xs flex items-center justify-center">
                  1
                </span>
                <h2 className="text-sm font-black text-slate-800">
                  選擇大嘉許範圍 (Scope)
                </h2>
              </div>
              <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                {scopeMode === 'class' && `已選 ${selectedClasses.length} 班`}
                {scopeMode === 'year' && `${selectedGrade} 全體`}
                {scopeMode === 'school' && '全校 23 班'}
              </span>
            </div>

            {/* Scope Tabs: Class vs Year vs School */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-2xl">
              <button
                onClick={() => setScopeMode('class')}
                className={`py-2 px-1 text-xs font-black rounded-xl transition-all cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-1 ${
                  scopeMode === 'class'
                    ? 'bg-white text-indigo-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <School className="w-3.5 h-3.5" />
                <span>按班級集體</span>
              </button>

              <button
                onClick={() => setScopeMode('year')}
                className={`py-2 px-1 text-xs font-black rounded-xl transition-all cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-1 ${
                  scopeMode === 'year'
                    ? 'bg-white text-indigo-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>按年級全體</span>
              </button>

              <button
                onClick={() => setScopeMode('school')}
                className={`py-2 px-1 text-xs font-black rounded-xl transition-all cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-1 ${
                  scopeMode === 'school'
                    ? 'bg-white text-indigo-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                <span>全校大嘉許</span>
              </button>
            </div>

            {/* Sub-Selector for Scope Mode */}
            {scopeMode === 'class' && (
              <div className="space-y-3 pt-1">
                {/* Grade Quick Filter */}
                <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px] font-bold">
                  <span className="text-slate-400 shrink-0">年級:</span>
                  {['ALL', '1', '2', '3', '4', '5', '6'].map((g) => (
                    <button
                      key={g}
                      onClick={() => setClassGradeFilter(g)}
                      className={`px-2 py-0.5 rounded-lg transition-all cursor-pointer shrink-0 ${
                        classGradeFilter === g
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {g === 'ALL' ? '全部' : `P.${g}`}
                    </button>
                  ))}
                  {classGradeFilter !== 'ALL' && (
                    <button
                      onClick={() => selectGradeClasses(classGradeFilter)}
                      className="ml-auto text-[10px] text-indigo-600 font-black hover:underline shrink-0"
                    >
                      全選 P.{classGradeFilter} 所有班
                    </button>
                  )}
                </div>

                {/* Class Grid */}
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-40 overflow-y-auto p-1 bg-slate-50/50 rounded-2xl border border-slate-100">
                  {ALL_CLASSES
                    .filter(c => classGradeFilter === 'ALL' || c.startsWith(classGradeFilter))
                    .map((cls) => {
                      const isSelected = selectedClasses.includes(cls);
                      return (
                        <button
                          key={cls}
                          onClick={() => handleToggleClass(cls)}
                          onDoubleClick={() => selectSingleClass(cls)}
                          className={`py-2 px-1 text-center rounded-xl font-black text-xs transition-all cursor-pointer border ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs scale-102'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50'
                          }`}
                          title={`單擊選取/反選，雙擊只選 ${cls}`}
                        >
                          {cls}
                        </button>
                      );
                    })}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-bold px-1">
                  <span>提示：可多選班級，或雙擊單班獨選</span>
                  <button
                    onClick={() => setSelectedClasses([...ALL_CLASSES])}
                    className="text-indigo-600 hover:underline"
                  >
                    全選 23 班
                  </button>
                </div>
              </div>
            )}

            {scopeMode === 'year' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                {GRADE_LEVELS.map((grade) => {
                  const isSelected = selectedGrade === grade.id;
                  return (
                    <button
                      key={grade.id}
                      onClick={() => setSelectedGrade(grade.id)}
                      className={`p-3 rounded-2xl text-left border-2 transition-all cursor-pointer relative overflow-hidden ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/80 shadow-xs ring-2 ring-indigo-500/20'
                          : 'border-slate-200 bg-white hover:border-indigo-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-black text-sm text-slate-900">{grade.id}</span>
                        {isSelected && <Check className="w-4 h-4 text-indigo-600 stroke-[3]" />}
                      </div>
                      <div className="text-[11px] font-bold text-slate-500">
                        {grade.classes.join(', ')} ({grade.classes.length} 班)
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {scopeMode === 'school' && (
              <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-center space-y-2">
                <Crown className="w-8 h-8 text-amber-600 mx-auto" />
                <h3 className="text-sm font-black text-amber-950">
                  全校 23 班全體大嘉許模式
                </h3>
                <p className="text-xs text-amber-800 font-medium">
                  將一次過為全校 P.1 至 P.6 所有班級（共約 571 名學生）發放魔法積點。適用於全校性重大慶典、運動會、校慶或全校品德主題月達標！
                </p>
              </div>
            )}
          </div>

          {/* STEP 2: 選擇卓越行為特質 & 訓輔德育項目 */}
          <div className="bg-white rounded-3xl p-5 border-2 border-indigo-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-black text-xs flex items-center justify-center">
                  2
                </span>
                <h2 className="text-sm font-black text-slate-800">
                  選擇卓越行為特質 & 評語
                </h2>
              </div>
              <span className="text-[11px] font-bold text-slate-500">
                可自訂評語與範疇
              </span>
            </div>

            {/* Virtue Chips */}
            <div className="grid grid-cols-2 gap-2">
              {VIRTUE_CATEGORIES.map((virtue) => {
                const IconComponent = virtue.icon;
                const isSelected = selectedVirtueId === virtue.id;
                return (
                  <button
                    key={virtue.id}
                    onClick={() => handleVirtueSelect(virtue)}
                    className={`p-2.5 rounded-2xl text-left border-2 transition-all cursor-pointer flex items-center gap-2.5 ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50 shadow-xs'
                        : 'border-slate-100 bg-slate-50/70 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${virtue.color}`}>
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <div className="overflow-hidden">
                      <div className="text-xs font-black text-slate-900 truncate">
                        {virtue.label}
                      </div>
                      <div className="text-[10px] text-slate-400 font-bold truncate">
                        預設：{virtue.defaultAspect}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Aspect Selection & Custom Reason */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-black text-slate-700">
                  對應六大積點範疇:
                </label>
                <div className="flex items-center gap-1">
                  {GCCPS_ASPECTS.map((aspect) => (
                    <button
                      key={aspect}
                      onClick={() => setSelectedAspect(aspect)}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                        selectedAspect === aspect
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {aspect}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Reason Field */}
              <div>
                <label className="text-[11px] font-black text-slate-700 block mb-1">
                  ✍️ 訓輔專屬讚賞評語 / 嘉獎理由:
                </label>
                <textarea
                  rows={2}
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder="輸入本次集體嘉許的原因或評語..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:border-indigo-500 focus:outline-none font-bold text-slate-800 resize-none bg-slate-50/50"
                />
              </div>

              {/* Preset Phrases */}
              <div className="flex flex-wrap gap-1">
                {PRESET_QUICK_PHRASES.slice(0, 4).map((phrase, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCustomReason(phrase)}
                    className="text-[10px] font-bold bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 px-2 py-1 rounded-lg transition-all cursor-pointer truncate max-w-[200px]"
                    title={phrase}
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* STEP 3: 選擇魔法積點能量 */}
          <div className="bg-white rounded-3xl p-5 border-2 border-indigo-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-black text-xs flex items-center justify-center">
                  3
                </span>
                <h2 className="text-sm font-black text-slate-800">
                  施放魔法積點能量
                </h2>
              </div>
              <span className="text-xs font-black text-amber-600 flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span>每人 +{effectivePoints} 點</span>
              </span>
            </div>

            {/* Presets */}
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 5, 10, 20].map((pts) => {
                const isSelected = !customPointsInput && selectedPoints === pts;
                return (
                  <button
                    key={pts}
                    onClick={() => {
                      setSelectedPoints(pts);
                      setCustomPointsInput('');
                    }}
                    className={`py-2.5 px-1 rounded-2xl font-black text-xs transition-all cursor-pointer border flex flex-col items-center justify-center ${
                      isSelected
                        ? 'bg-gradient-to-b from-amber-400 to-amber-500 text-amber-950 border-amber-500 shadow-md scale-104'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-amber-300 hover:bg-amber-50/40'
                    }`}
                  >
                    <span className="text-sm">✨</span>
                    <span>+{pts}</span>
                  </button>
                );
              })}
            </div>

            {/* Custom points */}
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">自訂點數:</span>
              <input
                type="number"
                min="1"
                max="200"
                placeholder="輸入其他點數 (如 15, 30)"
                value={customPointsInput}
                onChange={(e) => setCustomPointsInput(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-400"
              />
              {customPointsInput && (
                <button
                  onClick={() => setCustomPointsInput('')}
                  className="text-xs text-slate-400 hover:text-slate-600 font-bold px-1"
                >
                  清除
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Live Roster Preview & Action Dispatcher (7 cols on lg) */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Header Preview Bar & Stats */}
          <div className="bg-white rounded-3xl p-5 border-2 border-indigo-100 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base">💖</span>
                  <h3 className="text-base font-black text-slate-900">
                    受獎幸運星名單實時大廳
                  </h3>
                </div>
                <div className="text-xs text-slate-500 font-bold mt-0.5 flex items-center gap-2">
                  <span>範圍：</span>
                  <span className="text-indigo-600 font-black">
                    {scopeMode === 'class' && `${selectedClasses.join(', ')} 班全體 (${targetStudents.length} 人)`}
                    {scopeMode === 'year' && `${selectedGrade} 全體 (${targetStudents.length} 人)`}
                    {scopeMode === 'school' && `全校 23 班全體 (${targetStudents.length} 人)`}
                  </span>
                </div>
              </div>

              {/* Total Calculation Tag */}
              <div className="flex items-center gap-2 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 px-3 py-1.5 rounded-2xl shadow-2xs">
                <div className="text-right">
                  <div className="text-[10px] font-black text-amber-900">
                    預計發放總積點
                  </div>
                  <div className="text-base font-black text-amber-600 leading-tight flex items-center justify-end gap-1">
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                    <span>{finalRecipients.length * effectivePoints} 點</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Filter and Selection Tools */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="搜尋學生姓名或座號..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-400 bg-slate-50/50"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-500">
                  有效受獎: <strong className="text-indigo-600 font-black">{finalRecipients.length}</strong> / {targetStudents.length} 人
                </span>
                <button
                  onClick={selectAllStudents}
                  className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold cursor-pointer"
                >
                  全選
                </button>
                {excludedStudentIds.size > 0 && (
                  <button
                    onClick={deselectAllStudents}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-bold cursor-pointer"
                  >
                    重設
                  </button>
                )}
              </div>
            </div>

            {/* Student Preview Grid */}
            <div className="max-h-[460px] overflow-y-auto p-2 bg-slate-50/60 rounded-2xl border border-slate-100">
              {displayStudents.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs font-bold">
                  找不到符合條件的受獎學生
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {displayStudents.map((st, idx) => {
                    const isExcluded = excludedStudentIds.has(st.id);
                    const isJustAwarded = awardedStudentIds.has(st.id);

                    return (
                      <motion.div
                        key={st.id}
                        initial={false}
                        animate={{
                          scale: isJustAwarded ? [1, 1.08, 1] : 1,
                          borderColor: isJustAwarded ? '#f59e0b' : isExcluded ? '#e2e8f0' : '#e0e7ff',
                        }}
                        transition={{ duration: 0.3, delay: (idx % 20) * 0.015 }}
                        onClick={() => toggleStudentExclusion(st.id)}
                        className={`p-2.5 rounded-2xl border-2 transition-all cursor-pointer relative select-none flex flex-col justify-between ${
                          isExcluded
                            ? 'bg-slate-100/60 border-slate-200 opacity-50'
                            : isJustAwarded
                            ? 'bg-amber-50 border-amber-400 shadow-md ring-2 ring-amber-300'
                            : 'bg-white border-indigo-100 hover:border-indigo-300 hover:shadow-xs'
                        }`}
                      >
                        {/* Flying floating points badge when awarded */}
                        <AnimatePresence>
                          {isJustAwarded && floatingPoints && (
                            <motion.div
                              initial={{ opacity: 0, y: 0, scale: 0.5 }}
                              animate={{ opacity: 1, y: -24, scale: 1.2 }}
                              exit={{ opacity: 0, y: -36 }}
                              transition={{ duration: 1 }}
                              className="absolute -top-1 right-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-black text-xs px-2 py-0.5 rounded-full shadow-lg z-20 pointer-events-none flex items-center gap-0.5"
                            >
                              <Star className="w-3 h-3 fill-white" />
                              <span>+{floatingPoints}</span>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <div className="flex items-center gap-2 mb-1.5">
                          {/* Student Avatar Initial */}
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${
                            isExcluded 
                              ? 'bg-slate-200 text-slate-500' 
                              : 'bg-indigo-100 text-indigo-700'
                          }`}>
                            {st.name.slice(0, 1)}
                          </div>
                          <div className="overflow-hidden flex-1 leading-tight">
                            <div className="text-xs font-black text-slate-900 truncate flex items-center justify-between">
                              <span>{st.name}</span>
                              <span className="text-[10px] text-slate-400 font-mono font-bold">
                                {st.number}號
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500 font-bold truncate">
                              {st.class} 班
                            </div>
                          </div>
                        </div>

                        {/* Bottom Info: Current Points & Selection Indicator */}
                        <div className="flex items-center justify-between pt-1 border-t border-slate-100/80 text-[11px] font-bold">
                          <span className="text-amber-600 flex items-center gap-0.5">
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                            <span>{st.points} 點</span>
                          </span>

                          <div className={`w-4 h-4 rounded-md flex items-center justify-center text-[10px] ${
                            isExcluded
                              ? 'border border-slate-300 text-transparent'
                              : 'bg-indigo-600 text-white'
                          }`}>
                            {!isExcluded && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Big Action Execution Bar */}
          <div className="bg-white rounded-3xl p-5 border-2 border-indigo-200 shadow-lg space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <span>準備施放魔法大加分</span>
                </h4>
                <p className="text-xs text-slate-500 font-bold mt-0.5">
                  對象：共 <span className="text-indigo-600 font-black">{finalRecipients.length}</span> 名學生 · 每人 +{effectivePoints} 點 · 理由：{customReason.slice(0, 20)}...
                </p>
              </div>

              <button
                onClick={handleExecuteBatchAward}
                disabled={isAwarding || finalRecipients.length === 0}
                className={`px-6 py-3.5 rounded-2xl font-black text-sm text-white shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98 ${
                  isAwarding || finalRecipients.length === 0
                    ? 'bg-slate-300 cursor-not-allowed shadow-none'
                    : 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-700 hover:to-pink-700 hover:shadow-indigo-500/25'
                }`}
              >
                {isAwarding ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>正在施放魔法能量...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                    <span>立即施放魔法大加分！ (+{finalRecipients.length * effectivePoints} 點)</span>
                  </>
                )}
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* History Modal */}
      <AnimatePresence>
        {showHistoryModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl max-h-[85vh] flex flex-col"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-indigo-600" />
                  <h3 className="text-base font-black text-slate-800">
                    訓輔處 · 最近集體嘉許日誌歷史
                  </h3>
                </div>
                <button
                  onClick={() => setShowHistoryModal(false)}
                  className="text-slate-400 hover:text-slate-600 font-black text-sm px-2 py-1 rounded-lg"
                >
                  ✕
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {batchHistory.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 text-xs font-bold">
                    暫無集體嘉許記錄
                  </div>
                ) : (
                  batchHistory.map((tx) => (
                    <div
                      key={tx.id}
                      className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="font-black text-slate-800 flex items-center gap-1.5">
                          <span>{tx.studentName} ({tx.class} 班 {tx.number} 號)</span>
                          <span className="text-[10px] bg-indigo-50 text-indigo-600 px-1.5 py-0.2 rounded-full font-bold">
                            {tx.category}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium">
                          理由: {tx.reason}
                        </div>
                        <div className="text-[10px] text-slate-400 font-bold">
                          嘉許者: {tx.teacherName || '善導訓輔處'} • {tx.dateStr}
                        </div>
                      </div>

                      <div className="text-right shrink-0 ml-3">
                        <span className="font-black text-amber-600 text-sm flex items-center gap-0.5">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          <span>+{tx.points}</span>
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  onClick={() => setShowHistoryModal(false)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl cursor-pointer"
                >
                  確定關閉
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
