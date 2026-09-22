import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Radio, 
  Sparkles, 
  CheckCircle2, 
  Lock, 
  AlertCircle, 
  Star, 
  Award, 
  User, 
  Layers, 
  Terminal, 
  Users,
  ChevronDown,
  Trash2,
  ShieldCheck
} from 'lucide-react';
import { pointsDbService, PointStudent, GCCPS_ASPECTS, GccpsAspect } from '../data/pointsDbService';
import { UnifiedAccount } from '../../../utils/unifiedAccount';
import { RfidSimulatorDrawer, playChimeSound } from '../common/RfidSimulatorDrawer';

interface TeacherAwardTabProps {
  currentAccount?: UnifiedAccount | null;
  onNavigateTab: (tab: string) => void;
}

const INDICATORS_LIST = [
  '樂觀知足，常懷喜樂',
  '健康自律，愛惜生命',
  '珍惜光陰，發揮才能',
  '主動反思，知足感恩',
  '孝敬長輩，關愛家人',
  '尊重勞動，真誠付出',
  '參與義工，回饋社區',
  '欣賞文化，感念先賢',
  '心繫家國，實踐責任',
  '愛護地球，關懷世界'
];

const LANGUAGE_LIST = [
  '✍️ 中文',
  '🇬🇧 English',
  '🗣️ 普通話'
];

const SPORTS_ARTS_LIST = [
  '🏃 體育',
  '🎨 視藝'
];

const ACADEMIC_LIST = [
  '📐 數理思維、解難卓越',
  '🔬 探索求知、科學探究',
  '🌟 專注篤學、作業優異',
  '💡 積極發言、主動研討'
];

const SPIRITUAL_LIST = [
  '✝️ 仁愛互助、善度生活',
  '🕊️ 和平包容、熱心侍奉',
  '🙏 虔誠感恩、敬主愛人',
  '💖 實踐愛德、關顧弱小'
];

const LIBRARY_LIST = [
  '📖 喜愛閱讀、博覽群書',
  '📚 善用圖書、分享讀後感',
  '📑 借閱模範、守護圖書',
  '✨ 踴躍參與閱讀推廣'
];

const ALL_CLASSES = [
  '1A', '1B', '1C',
  '2A', '2B', '2C', '2D',
  '3A', '3B', '3C', '3D',
  '4A', '4B', '4C', '4D',
  '5A', '5B', '5C', '5D',
  '6A', '6B', '6C', '6D'
];

export const TeacherAwardTab: React.FC<TeacherAwardTabProps> = ({
  currentAccount,
  onNavigateTab
}) => {
  // Check if authenticated
  const isTeacherUser = Boolean(
    currentAccount?.role === 'teacher' || 
    (currentAccount?.email && !currentAccount.email.toLowerCase().startsWith('s') && currentAccount.email.includes('gccps.edu.hk'))
  );

  const [isUnlocked, setIsUnlocked] = useState(isTeacherUser);
  const [pinCode, setPinCode] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  // Award Settings
  const [selectedPoints, setSelectedPoints] = useState<number>(5);
  const [customPointsInput, setCustomPointsInput] = useState<string>('');
  const [selectedAspect, setSelectedAspect] = useState<GccpsAspect>('達成指標');
  const [aspectSubReason, setAspectSubReason] = useState<string>(INDICATORS_LIST[0]);
  const [customReason, setCustomReason] = useState<string>('');

  // Scanned Student Feedback
  const [lastScannedStudent, setLastScannedStudent] = useState<PointStudent | null>(null);
  const [lastAwardInfo, setLastAwardInfo] = useState<{
    points: number;
    aspect: string;
    reason: string;
    prevPoints: number;
    newPoints: number;
  } | null>(null);

  // Real-time Wave Log
  const [waveLogs, setWaveLogs] = useState<string[]>([]);

  // Manual fallback modal or panel
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualClass, setManualClass] = useState('4C');
  const [manualStudentId, setManualStudentId] = useState('ALL');

  // Keystroke Buffer for RFID Reader
  const keyBufferRef = useRef<string>('');
  const lastKeyTimeRef = useRef<number>(0);

  const addLog = (msg: string) => {
    const time = new Date().toLocaleTimeString('zh-HK', { hour12: false });
    setWaveLogs(prev => [`[${time}] ${msg}`, ...prev.slice(0, 49)]);
  };

  // Initial setup logs
  useEffect(() => {
    if (isUnlocked) {
      addLog('正在建立與學校雲端數據庫連接...');
      setTimeout(() => {
        addLog('Aura Merits 積分引擎加載成功，已載入全校學生清單。');
      }, 300);
      setTimeout(() => {
        addLog('硬件鍵盤感應攔截解碼器已在鍵盤監聽通道掛載完畢。');
      }, 600);
      setTimeout(() => {
        addLog('RFID 智能感應讀卡系統已在線就緒，等待學生嗶卡。');
      }, 900);
    }
  }, [isUnlocked]);

  // Determine Effective Points and Effective Reason
  const effectivePoints = customPointsInput ? Math.max(1, parseInt(customPointsInput) || 1) : selectedPoints;
  const effectiveReason = customReason.trim() ? customReason.trim() : aspectSubReason;

  // Handle Card Swipe (Hardware or Simulator)
  const handleCardSwiped = (cardId: string, studentHint?: PointStudent) => {
    if (!isUnlocked) return;

    const student = studentHint || pointsDbService.findStudentByCardId(cardId);
    if (!student) {
      addLog(`❌ 感應失敗：未識別的 RFID 卡號 [${cardId}]，請確認學生名冊資料。`);
      return;
    }

    const prevBalance = student.points || 0;
    const teacherName = currentAccount?.name || '善導教師';

    const result = pointsDbService.awardPoints(
      { studentId: student.id },
      effectivePoints,
      effectiveReason,
      teacherName,
      selectedAspect
    );

    if (result.success && result.student) {
      playChimeSound('success');
      setLastScannedStudent({ ...result.student });
      setLastAwardInfo({
        points: effectivePoints,
        aspect: selectedAspect,
        reason: effectiveReason,
        prevPoints: prevBalance,
        newPoints: result.student.points
      });

      addLog(`⚡ 刷卡成功：${result.student.class} 班 ${result.student.name} (${result.student.studentNum || result.student.id}) 獲得 +${effectivePoints} 點！特質: [${selectedAspect}] 理由: "${effectiveReason}"`);
    } else {
      addLog(`⚠️ 加分未完成：${result.message}`);
    }
  };

  // Hardware RFID Wedge (window:keydown)
  useEffect(() => {
    if (!isUnlocked) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input/textarea
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      const now = Date.now();
      // If gap between keystrokes > 80ms, reset buffer (differentiates scanner from slow typing)
      if (now - lastKeyTimeRef.current > 80) {
        keyBufferRef.current = '';
      }
      lastKeyTimeRef.current = now;

      if (e.key === 'Enter') {
        const scannedCode = keyBufferRef.current.trim();
        keyBufferRef.current = '';
        if (scannedCode.length >= 3) {
          e.preventDefault();
          handleCardSwiped(scannedCode);
        }
      } else if (e.key.length === 1) {
        keyBufferRef.current += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isUnlocked, effectivePoints, effectiveReason, selectedAspect, currentAccount]);

  // Handle Aspect Selection Change
  const handleSelectAspect = (aspect: GccpsAspect) => {
    setSelectedAspect(aspect);
    setCustomReason('');
    switch (aspect) {
      case '達成指標':
        setAspectSubReason(INDICATORS_LIST[0]);
        break;
      case '語文':
        setAspectSubReason(LANGUAGE_LIST[0]);
        break;
      case '體藝':
        setAspectSubReason(SPORTS_ARTS_LIST[0]);
        break;
      case '學業':
        setAspectSubReason(ACADEMIC_LIST[0]);
        break;
      case '宗德':
        setAspectSubReason(SPIRITUAL_LIST[0]);
        break;
      case '圖書':
        setAspectSubReason(LIBRARY_LIST[0]);
        break;
    }
  };

  // Handle Unlock
  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinCode.trim() === '510971' || isTeacherUser) {
      setIsUnlocked(true);
      setPinError(null);
    } else {
      setPinError('授權密碼錯誤，請重新輸入 (提示: 預設授權碼為 510971)');
    }
  };

  // If locked, show PIN lock
  if (!isUnlocked) {
    return (
      <div className="max-w-md mx-auto py-8">
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white rounded-3xl p-6 sm:p-8 border-4 border-amber-300 shadow-xl text-center space-y-5"
        >
          <div className="w-16 h-16 rounded-2xl bg-amber-100 border-2 border-amber-300 text-amber-800 flex items-center justify-center mx-auto text-3xl shadow-sm">
            👩‍🏫
          </div>
          <div>
            <h3 className="text-xl font-black text-slate-800">
              老師加分能量站 · RFID 感應端
            </h3>
            <p className="text-xs text-slate-500 font-bold mt-1">
              為保障學生積點評分公正，請輸入教師授權碼以進入刷卡控制台：
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <div className="relative">
                <Lock className="w-4 h-4 text-amber-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={pinCode}
                  onChange={(e) => {
                    setPinCode(e.target.value);
                    setPinError(null);
                  }}
                  placeholder="請輸入教師授權碼..."
                  className="w-full pl-10 pr-4 py-3 bg-amber-50/50 border-2 border-amber-200 focus:border-amber-400 rounded-2xl text-center text-sm font-black text-slate-800 focus:outline-none transition-all shadow-inner tracking-widest"
                  autoFocus
                />
              </div>
              {pinError && (
                <p className="text-xs text-rose-600 font-bold mt-2 flex items-center justify-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{pinError}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-amber-950 font-black text-sm rounded-2xl shadow-md transition-all cursor-pointer"
            >
              驗證並啟動感應系統
            </button>
          </form>

          <p className="text-[11px] text-slate-400 font-bold">
            善導校園提示：預設教師授權碼為 <span className="font-mono text-amber-800">510971</span>
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-amber-50 via-purple-50/50 to-pink-50/60 border-2 border-amber-300 rounded-3xl p-5 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center text-3xl shadow-sm shrink-0">
            👩‍🏫
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-slate-800">老師加分能量站</h2>
              <span className="bg-purple-100 text-purple-800 border border-purple-300 text-[11px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Radio className="w-3 h-3 animate-pulse text-purple-600" /> RFID 感應中
              </span>
            </div>
            <p className="text-xs text-slate-600 font-bold mt-0.5">
              選擇點數與特質，並將學生智能卡放上感應器即可加分！
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('guidance-discipline')}
            className="text-xs font-black text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 border border-indigo-400 px-3.5 py-2 rounded-xl transition-all cursor-pointer shrink-0 flex items-center gap-1.5 shadow-sm"
            title="開啟訓輔處全班/全級/全校集體魔法大加分控制台"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
            <span>🛡️ 訓輔全班/全級加分</span>
          </button>
          <button
            type="button"
            onClick={() => setShowManualModal(!showManualModal)}
            className="text-xs font-black text-purple-800 bg-purple-100 hover:bg-purple-200 border border-purple-300 px-3 py-2 rounded-xl transition-all cursor-pointer shrink-0 flex items-center gap-1"
          >
            <Users className="w-3.5 h-3.5" /> 快速名冊
          </button>
          <button
            type="button"
            onClick={() => setIsUnlocked(false)}
            className="text-xs font-black text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl transition-all cursor-pointer shrink-0"
          >
            🔒 鎖定
          </button>
        </div>
      </motion.div>

      {/* Main Dual-Column Workspace (Reproducing media_1789523283305.png) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: 積分發放控制面板 (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border-2 border-purple-200 shadow-md overflow-hidden">
          {/* Panel Header */}
          <div className="bg-gradient-to-r from-purple-700 via-indigo-700 to-purple-800 text-white px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2 font-black text-sm tracking-wide">
              <span>🎛️</span>
              <span>積分發放控制面板</span>
            </div>
            <span className="text-xs text-purple-200 font-bold">
              模式: RFID 硬件直讀 + 模擬器
            </span>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Radar Sensor Pulse Container */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-indigo-950 via-slate-900 to-purple-950 p-6 text-center text-white border border-indigo-400/40 shadow-inner">
              {/* Radar Concentric Rings */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-30">
                <div className="w-28 h-28 rounded-full border border-purple-400 animate-ping" />
                <div className="w-44 h-44 rounded-full border border-indigo-300 absolute" />
                <div className="w-60 h-60 rounded-full border border-purple-500/50 absolute" />
              </div>

              <div className="relative z-10 flex flex-col items-center">
                <div className="w-14 h-14 rounded-full bg-indigo-500/30 border-2 border-purple-300 flex items-center justify-center text-2xl shadow-lg mb-2">
                  📡
                </div>
                <div className="text-sm font-black tracking-wider text-purple-200 flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>等待 RFID 學生智能卡感應...</span>
                </div>
                <p className="text-[11px] text-slate-300 mt-1 font-mono">
                  請將實體卡放置讀卡器上，或點擊右下角模擬器感應
                </p>
              </div>
            </div>

            {/* 選擇嘉許積點 Section */}
            <div>
              <div className="text-xs font-black text-slate-700 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1 text-purple-950">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                  <span>選擇嘉許積點</span>
                </span>
                <span className="text-xs font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                  當前設定: +{effectivePoints} 點
                </span>
              </div>

              {/* Preset Buttons */}
              <div className="grid grid-cols-4 gap-2.5 mb-2.5">
                {[1, 2, 5, 10].map((pt) => {
                  const isSelected = !customPointsInput && selectedPoints === pt;
                  return (
                    <button
                      key={pt}
                      type="button"
                      onClick={() => {
                        setSelectedPoints(pt);
                        setCustomPointsInput('');
                      }}
                      className={`py-2.5 rounded-2xl font-black text-xs sm:text-sm transition-all border cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-tr from-amber-400 to-amber-500 text-amber-950 border-amber-500 shadow-md scale-[1.02]'
                          : 'bg-amber-50/60 hover:bg-amber-100/70 text-slate-700 border-amber-200'
                      }`}
                    >
                      ⭐ +{pt}
                    </button>
                  );
                })}
              </div>

              {/* Custom Points Field */}
              <input
                type="number"
                min="1"
                max="100"
                placeholder="✨ 或輸入其它神奇積點數 (例如: 15, 20)..."
                value={customPointsInput}
                onChange={(e) => setCustomPointsInput(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-300 focus:border-purple-400 rounded-xl focus:outline-none font-bold"
              />
            </div>

            {/* 選擇特質 Section */}
            <div>
              <div className="text-xs font-black text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1 text-purple-950">
                <Layers className="w-4 h-4 text-purple-600" />
                <span>選擇特質 (Aspect)</span>
              </div>

              {/* 6 Category Selector Chips */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
                {GCCPS_ASPECTS.map((aspect) => {
                  const isSelected = selectedAspect === aspect;
                  return (
                    <button
                      key={aspect}
                      type="button"
                      onClick={() => handleSelectAspect(aspect)}
                      className={`py-2 px-2 rounded-xl text-xs font-black transition-all border text-center truncate cursor-pointer ${
                        isSelected
                          ? 'bg-purple-600 text-white border-purple-700 shadow-sm scale-105'
                          : 'bg-purple-50 hover:bg-purple-100 text-purple-900 border-purple-200'
                      }`}
                    >
                      {aspect}
                    </button>
                  );
                })}
              </div>

              {/* Sub-reason dropdown based on aspect */}
              <div className="mb-2.5">
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  {selectedAspect} 嘉獎範疇與指標理由：
                </label>
                <div className="relative">
                  <select
                    value={aspectSubReason}
                    onChange={(e) => {
                      setAspectSubReason(e.target.value);
                      setCustomReason('');
                    }}
                    className="w-full appearance-none bg-purple-50/70 border border-purple-300 focus:border-purple-500 rounded-xl px-3.5 py-2.5 pr-8 text-xs font-black text-slate-800 focus:outline-none cursor-pointer"
                  >
                    {selectedAspect === '達成指標' &&
                      INDICATORS_LIST.map((ind) => (
                        <option key={ind} value={ind}>
                          🎯 {ind}
                        </option>
                      ))}
                    {selectedAspect === '語文' &&
                      LANGUAGE_LIST.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    {selectedAspect === '體藝' &&
                      SPORTS_ARTS_LIST.map((sa) => (
                        <option key={sa} value={sa}>
                          {sa}
                        </option>
                      ))}
                    {selectedAspect === '學業' &&
                      ACADEMIC_LIST.map((ac) => (
                        <option key={ac} value={ac}>
                          📚 {ac}
                        </option>
                      ))}
                    {selectedAspect === '宗德' &&
                      SPIRITUAL_LIST.map((sp) => (
                        <option key={sp} value={sp}>
                          ✝️ {sp}
                        </option>
                      ))}
                    {selectedAspect === '圖書' &&
                      LIBRARY_LIST.map((lb) => (
                        <option key={lb} value={lb}>
                          📖 {lb}
                        </option>
                      ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-purple-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Custom praise comment */}
              <input
                type="text"
                placeholder="✍️ 或親自寫下其它讚賞小評語..."
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-300 focus:border-purple-400 rounded-xl focus:outline-none font-bold"
              />
            </div>

            {/* Armed Status Banner / Action Indicator */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-100 via-indigo-100 to-pink-100 border border-purple-300 text-purple-950 font-black text-xs flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600 animate-spin" />
                <span>
                  魔法感應就緒：將為感應學生頒發 <b>+{effectivePoints} 點</b>【
                  {selectedAspect}：{effectiveReason}】
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: 當前感應登入的同學 & 魔法感應器實時電波日誌 (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Card 1: ✨ 當前感應登入的同學 ✨ */}
          <div className="bg-white rounded-3xl border-2 border-amber-300 shadow-md overflow-hidden">
            <div className="bg-gradient-to-r from-amber-400 to-amber-500 text-amber-950 px-5 py-3 font-black text-xs tracking-wide flex items-center justify-between">
              <span>✨ 當前感應登入的同學 ✨</span>
              <span className="text-[10px] bg-white/70 px-2 py-0.5 rounded-md">
                即時卡片讀取
              </span>
            </div>

            <div className="p-5">
              {lastScannedStudent && lastAwardInfo ? (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-400 text-white flex items-center justify-center text-3xl shadow-sm shrink-0">
                      🎓
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-black text-slate-800">
                          {lastScannedStudent.name}
                        </span>
                        <span className="text-xs bg-amber-400 text-amber-950 px-2 py-0.5 rounded-md font-black">
                          {lastScannedStudent.class} 班
                        </span>
                      </div>
                      <p className="text-xs font-mono text-slate-500">
                        {lastScannedStudent.nameEn}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                        卡號 (條碼): {lastScannedStudent.barcode || lastScannedStudent.id}{lastScannedStudent.cardId ? ` · RFID: ${lastScannedStudent.cardId}` : ''} · 座號: {lastScannedStudent.number}號
                      </p>
                    </div>
                  </div>

                  {/* Points Change Display */}
                  <div className="bg-amber-50 rounded-2xl p-3 border border-amber-200 flex items-center justify-around text-center">
                    <div>
                      <div className="text-[10px] text-slate-500 font-bold">加分前</div>
                      <div className="text-base font-black text-slate-700">
                        {lastAwardInfo.prevPoints} 點
                      </div>
                    </div>
                    <div className="text-xl font-black text-amber-600">➡️</div>
                    <div>
                      <div className="text-[10px] text-slate-500 font-bold">加分後</div>
                      <div className="text-lg font-black text-emerald-700">
                        {lastAwardInfo.newPoints} 點
                      </div>
                    </div>
                    <div>
                      <span className="inline-block bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black text-xs px-2.5 py-1 rounded-full shadow-xs">
                        +{lastAwardInfo.points} 點
                      </span>
                    </div>
                  </div>

                  {/* Success Reason Banner */}
                  <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-900 text-xs font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      成功發放！理由：「{lastAwardInfo.reason}」
                    </span>
                  </div>
                </motion.div>
              ) : (
                <div className="py-10 text-center space-y-2">
                  <div className="text-4xl animate-bounce">🌈</div>
                  <h4 className="text-sm font-black text-slate-700">
                    魔法感應中... 快把學生卡放上來吧！✨
                  </h4>
                  <p className="text-xs text-slate-400 font-bold max-w-xs mx-auto">
                    請將實體卡放置讀卡器上，或點擊下方模擬器中的名字感應！
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: 📜 魔法感應器實時電波日誌 */}
          <div className="bg-slate-950 rounded-3xl border-2 border-slate-800 shadow-md overflow-hidden text-emerald-400 font-mono">
            <div className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex items-center justify-between text-xs font-black">
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                <span>📜 魔法感應器實時電波日誌</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('確定要清空全校學生的積點交易流水記錄嗎？')) {
                      pointsDbService.clearTransactions();
                      addLog('🧹 已清空全校積點交易流水記錄！');
                    }
                  }}
                  className="text-[10px] text-slate-400 hover:text-red-400 hover:bg-slate-800 px-2 py-0.5 rounded border border-slate-700 transition-colors flex items-center gap-1 cursor-pointer"
                  title="清空全校積點交易流水記錄"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>清空流水</span>
                </button>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              </div>
            </div>

            <div className="p-3.5 text-[11px] space-y-1.5 max-h-[220px] overflow-y-auto leading-relaxed">
              {waveLogs.map((log, i) => (
                <div key={i} className="whitespace-pre-wrap break-all opacity-90">
                  {log}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Manual Fallback Modal for Whole Class / Dropdown Awarding */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl max-w-md w-full p-6 border-2 border-purple-300 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-600" />
                <span>全班 / 名冊直接加分</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="text-slate-400 hover:text-slate-600 font-black text-sm"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                選擇班級：
              </label>
              <select
                value={manualClass}
                onChange={(e) => setManualClass(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2 text-xs font-bold"
              >
                {ALL_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls} 班
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                選擇對象：
              </label>
              <select
                value={manualStudentId}
                onChange={(e) => setManualStudentId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2 text-xs font-bold"
              >
                <option value="ALL">🌟 全班同學一併加分</option>
                {pointsDbService.getStudentsByClass(manualClass).map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.number}號 {st.name} ({st.points}點)
                  </option>
                ))}
              </select>
            </div>

            <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-xs text-purple-900 font-bold">
              將頒發：<b>+{effectivePoints} 點</b>【{selectedAspect}：{effectiveReason}】
            </div>

            <button
              type="button"
              onClick={() => {
                const teacherName = currentAccount?.name || '善導教師';
                if (manualStudentId === 'ALL') {
                  const classList = pointsDbService.getStudentsByClass(manualClass);
                  classList.forEach((st) => {
                    pointsDbService.awardPoints(
                      { studentId: st.id },
                      effectivePoints,
                      effectiveReason,
                      teacherName,
                      selectedAspect
                    );
                  });
                  addLog(`🎉 成功為 ${manualClass} 班 全體同學 (${classList.length} 人) 各頒發 +${effectivePoints} 點！`);
                } else {
                  const st = pointsDbService.findStudent({ studentId: manualStudentId });
                  if (st) {
                    pointsDbService.awardPoints(
                      { studentId: st.id },
                      effectivePoints,
                      effectiveReason,
                      teacherName,
                      selectedAspect
                    );
                    addLog(`🎉 成功為 ${st.class} 班 ${st.name} 頒發 +${effectivePoints} 點！`);
                  }
                }
                playChimeSound('success');
                setShowManualModal(false);
              }}
              className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-black text-xs rounded-xl shadow-xs transition-all cursor-pointer"
            >
              確認發放
            </button>
          </motion.div>
        </div>
      )}

      {/* Floating RFID Simulator Drawer */}
      <RfidSimulatorDrawer
        title="RFID 智能卡感應模擬器"
        onSimulateSwipe={handleCardSwiped}
      />
    </div>
  );
};
