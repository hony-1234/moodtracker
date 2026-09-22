import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Laptop, 
  ShieldCheck, 
  GraduationCap, 
  X, 
  ArrowRight, 
  CheckCircle2, 
  Lock, 
  Clock, 
  Award, 
  Sparkles,
  QrCode,
  FileSpreadsheet
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';

interface StudentCardSystemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenTeacherCreditSystem: () => void;
  onOpenPrefectCheckin: () => void;
  onOpenGuidanceDiscipline?: () => void;
  onOpenKioskSystem?: () => void;
  currentUser?: FirebaseUser | null;
}

export const StudentCardSystemModal: React.FC<StudentCardSystemModalProps> = ({
  isOpen,
  onClose,
  onOpenTeacherCreditSystem,
  onOpenPrefectCheckin,
  onOpenGuidanceDiscipline,
  onOpenKioskSystem,
  currentUser
}) => {
  const [teacherPin, setTeacherPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);

  // Check if current logged-in user is already a teacher
  const isTeacherUser = Boolean(
    currentUser?.email && 
    !currentUser.email.toLowerCase().startsWith('s') && 
    currentUser.email.toLowerCase().includes('gccps.edu.hk')
  );

  const handleVerifyPin = () => {
    const trimmed = teacherPin.trim();
    if (!trimmed) {
      setPinError('請輸入教師管理密碼');
      return;
    }
    if (trimmed === '510971' || trimmed === 'gccpsadmin' || trimmed === 'admin') {
      setIsUnlocked(true);
      setPinError(null);
    } else {
      setPinError('管理密碼不正確，請重新輸入');
    }
  };

  const handleTeacherAccess = (target: 'rfid' | 'guidance' | 'kiosk' = 'rfid') => {
    // If already verified as teacher or correct PIN entered
    if (isTeacherUser || isUnlocked || teacherPin.trim() === '510971') {
      setPinError(null);
      onClose();
      if (target === 'guidance' && onOpenGuidanceDiscipline) {
        onOpenGuidanceDiscipline();
      } else if (target === 'kiosk' && onOpenKioskSystem) {
        onOpenKioskSystem();
      } else {
        onOpenTeacherCreditSystem();
      }
    } else {
      setPinError('請先輸入管理密碼完成認證');
    }
  };

  const handlePrefectAccess = () => {
    onClose();
    onOpenPrefectCheckin();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
          {/* Modal Container (Warm Cartoon Campus Style) */}
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 15 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="bg-white border-4 border-amber-300 rounded-3xl p-5 sm:p-7 md:p-8 max-w-4xl w-full shadow-2xl relative text-slate-800 my-auto overflow-hidden"
          >
            {/* Top Atmospheric Glow */}
            <div className="absolute -top-24 -left-24 w-72 h-72 bg-amber-200/40 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-orange-200/30 rounded-full blur-3xl pointer-events-none" />

            {/* Header */}
            <div className="flex items-start justify-between border-b-2 border-amber-100 pb-4 mb-5 relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-500 border-2 border-white flex items-center justify-center text-amber-950 shadow-md shrink-0">
                  <Laptop className="w-6 h-6 stroke-[2.5]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg sm:text-2xl font-black text-slate-900">
                      學生卡系統 · Student Card System
                    </h2>
                    <span className="hidden sm:inline-block bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-black px-2.5 py-0.5 rounded-full">
                      校園智能終端
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 font-bold mt-0.5">
                    天主教善導小學 · 教師獎勵積分管理與風紀當值報到考勤樞紐
                  </p>
                </div>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 p-2 rounded-full transition-all cursor-pointer"
                title="關閉視窗"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 2 Main Functional Gateways */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 relative z-10">
              {/* GATEWAY 1: 教師積分管理功能 */}
              <div className="bg-gradient-to-b from-amber-50/70 to-white border-2 border-amber-200 hover:border-amber-400 rounded-3xl p-5 flex flex-col justify-between transition-all group shadow-sm">
                <div>
                  {/* Top Badge */}
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-900 border border-amber-300">
                      <GraduationCap className="w-3.5 h-3.5 text-amber-700" />
                      教師專用功能
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 font-bold">School Credit System</span>
                  </div>

                  <h3 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-amber-800 transition-colors flex items-center gap-2">
                    <span>👨‍🏫 教師積分管理功能</span>
                  </h3>
                  <p className="text-xs text-slate-600 font-medium mt-1 leading-relaxed">
                    教師專屬終端：支援以班級座號快速給分、全班整批獎勵、登記仁愛與忍耐品德嘉獎，即時更新全校榮譽榜。
                  </p>

                  {/* Feature Highlights */}
                  <div className="mt-3.5 space-y-2 text-[11px] sm:text-xs text-slate-600 font-bold">
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-500 shrink-0" />
                      <span>全校 23 班學生即時加分 · 快速批次表揚</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>仁愛忍耐品德嘉獎 · 訓輔德育即時追蹤</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-purple-500 shrink-0" />
                      <span>激勵學習目標 · 精彩校園禮品庫存展示</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-blue-500 shrink-0" />
                      <span>各領域榮譽龍虎榜及全校點數動態</span>
                    </div>
                  </div>
                </div>

                {/* Authentication / Entry Action */}
                <div className="mt-5 pt-4 border-t border-amber-100">
                  {isTeacherUser || isUnlocked ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-emerald-700 font-bold mb-1">
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>已完成教師身分驗證</span>
                        </div>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
                          可存取專用管理頁面
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {/* Option 1: RFID */}
                        <button
                          type="button"
                          onClick={() => handleTeacherAccess('rfid')}
                          className="py-2.5 px-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-amber-950 font-black text-xs shadow-md transition-all flex flex-col items-center justify-center gap-1 cursor-pointer"
                        >
                          <span className="text-base">⚡</span>
                          <span>RFID 嗶卡加分</span>
                        </button>
                        {/* Option 2: Guidance */}
                        <button
                          type="button"
                          onClick={() => handleTeacherAccess('guidance')}
                          className="py-2.5 px-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-black text-xs shadow-md transition-all flex flex-col items-center justify-center gap-1 cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4 text-amber-300" />
                          <span>訓輔全級加分</span>
                        </button>
                        {/* Option 3: Kiosk */}
                        <button
                          type="button"
                          onClick={() => handleTeacherAccess('kiosk')}
                          className="py-2.5 px-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs shadow-md transition-all flex flex-col items-center justify-center gap-1 cursor-pointer"
                        >
                          <span className="text-base">🎁</span>
                          <span>Kiosk 系統</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <label className="text-slate-700 font-black flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-amber-600" />
                          <span>請輸入教師管理密碼解鎖頁面：</span>
                        </label>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="password"
                          value={teacherPin}
                          onChange={(e) => {
                            setTeacherPin(e.target.value);
                            setPinError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleVerifyPin();
                          }}
                          placeholder="請輸入教師管理密碼"
                          className="flex-1 bg-amber-50/50 border-2 border-amber-200 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none transition-all font-bold"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyPin}
                          className="py-2 px-3.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-black text-xs rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap"
                        >
                          驗證解鎖
                        </button>
                      </div>
                      {pinError && (
                        <p className="text-[11px] text-rose-600 font-bold">
                          {pinError}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* GATEWAY 2: 風紀當值報到系統 */}
              <div className="bg-gradient-to-b from-emerald-50/50 to-white border-2 border-emerald-200 hover:border-emerald-400 rounded-3xl p-5 flex flex-col justify-between transition-all group shadow-sm">
                <div>
                  {/* Top Badge */}
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-900 border border-emerald-300">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                      風紀隊員專用
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 font-bold">Prefect Duty Kiosk</span>
                  </div>

                  <h3 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-emerald-800 transition-colors flex items-center gap-2">
                    <span>🛡️ 風紀當值報到系統</span>
                  </h3>
                  <p className="text-xs text-slate-600 font-medium mt-1 leading-relaxed">
                    風紀隊員到崗專用：選擇當值崗位（禮堂、操場、各樓層崗位），一鍵簽到完成到崗考勤，即時獲取服務榮譽積點。
                  </p>

                  {/* Feature Highlights */}
                  <div className="mt-3.5 space-y-2 text-[11px] sm:text-xs text-slate-600 font-bold">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>校園實時校鐘 · 準時到崗考勤記錄</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <QrCode className="w-4 h-4 text-teal-600 shrink-0" />
                      <span>各樓層崗位快速選擇（前座/後座禮堂樓層）</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-500 shrink-0" />
                      <span>簽到自動獲贈 +5 點校園服務閃耀積點</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>今日全校風紀出勤簽到名冊透明查詢</span>
                    </div>
                  </div>
                </div>

                {/* Entry Action */}
                <div className="mt-5 pt-4 border-t border-emerald-100">
                  <button
                    type="button"
                    onClick={handlePrefectAccess}
                    className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>進入風紀當值報到系統</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-[10px] text-slate-400 text-center mt-1.5 font-bold">
                    無須密碼 · 到崗風紀隊員可直接進入打卡簽到
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Footer Note */}
            <div className="mt-5 pt-3 border-t-2 border-amber-100 text-center text-[11px] text-slate-500 font-bold">
              <span>天主教善導小學 · 智能學生卡系統 · 如需協助請洽資訊科技組或訓輔組 🕊️</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
