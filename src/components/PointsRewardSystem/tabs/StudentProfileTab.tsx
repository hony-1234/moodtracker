import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Sparkles, 
  Award, 
  Star, 
  User, 
  Clock, 
  ShieldCheck, 
  Gift, 
  QrCode, 
  Search, 
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  Calendar,
  Layers,
  Trash2
} from 'lucide-react';
import { pointsDbService, PointStudent, PointTransaction } from '../data/pointsDbService';
import { UnifiedAccount } from '../../../utils/unifiedAccount';
import { AspectHexagonChart } from '../common/AspectHexagonChart';

interface StudentProfileTabProps {
  currentAccount?: UnifiedAccount | null;
  onNavigateTab: (tab: string) => void;
}

export const StudentProfileTab: React.FC<StudentProfileTabProps> = ({
  currentAccount,
  onNavigateTab
}) => {
  const [selectedStudent, setSelectedStudent] = useState<PointStudent | null>(null);
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterClass, setFilterClass] = useState<string>('ALL');

  // Load active student profile
  const refreshStudentData = () => {
    let student: PointStudent | undefined;
    if (currentAccount && currentAccount.role === 'student') {
      student = pointsDbService.findStudent({
        email: currentAccount.email,
        studentId: currentAccount.studentId,
        class: currentAccount.class,
        number: currentAccount.number
      });
    }
    
    // Default to testing student if logged in as testing or no student found
    if (!student && currentAccount?.email?.toLowerCase().includes('hony')) {
      const all = pointsDbService.getAllStudents();
      student = all.find(s => s.id === 's_test_hony') || all[0];
    }

    if (student) {
      setSelectedStudent({ ...student });
      setTransactions(pointsDbService.getTransactions(student.id));
    } else {
      setSelectedStudent(null);
      setTransactions([]);
    }
  };

  useEffect(() => {
    refreshStudentData();
    const handleUpdate = () => refreshStudentData();
    window.addEventListener('gccps:points-updated', handleUpdate);
    window.addEventListener('gccps:transactions-updated', handleUpdate);
    return () => {
      window.removeEventListener('gccps:points-updated', handleUpdate);
      window.removeEventListener('gccps:transactions-updated', handleUpdate);
    };
  }, [currentAccount]);

  // Handle switching student preview
  const handleSelectClassmate = (st: PointStudent) => {
    setSelectedStudent({ ...st });
    setTransactions(pointsDbService.getTransactions(st.id));
  };

  // Milestone Level Calculation
  const currentPoints = selectedStudent?.points || 0;
  let level = 1;
  let levelTitle = '🌱 萌芽之星';
  let nextLevelPoints = 100;

  if (currentPoints >= 1000) {
    level = 6;
    levelTitle = '👑 傳奇領航之星';
    nextLevelPoints = 2000;
  } else if (currentPoints >= 600) {
    level = 5;
    levelTitle = '🌟 閃耀鑽石之星';
    nextLevelPoints = 1000;
  } else if (currentPoints >= 350) {
    level = 4;
    levelTitle = '💎 卓越璀璨之星';
    nextLevelPoints = 600;
  } else if (currentPoints >= 200) {
    level = 3;
    levelTitle = '🚀 奮發進取之星';
    nextLevelPoints = 350;
  } else if (currentPoints >= 100) {
    level = 2;
    levelTitle = '🌿 茁壯成長之星';
    nextLevelPoints = 200;
  }

  const prevLevelPoints = level === 1 ? 0 : [0, 0, 100, 200, 350, 600, 1000][level];
  const progressPercent = Math.min(
    100,
    Math.max(10, Math.round(((currentPoints - prevLevelPoints) / (nextLevelPoints - prevLevelPoints)) * 100))
  );

  if (!selectedStudent) {
    return (
      <div className="max-w-md mx-auto my-12 bg-white/95 backdrop-blur-md rounded-3xl p-8 border-2 border-amber-300 shadow-xl text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-3xl mx-auto shadow-inner">
          🔒
        </div>
        <h3 className="text-xl font-black text-slate-800">請先登入學生個人帳號</h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          登入善導小學 Google 帳號後，即可在此查看你的個人星級獎勵卡、可用積點與詳細獲獎明細。
        </p>
      </div>
    );
  }

  const aspectScores = selectedStudent
    ? pointsDbService.getStudentAspectScores(selectedStudent.id)
    : {};

  const getCategoryIcon = (cat?: string) => {
    switch (cat) {
      case '達成指標':
        return '🎯';
      case '語文':
        return '🗣️';
      case '體藝':
        return '🎨';
      case '學業':
        return '📚';
      case '宗德':
        return '✝️';
      case '圖書':
        return '📖';
      case '校園服務':
        return '🛡️';
      case '品德仁愛':
        return '💖';
      default:
        return '🌟';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / En-En Greeting */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-amber-100/90 via-orange-100/70 to-amber-200/80 border-2 border-amber-300 rounded-3xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-center gap-4 text-amber-950"
      >
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-500 border-2 border-white flex items-center justify-center text-3xl shadow-md shrink-0 animate-bounce">
          🌟
        </div>
        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <h2 className="text-lg sm:text-xl font-black text-slate-800">
              {selectedStudent ? `歡迎回來，${selectedStudent.name} 同學！` : '學生個人積點成績查詢'}
            </h2>
            <span className="bg-amber-400/30 text-amber-900 border border-amber-400/50 text-xs font-black px-2.5 py-0.5 rounded-full">
              {levelTitle} (Lv.{level})
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 font-bold mt-1">
            「每一份努力都被看見！持續在校園展現仁愛與忍耐的美德，積累閃耀積點換取目標獎勵吧！」✨
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="px-3.5 py-1.5 bg-amber-100/90 text-amber-900 border border-amber-300/80 font-bold text-xs rounded-2xl flex items-center gap-1.5">
            <span>🗺️ 前往禮品展館或球場請返回校園地圖</span>
          </div>
        </div>
      </motion.div>

      {/* Main Grid: Left Student Card & Milestone | Right Hexagon Chart & Merit History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Student Card & Progress (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Student Profile Identity Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-gradient-to-br from-amber-400/20 via-orange-300/20 to-amber-500/25 border-2 border-amber-400/60 rounded-3xl p-6 shadow-md relative overflow-hidden backdrop-blur-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black px-2.5 py-1 rounded-full bg-amber-500 text-white shadow-xs">
                  {selectedStudent?.class || '4C'} 班
                </span>
                <span className="text-xs font-bold text-slate-600">
                  {selectedStudent?.year || 'P.4'}
                </span>
              </div>
              <div className="text-xs font-bold text-amber-900 bg-white/70 px-2.5 py-1 rounded-full flex items-center gap-1 border border-amber-300">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                <span>天主教善導小學</span>
              </div>
            </div>

            {/* Student Avatar & Full Name */}
            <div className="flex items-center gap-4 mb-5">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-amber-300 to-amber-500 p-1 shadow-md shrink-0">
                <div className="w-full h-full rounded-xl bg-white flex items-center justify-center text-4xl shadow-inner">
                  🎓
                </div>
              </div>
              <div>
                <h3 className="text-2xl font-black text-slate-800 tracking-tight">
                  {selectedStudent?.name || '陳樂萱'}
                </h3>
                <p className="text-xs font-mono font-bold text-slate-500 tracking-wider">
                  {selectedStudent?.nameEn || 'CHAN LOK HUEN'}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="bg-white/70 px-2 py-0.5 rounded-md text-[11px] font-black text-slate-800">
                    座號: {selectedStudent?.number || '01'} 號
                  </span>
                  <span className="bg-amber-100/90 text-amber-900 px-2 py-0.5 rounded-md text-[11px] font-black">
                    學號: {selectedStudent?.studentNum || selectedStudent?.id}
                  </span>
                </div>
              </div>
            </div>

            {/* Big Points Showcase Counter */}
            <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 shadow-inner border border-amber-200 flex items-center justify-between mb-3">
              <div>
                <span className="text-xs font-black text-slate-600 flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span>目前可用消費點數 (可換領禮品)</span>
                </span>
                <div className="text-4xl font-black text-amber-950 tracking-tight flex items-baseline gap-1 mt-1">
                  <span>{currentPoints}</span>
                  <span className="text-base font-bold text-amber-800">點</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] font-bold text-slate-500">已領取榮譽禮品</div>
                <div className="text-lg font-black text-emerald-700 mt-0.5">
                  {selectedStudent?.redeemed || 0} <span className="text-xs">次</span>
                </div>
              </div>
            </div>

            {/* 1% Daily Compound Interest Banner */}
            <div className="bg-amber-500/10 border border-amber-300/80 rounded-2xl p-3 mb-4 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="text-base">💰</span>
                <div>
                  <div className="font-black text-amber-950 text-xs">每日 1% 儲蓄複利息自動結算</div>
                  <div className="text-[10px] text-amber-800 font-bold">
                    利息僅增加可用消費點數，不計入各規準得分與龍虎榜
                  </div>
                </div>
              </div>
              <div className="text-right pl-2 shrink-0">
                <div className="text-[10px] text-amber-700 font-bold">累計賺取利息</div>
                <div className="font-black text-amber-950 text-sm">+{selectedStudent?.totalInterestEarned || 0} 點</div>
              </div>
            </div>

            {/* Bottom Barcode / RFID Tag */}
            <div className="flex items-center justify-between pt-2 border-t border-amber-900/10 text-xs font-mono font-bold text-amber-900/80">
              <span className="flex items-center gap-1">
                <QrCode className="w-4 h-4" />
                <span>卡號: {selectedStudent?.barcode || '999999'}{selectedStudent?.cardId ? ` (${selectedStudent.cardId})` : ''}</span>
              </span>
              <span>天主教善導小學 · 學生終端</span>
            </div>
          </motion.div>

          {/* Milestone Level Progress Card */}
          <div className="bg-white/95 rounded-3xl p-5 border-2 border-amber-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-amber-600" />
                <span>階級晉升里程碑</span>
              </span>
              <span className="text-xs font-black text-amber-600">
                {levelTitle} (Lv.{level})
              </span>
            </div>

            <div className="relative w-full h-3.5 bg-amber-100 rounded-full overflow-hidden p-0.5 border border-amber-200">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full shadow-sm"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
              <span>目前 {currentPoints} 點</span>
              <span>距離下一階差 {Math.max(0, nextLevelPoints - currentPoints)} 點 (目標 {nextLevelPoints} 點)</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Hexagon Aspect Chart & Merit Transactions (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Hexagon Radar Chart for Student Stats */}
          <AspectHexagonChart
            scores={aspectScores}
            studentName={selectedStudent.name}
            totalPoints={pointsDbService.calculateMeritScore(selectedStudent)}
          />

          {/* Merit Transactions & History Card */}
          <div className="bg-white/95 rounded-3xl p-5 sm:p-6 border-2 border-amber-200 shadow-sm">
            <div className="flex items-center justify-between border-b border-amber-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-800">
                    閃耀積點獎勵歷程
                  </h4>
                  <p className="text-[11px] text-slate-500 font-bold">
                    記錄師長賦予的每一項品德、學業與服務嘉獎
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-amber-50 text-amber-800 border border-amber-200 text-xs font-black px-2.5 py-1 rounded-xl">
                  共 {transactions.length} 筆明細
                </span>
                {transactions.length > 0 && selectedStudent && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`確定要清空「${selectedStudent.name}」的所有積點明細歷程嗎？`)) {
                        pointsDbService.clearTransactions(selectedStudent.id);
                        refreshStudentData();
                      }
                    }}
                    className="text-[11px] font-bold text-slate-400 hover:text-red-500 hover:bg-red-50 px-2.5 py-1 rounded-xl border border-slate-200 hover:border-red-200 transition-colors flex items-center gap-1 cursor-pointer"
                    title="清空此學生的積點明細歷程"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>清空歷程</span>
                  </button>
                )}
              </div>
            </div>

            {/* Transactions List */}
            {transactions.length > 0 ? (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {transactions.map((tx) => (
                  <motion.div
                    key={tx.id}
                    whileHover={{ scale: 1.008 }}
                    className="p-3.5 rounded-2xl bg-amber-50/60 hover:bg-amber-50 border border-amber-200/80 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-white shadow-xs border border-amber-200 flex items-center justify-center text-lg shrink-0">
                        {getCategoryIcon(tx.category)}
                      </div>
                      <div className="truncate">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-800 truncate">
                            {tx.reason}
                          </span>
                          {tx.category && (
                            <span className="text-[10px] bg-white border border-amber-300 text-amber-900 font-black px-1.5 py-0.2 rounded-md">
                              {tx.category}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium mt-0.5">
                          <span>{tx.dateStr}</span>
                          <span>•</span>
                          <span>嘉許老師: {tx.teacherName || '學校教師'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span className="inline-flex items-center gap-0.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-black text-xs px-2.5 py-1 rounded-full shadow-xs">
                        +{tx.points} 點
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <Clock className="w-8 h-8 mx-auto text-amber-300" />
                <p className="text-xs font-bold">尚無獎勵加分明細，在課堂上積極發言獲取加分吧！</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
