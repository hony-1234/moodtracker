import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CreditCard, ChevronUp, ChevronDown, Search, CheckCircle2 } from 'lucide-react';
import { pointsDbService, PointStudent } from '../data/pointsDbService';

/**
 * Clean Web Audio API sound synthesis for RFID tap & chime feedback
 * Requires 0 external audio assets and never fails if offline.
 */
export function playChimeSound(type: 'success' | 'tap' | 'ding' = 'success') {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    if (type === 'success') {
      const now = ctx.currentTime;
      // High-spirited ascending harmonic chime
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(659.25, now); // E5
      osc1.frequency.exponentialRampToValueAtTime(880, now + 0.12); // A5

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(880, now + 0.08); // A5
      osc2.frequency.exponentialRampToValueAtTime(1318.51, now + 0.28); // E6

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now + 0.08);
      osc1.stop(now + 0.45);
      osc2.stop(now + 0.45);
    } else {
      // Crisp sensor click/beep
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1174.66, now); // D6
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    }
  } catch {
    // Graceful fallback
  }
}

interface RfidSimulatorDrawerProps {
  onSimulateSwipe: (cardId: string, student?: PointStudent) => void;
  title?: string;
  defaultOpen?: boolean;
}

export const RfidSimulatorDrawer: React.FC<RfidSimulatorDrawerProps> = ({
  onSimulateSwipe,
  title = 'RFID 智能卡感應模擬器',
  defaultOpen = false,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [searchQuery, setSearchQuery] = useState('');
  const [customCardId, setCustomCardId] = useState('');
  const [allStudents, setAllStudents] = useState<PointStudent[]>([]);
  const [lastSwipedId, setLastSwipedId] = useState<string | null>(null);

  useEffect(() => {
    setAllStudents(pointsDbService.getAllStudents());
  }, []);

  const handleCardClick = (student: PointStudent) => {
    const cardId = student.cardId || student.barcode || student.id;
    setLastSwipedId(student.id);
    playChimeSound('success');
    onSimulateSwipe(cardId, student);
    setTimeout(() => setLastSwipedId(null), 1200);
  };

  const handleManualSwipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customCardId.trim()) return;
    playChimeSound('success');
    onSimulateSwipe(customCardId.trim());
    setCustomCardId('');
  };

  // Filter students
  const filteredStudents = allStudents
    .filter((s) => {
      if (!searchQuery.trim()) {
        // Default to testing student (Hony) and first 1A/4C students for quick access
        return (
          s.email === 'hony@mail.gccps.edu.hk' ||
          s.class === 'TEST' ||
          s.class === '4C' ||
          s.class === '1A'
        );
      }
      const q = searchQuery.toLowerCase().trim();
      return (
        s.name.toLowerCase().includes(q) ||
        (s.nameEn && s.nameEn.toLowerCase().includes(q)) ||
        s.class.toLowerCase().includes(q) ||
        (s.studentNum && s.studentNum.toLowerCase().includes(q)) ||
        (s.barcode && s.barcode.toLowerCase().includes(q)) ||
        (s.cardId && s.cardId.toLowerCase().includes(q)) ||
        s.id.toLowerCase().includes(q)
      );
    })
    .slice(0, 16);

  return (
    <div className="fixed bottom-4 right-4 z-40 max-w-sm w-[92vw] sm:w-96 shadow-2xl rounded-2xl overflow-hidden border-2 border-purple-400 bg-white/95 backdrop-blur-md">
      {/* Header Banner - Toggleable */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 text-white font-black text-sm tracking-wide shadow-xs hover:brightness-105 active:scale-[0.99] transition-all"
      >
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-amber-300 animate-pulse" />
          <span>{title}</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-purple-200">
          <span>{isOpen ? '收起' : '展開測試'}</span>
          {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </div>
      </button>

      {/* Expandable Body */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="p-3.5 space-y-3 max-h-[380px] overflow-y-auto"
          >
            <div className="bg-purple-50 rounded-xl p-2.5 border border-purple-200 text-[11px] text-purple-900 leading-relaxed font-bold">
              💡 <b>開發與感應演示：</b>
              <br />
              本地若無物理 RFID 讀卡器，可直接點擊下方同學姓名進行「嗶卡感應」，或輸入自定義卡號模擬刷卡！
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-purple-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="🔍 輸入姓名、班級或學號快速篩選..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-purple-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-400 font-bold"
              />
            </div>

            {/* Quick Students List */}
            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {filteredStudents.length > 0 ? (
                filteredStudents.map((st) => {
                  const isHony = st.email === 'hony@mail.gccps.edu.hk' || st.class === 'TEST';
                  const isSwiped = lastSwipedId === st.id;

                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleCardClick(st)}
                      className={`w-full flex items-center justify-between p-2 rounded-xl text-left border transition-all ${
                        isSwiped
                          ? 'bg-emerald-100 border-emerald-500 scale-[0.98]'
                          : isHony
                          ? 'bg-gradient-to-r from-purple-100 to-amber-100 border-purple-300 hover:border-purple-500'
                          : 'bg-white hover:bg-purple-50/70 border-slate-200 hover:border-purple-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                            isHony
                              ? 'bg-purple-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {st.class}
                        </div>
                        <div className="truncate">
                          <div className="text-xs font-black text-slate-800 truncate flex items-center gap-1">
                            <span>{st.name}</span>
                            {isHony && (
                              <span className="text-[10px] bg-amber-400 text-amber-950 font-black px-1 rounded-sm">
                                測試號
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            條碼: {st.barcode || st.id}{st.cardId ? ` · 卡號: ${st.cardId}` : ''} ({st.number ? `${st.number}號` : '--'})
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 flex items-center gap-1">
                        {isSwiped ? (
                          <span className="text-[10px] font-black text-emerald-700 bg-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-0.5">
                            <CheckCircle2 className="w-3 h-3" /> 已感應
                          </span>
                        ) : (
                          <span className="text-[11px] font-black text-purple-700 bg-purple-100/80 px-2 py-0.5 rounded-full hover:bg-purple-200">
                            嗶卡 📡
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="text-center py-4 text-xs font-bold text-slate-400">
                  查無符合學生
                </div>
              )}
            </div>

            {/* Manual Card ID input */}
            <form onSubmit={handleManualSwipe} className="pt-2 border-t border-slate-200">
              <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1">
                手動刷入自定義卡片號碼
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="輸入卡號 (如 20251004 或 999999)..."
                  value={customCardId}
                  onChange={(e) => setCustomCardId(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-400 font-mono font-bold"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-black text-xs rounded-xl shadow-xs active:scale-95 transition-all shrink-0"
                >
                  刷入 🪪
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
