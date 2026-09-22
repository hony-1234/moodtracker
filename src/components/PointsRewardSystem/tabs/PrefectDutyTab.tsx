import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, 
  Clock, 
  MapPin, 
  Calendar, 
  CheckCircle2, 
  Star, 
  Sparkles,
  Radio,
  User,
  CreditCard
} from 'lucide-react';
import { pointsDbService, PointStudent, PrefectCheckIn } from '../data/pointsDbService';
import { UnifiedAccount } from '../../../utils/unifiedAccount';
import { RfidSimulatorDrawer, playChimeSound } from '../common/RfidSimulatorDrawer';

interface PrefectDutyTabProps {
  currentAccount?: UnifiedAccount | null;
  onNavigateTab: (tab: string) => void;
}

const PREFECT_LOCATIONS = [
  '學校大門',
  '前座禮堂',
  '前座一樓',
  '前座二樓',
  '後座禮堂',
  '有蓋操場',
  '圖書館門口',
  '樓梯秩序崗'
];

const PREFECT_SHIFTS = [
  { id: 'morning_gate', label: '早會校門當值 (07:45 - 08:00)' },
  { id: 'recess_1', label: '小息一樓層值勤 (09:30 - 09:45)' },
  { id: 'lunch_duty', label: '午膳校園巡邏 (12:40 - 13:10)' },
  { id: 'dismissal', label: '放學秩序指引 (15:15 - 15:30)' }
];

export const PrefectDutyTab: React.FC<PrefectDutyTabProps> = ({
  currentAccount,
  onNavigateTab
}) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [selectedLocation, setSelectedLocation] = useState(PREFECT_LOCATIONS[0]);
  const [selectedShift, setSelectedShift] = useState(PREFECT_SHIFTS[0].id);
  const [checkIns, setCheckIns] = useState<PrefectCheckIn[]>([]);
  const [activeStudent, setActiveStudent] = useState<PointStudent | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [recentSwipedStudent, setRecentSwipedStudent] = useState<PointStudent | null>(null);

  // Keystroke Buffer for RFID Reader
  const keyBufferRef = useRef<string>('');
  const lastKeyTimeRef = useRef<number>(0);

  // Live Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Load student & checkins
  const refreshData = () => {
    let st: PointStudent | undefined;
    if (currentAccount && currentAccount.role === 'student') {
      st = pointsDbService.findStudent({
        email: currentAccount.email,
        studentId: currentAccount.studentId,
        class: currentAccount.class,
        number: currentAccount.number
      });
    }
    if (!st) {
      const all = pointsDbService.getAllStudents();
      st = all.find(s => s.id === 's_test_hony') || all[0];
    }
    setActiveStudent(st || null);
    setCheckIns(pointsDbService.getPrefectCheckIns());
  };

  useEffect(() => {
    refreshData();
    const handleUpdate = () => refreshData();
    window.addEventListener('gccps:points-updated', handleUpdate);
    return () => window.removeEventListener('gccps:points-updated', handleUpdate);
  }, [currentAccount]);

  // Execute Check-in Action for a student
  const doCheckInForStudent = (student: PointStudent) => {
    const shiftObj = PREFECT_SHIFTS.find(s => s.id === selectedShift);
    const shiftLabel = shiftObj ? shiftObj.label : '校園常規當值';

    const result = pointsDbService.recordPrefectCheckIn(student, selectedLocation, shiftLabel);
    if (result.success) {
      playChimeSound('success');
      setRecentSwipedStudent({ ...student, points: result.newPoints });
      setSuccessMsg(`✅ 嗶卡成功！已為 ${student.name} 同學 (${student.class}班) 登記「${selectedLocation}」值勤到崗，並頒發服務獎勵 +5 點！`);
      refreshData();
      setTimeout(() => setSuccessMsg(null), 5000);
    }
  };

  // Handle Hardware or Simulator Card Swipe
  const handleCardSwiped = (cardId: string, studentHint?: PointStudent) => {
    const student = studentHint || pointsDbService.findStudentByCardId(cardId);
    if (!student) {
      setSuccessMsg(`❌ 查無此學生 RFID 卡號 [${cardId}]，請重新感應。`);
      setTimeout(() => setSuccessMsg(null), 4000);
      return;
    }
    doCheckInForStudent(student);
  };

  // Hardware RFID Wedge (window:keydown)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      const now = Date.now();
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
  }, [selectedLocation, selectedShift]);

  const timeString = currentTime.toLocaleTimeString('zh-HK', { hour12: false });
  const dateString = currentTime.toLocaleDateString('zh-HK', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-amber-50 via-teal-50/60 to-emerald-100/70 border-2 border-emerald-300 rounded-3xl p-5 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white flex items-center justify-center text-2xl shadow-md shrink-0">
            🛡️
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-slate-800">風紀隊員當值報到考勤站</h2>
              <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Radio className="w-3 h-3 text-emerald-600 animate-pulse" />
                <span>RFID 感應在線</span>
              </span>
            </div>
            <p className="text-xs text-slate-600 font-bold mt-0.5">
              感謝風紀隊員為全校師生維護秩序與安全！拍卡感應即刻登記當值崗位，自動獲贈校園服務閃耀積點。
            </p>
          </div>
        </div>

        {/* Live Clock Card */}
        <div className="bg-white px-5 py-2.5 rounded-2xl border-2 border-emerald-300 shadow-xs text-right shrink-0">
          <div className="text-[10px] font-bold text-slate-500 flex items-center justify-end gap-1">
            <Clock className="w-3 h-3 text-emerald-600 animate-spin" />
            <span>校園實時校鐘</span>
          </div>
          <div className="text-xl font-black font-mono text-emerald-900 tracking-wider">
            {timeString}
          </div>
          <div className="text-[10px] font-bold text-slate-400">
            {dateString}
          </div>
        </div>
      </motion.div>

      {/* Success Notification Alert */}
      <AnimatePresence>
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`p-4 rounded-2xl border-2 font-black text-sm flex items-center gap-2 shadow-sm ${
              successMsg.startsWith('❌')
                ? 'bg-rose-100 border-rose-300 text-rose-950'
                : 'bg-emerald-100 border-emerald-400 text-emerald-950'
            }`}
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>{successMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Check-in Console & RFID Radar (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 sm:p-6 border-2 border-emerald-300 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <h3 className="text-base font-black text-slate-800">風紀隊員 RFID 嗶卡登記</h3>
            </div>
            <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
              即時感應中
            </span>
          </div>

          {/* Radar Sensor Pulse Animation Box */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-teal-950 via-emerald-950 to-slate-900 p-5 text-center text-white border border-emerald-400/40 shadow-inner">
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-30">
              <div className="w-24 h-24 rounded-full border border-emerald-400 animate-ping" />
              <div className="w-36 h-36 rounded-full border border-teal-300 absolute" />
            </div>

            <div className="relative z-10 flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-emerald-500/30 border-2 border-emerald-300 flex items-center justify-center text-xl shadow-lg mb-2">
                📡
              </div>
              <div className="text-xs font-black tracking-wider text-emerald-200 flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>請將學生智能卡放至讀卡器嗶卡</span>
              </div>
              <p className="text-[10px] text-slate-300 mt-1 font-mono">
                當前指定崗位：【{selectedLocation}】
              </p>
            </div>
          </div>

          {/* Recently Swiped Student Card Preview */}
          {recentSwipedStudent && (
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-emerald-50/80 border border-emerald-300 p-3.5 rounded-2xl flex items-center justify-between shadow-2xs"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-emerald-300 flex items-center justify-center text-xl font-black shadow-xs shrink-0">
                  🛡️
                </div>
                <div>
                  <div className="text-xs font-black text-slate-800">
                    {recentSwipedStudent.name} 同學
                  </div>
                  <div className="text-[11px] text-slate-500 font-bold">
                    {recentSwipedStudent.class} 班 ({recentSwipedStudent.number} 號) · 報到完成
                  </div>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-900 bg-white border border-emerald-300 px-2.5 py-1 rounded-xl">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span>{recentSwipedStudent.points} 點</span>
                </span>
              </div>
            </motion.div>
          )}

          {/* Location Selector */}
          <div>
            <label className="block text-xs font-black text-slate-700 mb-1.5 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              <span>當值指定地點崗位：</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {PREFECT_LOCATIONS.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setSelectedLocation(loc)}
                  className={`p-2.5 rounded-xl text-xs font-black transition-all border cursor-pointer text-center ${
                    selectedLocation === loc
                      ? 'bg-emerald-500 text-white border-emerald-600 shadow-xs scale-[1.02]'
                      : 'bg-white hover:bg-emerald-50 text-slate-700 border-emerald-200'
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>

          {/* Shift Selector */}
          <div>
            <label className="block text-xs font-black text-slate-700 mb-1.5 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              <span>當值時段：</span>
            </label>
            <div className="space-y-1.5">
              {PREFECT_SHIFTS.map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => setSelectedShift(sh.id)}
                  className={`w-full text-left p-2.5 rounded-xl text-xs font-black transition-all border cursor-pointer ${
                    selectedShift === sh.id
                      ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-xs'
                      : 'bg-white hover:bg-amber-50 text-slate-700 border-amber-100'
                  }`}
                >
                  {sh.label}
                </button>
              ))}
            </div>
          </div>

          {/* Manual Fallback Check-in Button */}
          {activeStudent && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => doCheckInForStudent(activeStudent)}
                className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black text-xs rounded-2xl shadow-sm transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>手動為當前帳號 ({activeStudent.name}) 簽到 (+5 點)</span>
              </button>
            </div>
          )}
        </div>

        {/* Right: Duty History Log (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-5 sm:p-6 border-2 border-emerald-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-600" />
              <h3 className="text-base font-black text-slate-800">今日當值報到考勤日誌</h3>
            </div>
            <span className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 font-black px-2.5 py-1 rounded-xl">
              共 {checkIns.length} 筆當值紀錄
            </span>
          </div>

          {checkIns.length > 0 ? (
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {checkIns.map((item) => (
                <motion.div
                  key={item.id}
                  whileHover={{ scale: 1.006 }}
                  className="p-3.5 rounded-2xl bg-emerald-50/40 hover:bg-emerald-50 border border-emerald-200 transition-all flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center font-bold shrink-0">
                      🛡️
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-slate-800">
                          {item.studentName} ({item.class} 班)
                        </span>
                        <span className="text-[10px] bg-white border border-emerald-300 text-emerald-800 font-black px-1.5 py-0.2 rounded-md">
                          {item.location}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                        {item.dateStr} • {item.shift}
                      </div>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black text-xs px-2.5 py-1 rounded-full shadow-2xs">
                    +{item.pointsAwarded} 點
                  </span>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="py-16 text-center text-slate-400 space-y-2">
              <ShieldCheck className="w-10 h-10 mx-auto text-emerald-300" />
              <p className="text-xs font-bold">目前尚無簽到記錄，請在當值時段感應 RFID 卡報到！</p>
            </div>
          )}
        </div>
      </div>

      {/* Floating RFID Simulator Drawer */}
      <RfidSimulatorDrawer
        title="風紀當值 RFID 嗶卡模擬器"
        onSimulateSwipe={handleCardSwiped}
      />
    </div>
  );
};
