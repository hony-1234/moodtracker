import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, 
  Maximize2, 
  Minimize2, 
  Award, 
  User, 
  ShieldCheck, 
  Laptop, 
  Gift, 
  Star, 
  Trophy, 
  GraduationCap, 
  Sparkles,
  Home,
  Radio
} from 'lucide-react';
import { UnifiedAccount, getStoredUnifiedAccount } from '../../utils/unifiedAccount';
import { getPublicAssetUrl } from '../../utils/assetHelper';
import { pointsDbService, PointStudent } from './data/pointsDbService';

import { StudentProfileTab } from './tabs/StudentProfileTab';
import { GiftsShowcaseTab } from './tabs/GiftsShowcaseTab';
import { HallOfFameTab } from './tabs/HallOfFameTab';
import { TeacherAwardTab } from './tabs/TeacherAwardTab';
import { PrefectDutyTab } from './tabs/PrefectDutyTab';
import { GuidanceDisciplineTab } from './tabs/GuidanceDisciplineTab';
import { KioskTab } from './tabs/KioskTab';

interface PointsRewardSystemViewProps {
  onBack: () => void;
  currentAccount?: UnifiedAccount | null;
  onAccountChange?: (account: UnifiedAccount | null) => void;
  returnViewLabel?: string;
  initialTab?: string;
  sourceContext?: 'church' | 'basketball' | 'student-card' | 'prefect' | 'default';
}

export const PointsRewardSystemView: React.FC<PointsRewardSystemViewProps> = ({
  onBack,
  currentAccount,
  onAccountChange,
  returnViewLabel = '校園地圖',
  initialTab,
  sourceContext
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Determine starting tab based on source context or initialTab
  const getStartingTab = () => {
    if (sourceContext === 'prefect') return 'prefect-duty';
    if (sourceContext === 'student-card') {
      if (initialTab && ['award-points', 'guidance-discipline', 'kiosk'].includes(initialTab)) {
        return initialTab;
      }
      return 'award-points';
    }
    if (sourceContext === 'basketball') return 'summary-reports';
    if (sourceContext === 'church') {
      if (initialTab === 'student-shop') return 'student-shop';
      return 'student-profile';
    }
    if (initialTab && ['student-profile', 'student-shop', 'summary-reports'].includes(initialTab)) {
      return initialTab;
    }
    return 'student-profile';
  };

  const [currentTab, setCurrentTab] = useState<string>(getStartingTab);

  // Active unified account state
  const [activeAccount, setActiveAccount] = useState<UnifiedAccount | null>(() => {
    return currentAccount || getStoredUnifiedAccount();
  });

  const [activeStudentPoints, setActiveStudentPoints] = useState<number>(0);

  // Teacher and student terminal context detection
  const isTeacherUser = Boolean(
    activeAccount &&
    (activeAccount.role === 'teacher' ||
     activeAccount.role === 'admin' ||
     (activeAccount.email && activeAccount.email.endsWith('@gccps.edu.hk') && !activeAccount.email.startsWith('s')))
  );

  const isStudentTerminal = 
    sourceContext === 'church' || 
    sourceContext === 'basketball' || 
    sourceContext === 'student-terminal' ||
    activeAccount?.role === 'student' || 
    returnViewLabel === '學生登入' ||
    returnViewLabel === '校園探索地圖' ||
    returnViewLabel === '學生心情花園' ||
    (sourceContext !== 'student-card' && returnViewLabel !== '教師管理後台');

  const showGuidanceTab = !isStudentTerminal && (isTeacherUser || sourceContext === 'student-card');

  // Prevent student terminal from accessing teacher/restricted tabs, and ensure clear separation between Church and Ranking
  useEffect(() => {
    if (
      isStudentTerminal &&
      (currentTab === 'award-points' ||
        currentTab === 'prefect-duty' ||
        currentTab === 'guidance-discipline' ||
        currentTab === 'kiosk')
    ) {
      setCurrentTab('student-profile');
    }
    // Church page strictly never shows summary-reports
    if (sourceContext === 'church' && currentTab === 'summary-reports') {
      setCurrentTab('student-profile');
    }
    // Basketball court / ranking page strictly never shows student-profile or student-shop
    if (sourceContext === 'basketball' && (currentTab === 'student-profile' || currentTab === 'student-shop')) {
      setCurrentTab('summary-reports');
    }
  }, [isStudentTerminal, sourceContext, currentTab]);

  // Sync active account and points
  useEffect(() => {
    const acc = currentAccount || getStoredUnifiedAccount();
    setActiveAccount(acc);

    const updatePoints = () => {
      let st: PointStudent | undefined;
      if (acc && acc.role === 'student') {
        st = pointsDbService.findStudent({
          email: acc.email,
          studentId: acc.studentId,
          class: acc.class,
          number: acc.number
        });
      }
      if (!st && acc?.email?.toLowerCase().includes('hony')) {
        const all = pointsDbService.getAllStudents();
        st = all.find(s => s.id === 's_test_hony') || all[0];
      }
      if (st) {
        setActiveStudentPoints(st.points);
      } else {
        setActiveStudentPoints(null);
      }
    };

    updatePoints();
    window.addEventListener('gccps:points-updated', updatePoints);
    return () => window.removeEventListener('gccps:points-updated', updatePoints);
  }, [currentAccount]);

  // When initialTab changes from parent
  useEffect(() => {
    if (initialTab && initialTab !== 'portal') {
      setCurrentTab(initialTab);
    }
  }, [initialTab]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };



  return (
    <motion.div
      ref={containerRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#fdfbf7] via-[#fffdfa] to-[#fbf7ee] text-slate-800 select-none overflow-hidden"
    >
      {/* Top Navigation Control Bar (Website Tone & Style) */}
      <header className="bg-white/95 backdrop-blur-md border-b-2 border-amber-200/90 px-3 md:px-6 py-2.5 flex items-center justify-between shadow-xs shrink-0 z-20 gap-3">
        {/* Left: Return & School Brand */}
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-black text-xs md:text-sm shadow-xs border border-amber-300 active:scale-95 transition-all cursor-pointer"
            title={`返回${returnViewLabel}`}
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
            <span>返回{returnViewLabel}</span>
          </button>

          <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l-2 border-amber-200">
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center overflow-hidden shrink-0">
              <img
                src={getPublicAssetUrl('/學校圖檔/學校logo/school_logo.png')}
                alt="天主教善導小學校徽"
                className="w-7 h-7 object-contain"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm font-black text-slate-900 leading-none">
                  天主教善導小學 · 學生積點與禮品展館
                </h1>
                <span className="text-[10px] bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.2 rounded-full font-black">
                  本地無縫版
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-bold leading-none mt-1">
                校訓：仁愛、忍耐 • 學生德智體群美全人閃耀獎勵平台
              </p>
            </div>
          </div>
        </div>

        {/* Center: Current Campus Landmark Badge (Force Entry Through Map Mode) */}
        <div className="flex items-center gap-2 bg-amber-50/90 border-2 border-amber-300/80 px-3 sm:px-4 py-1.5 rounded-2xl shadow-xs">
          <span className="text-xs sm:text-sm font-black text-amber-950 flex items-center gap-1.5">
            {sourceContext === 'prefect' ? '🛡️ 風紀當值報到系統 · 隊員考勤打卡' : (
              <>
                {currentTab === 'student-profile' && '⛪ 聖堂 · 個人成績與積點'}
                {currentTab === 'student-shop' && '⛪ 聖堂 · 精彩校園禮品展館'}
                {currentTab === 'summary-reports' && '🏀 活力球場 · 各領域榮譽龍虎榜'}
                {currentTab === 'award-points' && '💻 學生卡系統 · RFID 嗶卡加分'}
                {currentTab === 'guidance-discipline' && '🛡️ 訓輔處 · 全班 / 全級加分'}
                {currentTab === 'kiosk' && '🎁 學生卡系統 · Kiosk 自助換領終端'}
                {currentTab === 'prefect-duty' && '💻 學生卡系統 · 風紀當值報到'}
              </>
            )}
          </span>
          <span className="text-[10px] text-amber-800 font-bold hidden md:inline bg-amber-200/60 px-2 py-0.5 rounded-full border border-amber-300/70">
            {sourceContext === 'prefect' ? '風紀專用' : sourceContext === 'student-card' ? '教師終端' : '學生終端'}
          </span>
        </div>

        {/* Right: Active Student Identity Chip & Fullscreen */}
        <div className="flex items-center gap-2">
          {activeAccount && activeAccount.role === 'student' ? (
            <div className="flex items-center gap-2 bg-amber-50 border border-amber-300 px-3 py-1 rounded-2xl shadow-2xs">
              <span className="text-base">🎒</span>
              <div className="text-left hidden md:block leading-tight">
                <div className="text-xs font-black text-slate-800">
                  {activeAccount.class} 班 {activeAccount.number} 號 {activeAccount.chineseName || '同學'}
                </div>
                <div className="text-[10px] font-bold text-amber-800 flex items-center gap-0.5">
                  <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                  <span>{activeStudentPoints ?? 0} 點可用積點</span>
                </div>
              </div>
            </div>
          ) : activeAccount && activeAccount.role === 'teacher' ? (
            <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-300 px-3 py-1 rounded-2xl text-xs font-black text-emerald-900 shadow-2xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>教師管理身分 (已連線)</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-2xl text-xs font-bold text-slate-600">
              <span>🎒 訪客瀏覽模式 (未登入)</span>
            </div>
          )}

          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-white hover:bg-amber-50 text-slate-600 hover:text-slate-900 border border-amber-200 shadow-2xs transition-all cursor-pointer"
            title={isFullscreen ? '還原視窗' : '全螢幕顯示'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Fast Tab Navigation Strip */}
      {sourceContext !== 'prefect' && (
        <div className="bg-amber-50/80 border-b border-amber-200/80 px-4 md:px-8 py-2 flex items-center justify-between gap-3 overflow-x-auto shrink-0 z-10 text-xs font-bold">
          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
            {sourceContext === 'student-card' ? (
              <>
                {/* IN TEACHER STUDENT CARD MODE: EXACTLY 3 TABS */}
                <button
                  onClick={() => setCurrentTab('award-points')}
                  className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    currentTab === 'award-points'
                      ? 'bg-indigo-600 text-white shadow-xs font-black'
                      : 'text-indigo-900 bg-white/70 hover:bg-indigo-100/70 border border-indigo-200'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>⚡ RFID 嗶卡加分</span>
                </button>

                <button
                  onClick={() => setCurrentTab('guidance-discipline')}
                  className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    currentTab === 'guidance-discipline'
                      ? 'bg-indigo-700 text-white shadow-xs font-black ring-2 ring-indigo-400/40'
                      : 'text-indigo-900 bg-white/70 hover:bg-indigo-100/70 border border-indigo-200'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                  <span>🛡️ 訓輔全級加分</span>
                </button>

                <button
                  onClick={() => setCurrentTab('kiosk')}
                  className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    currentTab === 'kiosk'
                      ? 'bg-emerald-600 text-white shadow-xs font-black'
                      : 'text-emerald-900 bg-white/70 hover:bg-emerald-100/70 border border-emerald-200'
                  }`}
                >
                  <Gift className="w-3.5 h-3.5 text-emerald-600" />
                  <span>🎁 Kiosk 系統</span>
                </button>
              </>
            ) : sourceContext === 'church' ? (
              <>
                {/* IN CHURCH: STRICTLY ONLY STUDENT PROFILE AND GIFTS SHOWCASE (NO SUMMARY REPORTS) */}
                <button
                  onClick={() => setCurrentTab('student-profile')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    currentTab === 'student-profile'
                      ? 'bg-amber-500 text-white shadow-xs font-black'
                      : 'text-amber-900 hover:bg-amber-100/80'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>個人成績與積點</span>
                </button>

                <button
                  onClick={() => setCurrentTab('student-shop')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    currentTab === 'student-shop'
                      ? 'bg-amber-500 text-white shadow-xs font-black'
                      : 'text-amber-900 hover:bg-amber-100/80'
                  }`}
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>精彩禮品展館</span>
                </button>
              </>
            ) : (sourceContext === 'basketball' || (isStudentTerminal && currentTab === 'summary-reports')) ? (
              <>
                {/* IN BASKETBALL COURT / RANKING PAGE: STRICTLY ONLY SUMMARY REPORTS (NEVER SHOW PROFILE OR SHOP) */}
                <button
                  onClick={() => setCurrentTab('summary-reports')}
                  className="px-3.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 bg-amber-500 text-white shadow-xs font-black"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>榮譽龍虎榜</span>
                </button>
              </>
            ) : isStudentTerminal ? (
              <>
                {/* GENERAL STUDENT VIEW: NO SUMMARY REPORTS UNLESS BASKETBALL */}
                <button
                  onClick={() => setCurrentTab('student-profile')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    currentTab === 'student-profile'
                      ? 'bg-amber-500 text-white shadow-xs font-black'
                      : 'text-amber-900 hover:bg-amber-100/80'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>個人成績與積點</span>
                </button>

                <button
                  onClick={() => setCurrentTab('student-shop')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    currentTab === 'student-shop'
                      ? 'bg-amber-500 text-white shadow-xs font-black'
                      : 'text-amber-900 hover:bg-amber-100/80'
                  }`}
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>精彩禮品展館</span>
                </button>
              </>
            ) : (
              <>
                {/* TEACHER MANAGEMENT FULL VIEW */}
                <button
                  onClick={() => setCurrentTab('student-profile')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    currentTab === 'student-profile'
                      ? 'bg-amber-500 text-white shadow-xs font-black'
                      : 'text-amber-900 hover:bg-amber-100/80'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>個人成績與積點</span>
                </button>

                <button
                  onClick={() => setCurrentTab('student-shop')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    currentTab === 'student-shop'
                      ? 'bg-amber-500 text-white shadow-xs font-black'
                      : 'text-amber-900 hover:bg-amber-100/80'
                  }`}
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>精彩禮品展館</span>
                </button>

                <button
                  onClick={() => setCurrentTab('summary-reports')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    currentTab === 'summary-reports'
                      ? 'bg-amber-500 text-white shadow-xs font-black'
                      : 'text-amber-900 hover:bg-amber-100/80'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>榮譽龍虎榜</span>
                </button>

                <div className="h-4 w-px bg-amber-300 mx-1 shrink-0" />

                <button
                  onClick={() => setCurrentTab('award-points')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    currentTab === 'award-points'
                      ? 'bg-indigo-600 text-white shadow-xs font-black'
                      : 'text-indigo-900 hover:bg-indigo-100/70'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>RFID 嗶卡加分</span>
                </button>

                {showGuidanceTab && (
                  <button
                    onClick={() => setCurrentTab('guidance-discipline')}
                    className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                      currentTab === 'guidance-discipline'
                        ? 'bg-indigo-700 text-white shadow-xs font-black ring-2 ring-indigo-400/40'
                        : 'text-indigo-900 bg-indigo-100/70 border border-indigo-300/80 hover:bg-indigo-200/80 font-black'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                    <span>🛡️ 訓輔全班/全級加分</span>
                  </button>
                )}

                <button
                  onClick={() => setCurrentTab('kiosk')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    currentTab === 'kiosk'
                      ? 'bg-emerald-600 text-white shadow-xs font-black'
                      : 'text-emerald-900 hover:bg-emerald-100/70'
                  }`}
                >
                  <Gift className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Kiosk 系統</span>
                </button>

                <button
                  onClick={() => setCurrentTab('prefect-duty')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    currentTab === 'prefect-duty'
                      ? 'bg-purple-600 text-white shadow-xs font-black'
                      : 'text-purple-900 hover:bg-purple-100/70'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>風紀報到</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Main Content Area (Native React Views) */}
      <main className="flex-1 w-full overflow-y-auto px-4 md:px-8 py-6">
        <div className="max-w-7xl mx-auto pb-8">
          <AnimatePresence mode="wait">
            {currentTab === 'student-profile' && (
              <motion.div
                key="student-profile"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <StudentProfileTab
                  currentAccount={activeAccount}
                  onNavigateTab={setCurrentTab}
                />
              </motion.div>
            )}

            {currentTab === 'student-shop' && (
              <motion.div
                key="student-shop"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <GiftsShowcaseTab
                  currentAccount={activeAccount}
                  onNavigateTab={setCurrentTab}
                />
              </motion.div>
            )}

            {currentTab === 'summary-reports' && (
              <motion.div
                key="summary-reports"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <HallOfFameTab
                  currentAccount={activeAccount}
                  onNavigateTab={setCurrentTab}
                />
              </motion.div>
            )}

            {currentTab === 'award-points' && (
              <motion.div
                key="award-points"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <TeacherAwardTab
                  currentAccount={activeAccount}
                  onNavigateTab={setCurrentTab}
                />
              </motion.div>
            )}

            {currentTab === 'guidance-discipline' && (
              <motion.div
                key="guidance-discipline"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <GuidanceDisciplineTab
                  currentAccount={activeAccount}
                  onNavigateTab={setCurrentTab}
                />
              </motion.div>
            )}

            {currentTab === 'kiosk' && (
              <motion.div
                key="kiosk"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <KioskTab
                  currentAccount={activeAccount}
                  onNavigateTab={setCurrentTab}
                />
              </motion.div>
            )}

            {currentTab === 'prefect-duty' && (
              <motion.div
                key="prefect-duty"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <PrefectDutyTab
                  currentAccount={activeAccount}
                  onNavigateTab={setCurrentTab}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </motion.div>
  );
};
