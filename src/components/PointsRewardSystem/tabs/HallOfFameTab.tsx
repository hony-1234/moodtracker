import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Trophy, 
  Crown, 
  Medal, 
  Sparkles, 
  Users, 
  Star, 
  Heart, 
  BookOpen, 
  Activity, 
  ShieldCheck,
  TrendingUp,
  Filter
} from 'lucide-react';
import { pointsDbService, PointStudent } from '../data/pointsDbService';
import { UnifiedAccount } from '../../../utils/unifiedAccount';

interface HallOfFameTabProps {
  currentAccount?: UnifiedAccount | null;
  onNavigateTab: (tab: string) => void;
}

type AspectCategory = 'overall' | 'class' | 'virtue' | 'reading' | 'sports' | 'service';

export const HallOfFameTab: React.FC<HallOfFameTabProps> = ({
  currentAccount,
  onNavigateTab
}) => {
  const [aspect, setAspect] = useState<AspectCategory>('overall');
  const [yearFilter, setYearFilter] = useState<string>('ALL');
  const [topStudents, setTopStudents] = useState<PointStudent[]>([]);
  const [classRankings, setClassRankings] = useState<any[]>([]);
  const [currentStudent, setCurrentStudent] = useState<PointStudent | null>(null);
  const aspectCategoryMap: Record<string, string> = {
    virtue: '宗德',
    reading: '圖書',
    sports: '體藝',
    service: '達成指標',
  };

  const getStudentScore = (st: PointStudent | null | undefined): number => {
    if (!st) return 0;
    if (aspect !== 'overall' && aspect !== 'class' && aspectCategoryMap[aspect]) {
      const cat = aspectCategoryMap[aspect];
      return st.aspectScores?.[cat] || 0;
    }
    return pointsDbService.calculateMeritScore(st);
  };

  const loadRankings = () => {
    let list = pointsDbService.getStudentLeaderboard(100, yearFilter);
    if (aspect !== 'overall' && aspect !== 'class' && aspectCategoryMap[aspect]) {
      const cat = aspectCategoryMap[aspect];
      list = [...list].sort((a, b) => {
        const sA = a.aspectScores?.[cat] || 0;
        const sB = b.aspectScores?.[cat] || 0;
        return sB - sA;
      });
    }
    setTopStudents(list.slice(0, 50));
    setClassRankings(pointsDbService.getClassLeaderboard());

    let st: PointStudent | undefined;
    if (currentAccount && currentAccount.role === 'student') {
      st = pointsDbService.findStudent({
        email: currentAccount.email,
        studentId: currentAccount.studentId,
        class: currentAccount.class,
        number: currentAccount.number
      });
    }
    if (!st && currentAccount?.email?.toLowerCase().includes('hony')) {
      const all = pointsDbService.getAllStudents();
      st = all.find(s => s.id === 's_test_hony') || all[0];
    }
    setCurrentStudent(st || null);
  };

  useEffect(() => {
    loadRankings();
    const handleUpdate = () => loadRankings();
    window.addEventListener('gccps:points-updated', handleUpdate);
    return () => window.removeEventListener('gccps:points-updated', handleUpdate);
  }, [yearFilter, currentAccount, aspect]);

  // Current student rank
  const myRankIndex = topStudents.findIndex(s => s.id === currentStudent?.id);
  const myRank = myRankIndex >= 0 ? myRankIndex + 1 : '50+';

  const aspects = [
    { id: 'overall', label: '🏆 全校積點榜', icon: Trophy },
    { id: 'class', label: '🏫 班級榮譽榜', icon: Users },
    { id: 'virtue', label: '💖 品德仁愛榜', icon: Heart },
    { id: 'reading', label: '📖 書香閱讀榜', icon: BookOpen },
    { id: 'sports', label: '🏀 運動活力榜', icon: Activity },
    { id: 'service', label: '🛡️ 卓越服務榜', icon: ShieldCheck }
  ];

  // Top 3 Podium
  const top1 = topStudents[0];
  const top2 = topStudents[1];
  const top3 = topStudents[2];

  return (
    <div className="space-y-6">
      {/* Top Banner / Hero */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-amber-100/90 via-orange-100/70 to-amber-200/80 border-2 border-amber-300 rounded-3xl p-5 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-500 border-2 border-white flex items-center justify-center text-3xl shadow-md shrink-0">
            🏀
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-slate-800">活力操場 · 各領域榮譽龍虎榜</h2>
              <span className="bg-amber-400 text-amber-950 text-[11px] font-black px-2.5 py-0.5 rounded-full shadow-2xs">
                善導光榮榜
              </span>
            </div>
            <p className="text-xs text-slate-600 font-bold mt-0.5">
              表揚在品德、學業、閱讀、體育與服務展現卓越精神的同學與優秀班級！
            </p>
          </div>
        </div>

        {/* Current Student's Rank Chip */}
        {currentStudent && (
          <div className="bg-white px-4 py-2.5 rounded-2xl border-2 border-amber-300 shadow-xs flex items-center gap-3 shrink-0">
            <div className="text-right">
              <div className="text-[10px] font-bold text-slate-500">我的即時排名</div>
              <div className="text-sm font-black text-amber-950 flex items-center gap-1">
                <Crown className="w-4 h-4 text-amber-500" />
                <span>第 {myRank} 名 ({getStudentScore(currentStudent)} 分)</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('student-profile')}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-amber-950 font-black text-xs rounded-xl shadow-xs transition-all cursor-pointer"
            >
              我的成績
            </button>
          </div>
        )}
      </motion.div>

      {/* Aspect Category Tabs & Grade Filters */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Aspect Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          {aspects.map((asp) => {
            const Icon = asp.icon;
            const isActive = aspect === asp.id;
            return (
              <button
                key={asp.id}
                onClick={() => setAspect(asp.id as AspectCategory)}
                className={`px-3.5 py-2 rounded-2xl text-xs font-black transition-all shrink-0 cursor-pointer flex items-center gap-1.5 border ${
                  isActive
                    ? 'bg-amber-500 text-amber-950 border-amber-400 shadow-sm'
                    : 'bg-white hover:bg-amber-50 text-slate-700 border-amber-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{asp.label}</span>
              </button>
            );
          })}
        </div>

        {/* Grade Filter */}
        {aspect !== 'class' && (
          <div className="flex items-center gap-1.5 bg-white border-2 border-amber-200 p-1 rounded-2xl shrink-0">
            <span className="text-[11px] font-black text-slate-500 pl-2 flex items-center gap-1">
              <Filter className="w-3 h-3" /> 年級:
            </span>
            <button
              onClick={() => setYearFilter('ALL')}
              className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                yearFilter === 'ALL' ? 'bg-amber-400 text-amber-950' : 'text-slate-600 hover:bg-amber-50'
              }`}
            >
              全校
            </button>
            <button
              onClick={() => setYearFilter('PRIMARY_JUNIOR')}
              className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                yearFilter === 'PRIMARY_JUNIOR' ? 'bg-amber-400 text-amber-950' : 'text-slate-600 hover:bg-amber-50'
              }`}
            >
              初小 (P.1-P.3)
            </button>
            <button
              onClick={() => setYearFilter('PRIMARY_SENIOR')}
              className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                yearFilter === 'PRIMARY_SENIOR' ? 'bg-amber-400 text-amber-950' : 'text-slate-600 hover:bg-amber-50'
              }`}
            >
              高小 (P.4-P.6)
            </button>
          </div>
        )}
      </div>

      {/* VIEW 1: CLASS LEADERBOARD */}
      {aspect === 'class' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {classRankings.map((cls, idx) => {
            const isTop3 = idx < 3;
            return (
              <motion.div
                key={cls.className}
                whileHover={{ scale: 1.01 }}
                className={`bg-white rounded-3xl p-5 border-2 shadow-xs transition-all relative overflow-hidden flex items-center justify-between ${
                  idx === 0 
                    ? 'border-amber-400 bg-gradient-to-r from-amber-50/80 to-white ring-2 ring-amber-300' 
                    : isTop3 
                    ? 'border-amber-300' 
                    : 'border-slate-200'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-base shadow-xs shrink-0 ${
                      idx === 0
                        ? 'bg-gradient-to-tr from-amber-400 to-yellow-400 text-amber-950'
                        : idx === 1
                        ? 'bg-gradient-to-tr from-slate-200 to-slate-300 text-slate-800'
                        : idx === 2
                        ? 'bg-gradient-to-tr from-amber-600 to-amber-700 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900">
                      {cls.className} 班
                    </h3>
                    <p className="text-[11px] text-slate-500 font-bold">
                      全班人數: {cls.studentCount} 人 • 平均 {cls.avgPoints} 點
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-bold text-slate-500">班級總積點</div>
                  <div className="text-lg font-black text-amber-900 flex items-center justify-end gap-1">
                    <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                    <span>{cls.totalPoints}</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        /* VIEW 2: STUDENT PODIUM + LEADERBOARD LIST */
        <div className="space-y-6">
          {/* Top 3 Podium (冠亞季軍頒獎台) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
            {/* 2nd Place */}
            {top2 && (
              <motion.div
                whileHover={{ y: -3 }}
                className="bg-white rounded-3xl p-5 border-2 border-slate-300 shadow-sm flex flex-col items-center text-center relative order-2 md:order-1 mt-0 md:mt-6"
              >
                <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-800 flex items-center justify-center text-lg font-black shadow-xs mb-2">
                  🥈
                </div>
                <div className="w-16 h-16 rounded-2xl bg-slate-100 border-2 border-slate-200 flex items-center justify-center text-3xl shadow-inner mb-2">
                  🎒
                </div>
                <h4 className="text-base font-black text-slate-800">{top2.name}</h4>
                <p className="text-xs text-slate-500 font-bold">{top2.class} 班 ({top2.number} 號)</p>
                <div className="mt-3 bg-slate-100 text-slate-800 font-black text-xs px-3 py-1 rounded-full flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  <span>{getStudentScore(top2)} 分</span>
                </div>
              </motion.div>
            )}

            {/* 1st Place (Champion Center) */}
            {top1 && (
              <motion.div
                whileHover={{ y: -5 }}
                className="bg-gradient-to-b from-amber-100/90 via-amber-50 to-white rounded-3xl p-6 border-4 border-amber-400 shadow-lg flex flex-col items-center text-center relative order-1 md:order-2 ring-4 ring-amber-300/40"
              >
                <div className="absolute -top-3.5 bg-gradient-to-r from-amber-500 to-yellow-500 text-amber-950 font-black text-xs px-3.5 py-1 rounded-full shadow-md flex items-center gap-1">
                  <Crown className="w-4 h-4 fill-amber-300 text-amber-950" />
                  <span>榜首領航先鋒</span>
                </div>
                <div className="w-12 h-12 rounded-full bg-amber-400 text-amber-950 flex items-center justify-center text-2xl font-black shadow-md mb-2 mt-2">
                  🥇
                </div>
                <div className="w-20 h-20 rounded-2xl bg-amber-200 border-4 border-white flex items-center justify-center text-4xl shadow-md mb-2">
                  🌟
                </div>
                <h4 className="text-lg font-black text-slate-900">{top1.name}</h4>
                <p className="text-xs text-amber-900 font-bold">{top1.class} 班 ({top1.number} 號)</p>
                <div className="mt-3 bg-gradient-to-r from-amber-400 to-amber-500 text-amber-950 font-black text-sm px-4 py-1.5 rounded-full shadow-sm flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>{getStudentScore(top1)} 分</span>
                </div>
              </motion.div>
            )}

            {/* 3rd Place */}
            {top3 && (
              <motion.div
                whileHover={{ y: -3 }}
                className="bg-white rounded-3xl p-5 border-2 border-amber-600/40 shadow-sm flex flex-col items-center text-center relative order-3 mt-0 md:mt-8"
              >
                <div className="w-10 h-10 rounded-full bg-amber-600 text-white flex items-center justify-center text-lg font-black shadow-xs mb-2">
                  🥉
                </div>
                <div className="w-16 h-16 rounded-2xl bg-amber-50 border-2 border-amber-200 flex items-center justify-center text-3xl shadow-inner mb-2">
                  🎒
                </div>
                <h4 className="text-base font-black text-slate-800">{top3.name}</h4>
                <p className="text-xs text-slate-500 font-bold">{top3.class} 班 ({top3.number} 號)</p>
                <div className="mt-3 bg-amber-50 text-amber-800 font-black text-xs px-3 py-1 rounded-full border border-amber-200 flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  <span>{getStudentScore(top3)} 分</span>
                </div>
              </motion.div>
            )}
          </div>

          {/* Leaderboard Table (Ranks 4-20) */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-amber-200 shadow-sm">
            <div className="flex items-center justify-between border-b border-amber-100 pb-3 mb-3">
              <h4 className="text-sm font-black text-slate-800">
                龍虎榜傑出先鋒群 (第 4 - 20 名)
              </h4>
              <span className="text-xs text-slate-500 font-bold">
                資料即時更新
              </span>
            </div>

            <div className="space-y-2">
              {topStudents.slice(3, 20).map((st, i) => {
                const rank = i + 4;
                const isMe = currentStudent && currentStudent.id === st.id;

                return (
                  <motion.div
                    key={st.id}
                    whileHover={{ scale: 1.006 }}
                    className={`p-3 rounded-2xl border transition-all flex items-center justify-between ${
                      isMe
                        ? 'bg-amber-100/80 border-amber-400 ring-2 ring-amber-300'
                        : 'bg-amber-50/30 hover:bg-amber-50/70 border-amber-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-lg bg-amber-200/70 text-amber-950 font-black text-xs flex items-center justify-center shrink-0">
                        {rank}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-800">{st.name}</span>
                          {isMe && (
                            <span className="bg-amber-500 text-amber-950 text-[10px] font-black px-1.5 py-0.2 rounded-md">
                              我
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 font-bold">
                          {st.class} 班 ({st.number} 號)
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-black text-amber-950 bg-white border border-amber-200 px-2.5 py-1 rounded-xl shadow-2xs">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span>{getStudentScore(st)} 分</span>
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
