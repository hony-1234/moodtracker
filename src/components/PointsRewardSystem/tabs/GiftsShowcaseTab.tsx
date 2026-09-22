import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Gift, 
  Search, 
  Heart, 
  Star, 
  CheckCircle2, 
  Info, 
  Sparkles, 
  Compass, 
  ShoppingBag,
  SlidersHorizontal,
  X,
  Target
} from 'lucide-react';
import { pointsDbService, PointGift, PointStudent } from '../data/pointsDbService';
import { UnifiedAccount } from '../../../utils/unifiedAccount';

interface GiftsShowcaseTabProps {
  currentAccount?: UnifiedAccount | null;
  onNavigateTab: (tab: string) => void;
}

export const GiftsShowcaseTab: React.FC<GiftsShowcaseTabProps> = ({
  currentAccount,
  onNavigateTab
}) => {
  const [gifts, setGifts] = useState<PointGift[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGift, setSelectedGift] = useState<PointGift | null>(null);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [currentStudent, setCurrentStudent] = useState<PointStudent | null>(null);

  useEffect(() => {
    setGifts(pointsDbService.getGifts());
    setWishlist(pointsDbService.getWishlist());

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
  }, [currentAccount]);

  useEffect(() => {
    const handleGiftsUpdate = () => {
      setGifts(pointsDbService.getGifts());
    };
    window.addEventListener('gccps:gifts-updated', handleGiftsUpdate);
    return () => {
      window.removeEventListener('gccps:gifts-updated', handleGiftsUpdate);
    };
  }, []);

  const handleToggleWishlist = (giftId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    pointsDbService.toggleWishlist(giftId);
    setWishlist(pointsDbService.getWishlist());
  };

  const studentPoints = currentStudent?.points || 0;

  // Filtered gifts
  const filteredGifts = gifts.filter((gift) => {
    const matchesCategory = activeCategory === 'all' || gift.category === activeCategory;
    const matchesQuery = !searchQuery.trim() || 
      gift.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      gift.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  const categories = [
    { id: 'all', label: '✨ 全部禮品' },
    { id: 'stationery', label: '✏️ 實用文具' },
    { id: 'gadgets', label: '💡 智慧配件' },
    { id: 'books', label: '📚 益智 STEAM' },
    { id: 'experience', label: '👑 特殊體驗' },
    { id: 'sports', label: '🏀 運動活力' },
    { id: 'other', label: '🎁 其他精選' }
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner / Philosophy notice */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-amber-50 via-orange-50/60 to-amber-100/70 border-2 border-amber-300 rounded-3xl p-5 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-200 border-2 border-amber-300 flex items-center justify-center text-2xl shadow-xs shrink-0">
            🎁
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-slate-800">精彩校園禮品展館</h2>
              <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-black px-2.5 py-0.5 rounded-full">
                激勵目標櫥窗
              </span>
            </div>
            <p className="text-xs text-slate-600 font-bold mt-0.5">
              同學可在此瀏覽精選校園獎勵、設定心願目標；積點充足後可於每週禮品開放日向班主任登記領取！
            </p>
          </div>
        </div>

        {/* Current Student Points Pill */}
        <div className="bg-white px-4 py-2 rounded-2xl border-2 border-amber-300 shadow-xs flex items-center gap-3 shrink-0">
          <div className="text-right">
            <div className="text-[10px] font-bold text-slate-500">我的可用積點</div>
            <div className="text-base font-black text-amber-950 flex items-center gap-1">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span>{studentPoints} 點</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('student-profile')}
            className="text-xs font-black text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer"
          >
            查紀錄 ➜
          </button>
        </div>
      </motion.div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Category Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveCategory(c.id)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-black transition-all shrink-0 cursor-pointer border ${
                activeCategory === c.id
                  ? 'bg-amber-500 text-amber-950 border-amber-400 shadow-sm'
                  : 'bg-white hover:bg-amber-50 text-slate-700 border-amber-200'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Search input */}
        <div className="relative min-w-[220px]">
          <Search className="w-4 h-4 text-amber-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜尋禮品名稱或介紹..."
            className="w-full bg-white border-2 border-amber-200 focus:border-amber-400 pl-9.5 pr-4 py-2 rounded-2xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none transition-all shadow-2xs"
          />
        </div>
      </div>

      {/* Gifts Showcase Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
        {filteredGifts.map((gift) => {
          const isAffordable = studentPoints >= gift.cost;
          const pointsNeeded = Math.max(0, gift.cost - studentPoints);
          const percent = Math.min(100, Math.round((studentPoints / gift.cost) * 100));
          const isWishlisted = wishlist.includes(gift.id);

          return (
            <motion.div
              key={gift.id}
              whileHover={{ y: -4, scale: 1.01 }}
              onClick={() => setSelectedGift(gift)}
              className="bg-white rounded-3xl border-2 border-amber-200/90 shadow-sm hover:shadow-md hover:border-amber-400 transition-all overflow-hidden flex flex-col justify-between cursor-pointer group relative"
            >
              {/* Top Image with Badges */}
              <div className="relative h-44 bg-amber-50 overflow-hidden">
                <img
                  src={gift.image}
                  alt={gift.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                
                {/* Cost Pill */}
                <div className="absolute top-3 left-3 bg-amber-950/80 backdrop-blur-md text-amber-300 border border-amber-300/40 text-xs font-black px-2.5 py-1 rounded-xl shadow-md flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-300" />
                  <span>{gift.cost} 點</span>
                </div>

                {/* Wishlist Button */}
                <button
                  type="button"
                  onClick={(e) => handleToggleWishlist(gift.id, e)}
                  title={isWishlisted ? '已加入心願單' : '加入心願目標'}
                  className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all shadow-md cursor-pointer ${
                    isWishlisted 
                      ? 'bg-rose-500 text-white' 
                      : 'bg-white/80 hover:bg-white text-slate-400 hover:text-rose-500'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-white' : ''}`} />
                </button>

                {/* Stock Tag */}
                <div className="absolute bottom-2.5 right-3 bg-white/90 backdrop-blur-xs text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-lg border border-slate-200">
                  庫存: {gift.stock} 件
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h3 className="text-sm font-black text-slate-800 line-clamp-1 group-hover:text-amber-800 transition-colors">
                    {gift.name}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium line-clamp-2 mt-1 leading-relaxed">
                    {gift.description}
                  </p>
                </div>

                {/* Goal Achievement Status */}
                <div className="space-y-1.5 pt-2 border-t border-amber-100">
                  {isAffordable ? (
                    <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>積點充足！可向老師登記</span>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mb-1">
                        <span className="flex items-center gap-1 text-amber-700">
                          <Target className="w-3 h-3" />
                          <span>還差 {pointsNeeded} 點</span>
                        </span>
                        <span>{percent}%</span>
                      </div>
                      <div className="w-full h-2 bg-amber-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Gift Detail Modal */}
      <AnimatePresence>
        {selectedGift && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl max-w-lg w-full border-4 border-amber-300 shadow-2xl overflow-hidden text-slate-800 relative"
            >
              <div className="relative h-56 bg-amber-50">
                <img
                  src={selectedGift.image}
                  alt={selectedGift.name}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => setSelectedGift(null)}
                  className="absolute top-3 right-3 bg-black/60 hover:bg-black/80 text-white p-2 rounded-full transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
                <div className="absolute bottom-3 left-4 bg-amber-950/90 text-amber-300 font-black text-sm px-3.5 py-1.5 rounded-xl border border-amber-400 flex items-center gap-1.5 shadow-md">
                  <Star className="w-4 h-4 fill-amber-300" />
                  <span>{selectedGift.cost} 點積點</span>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <h3 className="text-xl font-black text-slate-900">
                    {selectedGift.name}
                  </h3>
                  <p className="text-xs text-slate-600 font-medium mt-2 leading-relaxed">
                    {selectedGift.description}
                  </p>
                </div>

                {/* Target Progress in Modal */}
                <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-black">
                    <span className="text-slate-700">當前達成進度</span>
                    <span className="text-amber-800">
                      {studentPoints >= selectedGift.cost
                        ? '🎉 已達標！'
                        : `差 ${selectedGift.cost - studentPoints} 點`}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-amber-200/70 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full"
                      style={{
                        width: `${Math.min(100, Math.round((studentPoints / selectedGift.cost) * 100))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Friendly Educational Guidance Notice */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-[11px] text-slate-600 font-bold space-y-1">
                  <div className="flex items-center gap-1.5 text-amber-800 font-black">
                    <Info className="w-3.5 h-3.5" />
                    <span>天主教善導小學 · 禮品兌換規則</span>
                  </div>
                  <p>
                    本頁面為校園精彩禮品展覽館，供同學樹立良好品德與學習奮鬥目標。累積足夠積點後，請於每週禮品開放日由班主任或負責老師登記核發。
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleToggleWishlist(selectedGift.id)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                      wishlist.includes(selectedGift.id)
                        ? 'bg-rose-100 text-rose-800 border border-rose-300'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${wishlist.includes(selectedGift.id) ? 'fill-rose-500 text-rose-500' : ''}`} />
                    <span>{wishlist.includes(selectedGift.id) ? '已在心願單中' : '加入心願目標'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedGift(null)}
                    className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-amber-950 font-black text-xs rounded-xl shadow-sm transition-all cursor-pointer"
                  >
                    關閉視窗
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
