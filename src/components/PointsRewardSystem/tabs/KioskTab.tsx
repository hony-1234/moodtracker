import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CreditCard,
  ShoppingBag,
  Gift,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Search,
  Filter,
  ArrowRight,
  RefreshCw,
  LogOut,
  X,
  Coins,
  Store,
  Receipt,
  UserCheck,
  TrendingUp,
  Radio,
  SlidersHorizontal,
  ChevronRight,
  PackageCheck,
  Clock,
  Upload,
  Plus,
  Trash2,
  Edit,
  Boxes,
  Eye,
  Check,
  PackagePlus,
  Image as ImageIcon
} from 'lucide-react';
import { pointsDbService, PointStudent, PointGift, PointTransaction } from '../data/pointsDbService';
import { UnifiedAccount } from '../../../utils/unifiedAccount';

interface KioskTabProps {
  currentAccount?: UnifiedAccount | null;
  onNavigateTab?: (tab: string) => void;
}

const SAMPLE_IMAGES = [
  { label: '✏️ 精裝文具', url: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=400' },
  { label: '✒️ 鋼珠筆組', url: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&q=80&w=400' },
  { label: '🏅 榮譽胸章', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=400' },
  { label: '🖱️ 無線滑鼠', url: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&q=80&w=400' },
  { label: '👑 特權手環', url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&q=80&w=400' },
  { label: '☕ 校長茶聚', url: 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&q=80&w=400' }
];

export const KioskTab: React.FC<KioskTabProps> = ({ currentAccount, onNavigateTab }) => {
  // Mode: gift upload & description management vs helper checkout
  const [kioskMode, setKioskMode] = useState<'gift-management' | 'cashier'>('gift-management');

  // Active student at the kiosk
  const [activeStudent, setActiveStudent] = useState<PointStudent | null>(null);

  // Scanner input state
  const [scanInput, setScanInput] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const scanInputRef = useRef<HTMLInputElement>(null);

  // Manual student picker state
  const [selectedClass, setSelectedClass] = useState<string>('1A');
  const [selectedSeatNo, setSelectedSeatNo] = useState<string>('');
  const [studentSearchQuery, setStudentSearchQuery] = useState('');

  // Gifts state
  const [gifts, setGifts] = useState<PointGift[]>([]);
  const [giftCategory, setGiftCategory] = useState<string>('all');
  const [giftSearchQuery, setGiftSearchQuery] = useState<string>('');

  // Gift Upload / Edit Form State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formGiftId, setFormGiftId] = useState<string>('');
  const [formName, setFormName] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formCost, setFormCost] = useState<number>(100);
  const [formStock, setFormStock] = useState<number>(20);
  const [formCategory, setFormCategory] = useState<string>('stationery');
  const [formImage, setFormImage] = useState<string>('');
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Cashier deduction state
  const [deductAmount, setDeductAmount] = useState<number>(10);
  const [deductReason, setDeductReason] = useState<string>('校園文具小品兌換');
  const [selectedRedeemGift, setSelectedRedeemGift] = useState<PointGift | null>(null);

  // Modals & alerts
  const [successInfo, setSuccessInfo] = useState<{
    giftName?: string;
    giftImage?: string;
    pointsDeducted: number;
    remainingPoints: number;
    message: string;
    studentName: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  // Confetti canvas ref
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Session transactions
  const [sessionTxs, setSessionTxs] = useState<PointTransaction[]>([]);

  // Load initial gifts and sync students
  useEffect(() => {
    const loadGifts = () => {
      setGifts(pointsDbService.getGifts());
    };
    loadGifts();

    const handleGiftsUpdated = () => loadGifts();
    window.addEventListener('gccps:gifts-updated', handleGiftsUpdated);
    window.addEventListener('gccps:points-updated', handleGiftsUpdated);

    return () => {
      window.removeEventListener('gccps:gifts-updated', handleGiftsUpdated);
      window.removeEventListener('gccps:points-updated', handleGiftsUpdated);
    };
  }, []);

  // Set default student if logged in as student
  useEffect(() => {
    if (currentAccount && currentAccount.role === 'student' && !activeStudent) {
      const st = pointsDbService.findStudent({
        email: currentAccount.email,
        studentId: currentAccount.studentId,
        class: currentAccount.class,
        number: currentAccount.number
      });
      if (st) {
        setActiveStudent(st);
      }
    }
  }, [currentAccount]);

  // Keep activeStudent synced with DB updates
  useEffect(() => {
    const syncCurrent = () => {
      if (activeStudent) {
        const fresh = pointsDbService.getAllStudents().find(s => s.id === activeStudent.id);
        if (fresh) setActiveStudent({ ...fresh });
      }
    };
    window.addEventListener('gccps:points-updated', syncCurrent);
    return () => window.removeEventListener('gccps:points-updated', syncCurrent);
  }, [activeStudent?.id]);

  // Auto clear success notice after 4 seconds
  useEffect(() => {
    if (successNotice) {
      const timer = setTimeout(() => setSuccessNotice(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [successNotice]);

  // Filtered students for manual picker
  const allClasses = useMemo(() => {
    const classes = new Set<string>();
    pointsDbService.getAllStudents().forEach(s => {
      if (s.class && s.class !== 'TEST') classes.add(s.class);
    });
    return Array.from(classes).sort();
  }, []);

  const classStudents = useMemo(() => {
    if (!selectedClass) return [];
    return pointsDbService.getStudentsByClass(selectedClass);
  }, [selectedClass]);

  // Handle card scan submit
  const handleScanSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = scanInput.trim();
    if (!query) return;

    setIsScanning(true);
    setErrorMessage(null);

    // Find student by RFID cardId, barcode, id, email, or studentNum
    const allStudents = pointsDbService.getAllStudents();
    const found = pointsDbService.findStudentByCardId(query) || allStudents.find(
      s =>
        (s.cardId && s.cardId.toLowerCase() === query.toLowerCase()) ||
        (s.barcode && s.barcode.toLowerCase() === query.toLowerCase()) ||
        s.id.toLowerCase() === query.toLowerCase() ||
        (s.studentNum && s.studentNum.toLowerCase() === query.toLowerCase()) ||
        (s.email && s.email.toLowerCase() === query.toLowerCase())
    );

    if (found) {
      setActiveStudent(found);
      setScanInput('');
      triggerConfetti(0.3);
    } else {
      setErrorMessage(`未找到卡號或學號「${query}」對應的學生，請確認或使用下方班級選擇。`);
    }
    setIsScanning(false);
  };

  // Handle manual selection
  const handleSelectStudent = (st: PointStudent) => {
    setActiveStudent(st);
    setErrorMessage(null);
    triggerConfetti(0.2);
  };

  // Trigger lightweight canvas confetti
  const triggerConfetti = (intensity = 1) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const count = Math.floor(60 * intensity);
    const colors = ['#f59e0b', '#ec4899', '#8b5cf6', '#10b981', '#3b82f6', '#ef4444'];
    const particles = Array.from({ length: count }).map(() => ({
      x: canvas.width / 2 + (Math.random() - 0.5) * 200,
      y: canvas.height * 0.4,
      vx: (Math.random() - 0.5) * 12,
      vy: (Math.random() - 0.9) * 14,
      size: Math.random() * 8 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 10,
      opacity: 1
    }));

    let animationFrameId: number;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.4;
        p.rotation += p.vRot;
        p.opacity -= 0.015;

        if (p.opacity > 0) {
          alive = true;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.globalAlpha = Math.max(0, p.opacity);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
          ctx.restore();
        }
      });

      if (alive) {
        animationFrameId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    render();
  };

  // Handle gift image file upload (converts to base64 Data URL)
  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setImageUploadError('圖片大小請小於 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = uploadEvent => {
      const base64 = uploadEvent.target?.result as string;
      setFormImage(base64);
      setImageUploadError(null);
    };
    reader.onerror = () => {
      setImageUploadError('讀取圖片失敗，請重試');
    };
    reader.readAsDataURL(file);
  };

  // Open form for adding new gift
  const handleOpenAddGift = () => {
    setFormGiftId('');
    setFormName('');
    setFormDescription('');
    setFormCost(100);
    setFormStock(20);
    setFormCategory('stationery');
    setFormImage('https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=400');
    setImageUploadError(null);
    setIsFormOpen(true);
  };

  // Open form for editing existing gift
  const handleOpenEditGift = (gift: PointGift) => {
    setFormGiftId(gift.id);
    setFormName(gift.name);
    setFormDescription(gift.description);
    setFormCost(gift.cost);
    setFormStock(gift.stock);
    setFormCategory(gift.category || 'stationery');
    setFormImage(gift.image);
    setImageUploadError(null);
    setIsFormOpen(true);
  };

  // Save / Update Gift
  const handleSaveGift = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!formName.trim()) {
      setErrorMessage('請填寫禮品名稱！');
      return;
    }
    if (formCost <= 0) {
      setErrorMessage('所需積點必須大於 0！');
      return;
    }
    if (formStock < 0) {
      setErrorMessage('庫存數量不能為負數！');
      return;
    }

    const newGift: PointGift = {
      id: formGiftId || `gift_${Date.now()}`,
      name: formName.trim(),
      description: formDescription.trim() || '校園精彩榮譽獎勵，鼓勵同學勤學向上！',
      cost: Number(formCost),
      stock: Math.max(0, Number(formStock)),
      category: formCategory as any,
      image: formImage.trim() || 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=400'
    };

    pointsDbService.upsertGift(newGift);
    setGifts(pointsDbService.getGifts());
    setIsFormOpen(false);
    setErrorMessage(null);
    setSuccessNotice(formGiftId ? `已成功更新「${newGift.name}」之圖文與規格！` : `已成功上架新禮品「${newGift.name}」！`);
    triggerConfetti(0.4);
  };

  // Delete Gift
  const handleDeleteGift = (gift: PointGift) => {
    if (window.confirm(`確定要下架並刪除「${gift.name}」嗎？\n此操作將同步從全校學生的禮品展館中移除。`)) {
      pointsDbService.deleteGift(gift.id);
      setGifts(pointsDbService.getGifts());
      setSuccessNotice(`已刪除下架「${gift.name}」`);
    }
  };

  // Adjust Gift Stock
  const handleAdjustStock = (giftId: string, delta: number) => {
    pointsDbService.updateGiftStock(giftId, delta);
    setGifts(pointsDbService.getGifts());
  };

  // Reset to default gifts
  const handleResetDefaults = () => {
    if (window.confirm('確定要恢復為系統預設之示範禮品清單嗎？\n這將重設所有自訂商品。')) {
      pointsDbService.resetGifts();
      setGifts(pointsDbService.getGifts());
      setSuccessNotice('已成功重設為預設示範禮品清單！');
    }
  };

  // Handle cashier checkout deduction
  const handleCashierDeduct = () => {
    if (!activeStudent) {
      setErrorMessage('請先感應或選擇要扣點結帳的學生！');
      return;
    }

    const finalAmount = selectedRedeemGift ? selectedRedeemGift.cost : deductAmount;
    const finalReason = selectedRedeemGift
      ? `校園禮品站換領：${selectedRedeemGift.name}`
      : deductReason;

    if (finalAmount <= 0) {
      setErrorMessage('扣點金額必須大於 0！');
      return;
    }
    if (activeStudent.points < finalAmount) {
      setErrorMessage(`學生目前僅有 ${activeStudent.points} 點，不足扣除 ${finalAmount} 點！`);
      return;
    }

    try {
      const result = pointsDbService.deductPoints(activeStudent.id, finalAmount, finalReason);
      if (selectedRedeemGift) {
        pointsDbService.updateGiftStock(selectedRedeemGift.id, -1);
        setGifts(pointsDbService.getGifts());
      }
      setActiveStudent(result.student);
      setSessionTxs(prev => [result.tx, ...prev]);

      triggerConfetti(1);

      setSuccessInfo({
        giftName: selectedRedeemGift?.name,
        giftImage: selectedRedeemGift?.image,
        pointsDeducted: finalAmount,
        remainingPoints: result.student.points,
        message: `已成功為 ${result.student.name} 完成收銀扣點！`,
        studentName: result.student.name
      });

      // Clear selected gift
      setSelectedRedeemGift(null);
    } catch (err: any) {
      setErrorMessage(err.message || '扣點失敗');
    }
  };

  // Filtered gifts
  const filteredGifts = useMemo(() => {
    return gifts.filter(g => {
      const matchCat = giftCategory === 'all' || (g as any).category === giftCategory;
      const matchSearch =
        !giftSearchQuery ||
        g.name.toLowerCase().includes(giftSearchQuery.toLowerCase()) ||
        (g.description && g.description.toLowerCase().includes(giftSearchQuery.toLowerCase()));
      return matchCat && matchSearch;
    });
  }, [gifts, giftCategory, giftSearchQuery]);

  // Categories list
  const categories = [
    { id: 'all', label: '✨ 全部禮品' },
    { id: 'stationery', label: '✏️ 實用文具' },
    { id: 'gadgets', label: '💡 智慧配件' },
    { id: 'books', label: '📚 益智 STEAM' },
    { id: 'experience', label: '👑 特殊體驗' },
    { id: 'sports', label: '🏀 運動活力' },
    { id: 'other', label: '🎁 其他精選' }
  ];

  // Stats
  const totalStockCount = useMemo(() => gifts.reduce((acc, g) => acc + (g.stock || 0), 0), [gifts]);

  return (
    <div className="relative min-h-[600px] flex flex-col gap-6 text-slate-800">
      {/* Confetti Canvas */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-50 w-full h-full"
      />

      {/* Hidden File Input for Picture Upload */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        onChange={handleImageFileUpload}
        className="hidden"
      />

      {/* Top Banner / Mode Switcher */}
      <div className="bg-gradient-to-r from-purple-700 via-indigo-700 to-amber-600 rounded-3xl p-5 md:p-6 text-white shadow-xl flex flex-col md:flex-row justify-between items-center gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-6 -mr-6 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center gap-3.5 z-10">
          <div className="w-13 h-13 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-3xl shadow-inner border border-white/30 shrink-0">
            🏪
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl md:text-2xl font-black tracking-tight">
                校園禮品站 Kiosk 終端 & 超市收銀
              </h2>
              <span className="bg-amber-400 text-purple-950 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">
                Aura Merits Kiosk
              </span>
            </div>
            <p className="text-xs md:text-sm text-purple-100 font-medium mt-0.5">
              可換領禮品圖文上架 · 庫存管理與編輯 · 協理生收銀快速結帳
            </p>
          </div>
        </div>

        {/* Mode Toggle Pills: Replace Self-Service Gift Shelf with Gift Upload/Management */}
        <div className="flex items-center bg-black/25 p-1 rounded-2xl border border-white/20 backdrop-blur-md shrink-0 z-10">
          <button
            type="button"
            onClick={() => setKioskMode('gift-management')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              kioskMode === 'gift-management'
                ? 'bg-white text-purple-900 shadow-md'
                : 'text-purple-200 hover:text-white'
            }`}
          >
            <PackagePlus className="w-4 h-4 text-purple-600" />
            <span>🛍️ 禮品上架與圖文管理</span>
          </button>
          <button
            type="button"
            onClick={() => setKioskMode('cashier')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              kioskMode === 'cashier'
                ? 'bg-amber-400 text-purple-950 shadow-md'
                : 'text-purple-200 hover:text-white'
            }`}
          >
            <Receipt className="w-4 h-4 text-purple-950" />
            <span>📟 協理生/超市收銀</span>
          </button>
        </div>
      </div>

      {/* Global Toast / Feedback */}
      {successNotice && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="bg-emerald-50 border-2 border-emerald-300 text-emerald-900 px-4 py-3 rounded-2xl text-xs font-black flex items-center justify-between shadow-sm"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setSuccessNotice(null)}
            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}

      {errorMessage && (
        <div className="bg-rose-50 border-2 border-rose-200 text-rose-800 rounded-2xl p-3.5 text-xs font-bold flex items-start gap-2 shadow-sm">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 leading-relaxed">{errorMessage}</div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-rose-400 hover:text-rose-700 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 1: GIFT UPLOAD & DESCRIPTION MANAGEMENT                                */}
      {/* ========================================================================= */}
      {kioskMode === 'gift-management' && (
        <div className="flex flex-col gap-6">
          {/* Top Control Bar & Stats */}
          <div className="bg-white border-2 border-purple-200 rounded-3xl p-5 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-purple-50 text-purple-900 border border-purple-200 px-3 py-1.5 rounded-xl text-xs font-black">
                <Boxes className="w-4 h-4 text-purple-600" />
                <span>現有禮品種類：{gifts.length} 款</span>
              </div>
              <div className="flex items-center gap-2 bg-amber-50 text-amber-900 border border-amber-200 px-3 py-1.5 rounded-xl text-xs font-black">
                <PackageCheck className="w-4 h-4 text-amber-600" />
                <span>總庫存現貨：{totalStockCount} 件</span>
              </div>
              <div className="flex items-center gap-2 bg-emerald-50 text-emerald-900 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs font-black">
                <Eye className="w-4 h-4 text-emerald-600" />
                <span>學生帳戶展館：即時聯網同步中</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleOpenAddGift}
                className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-xs px-4 py-2.5 rounded-2xl shadow-md flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>上架新禮品</span>
              </button>
              <button
                type="button"
                onClick={handleResetDefaults}
                title="重設為系統預設清單"
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-3 py-2.5 rounded-2xl border border-slate-200 flex items-center gap-1 cursor-pointer transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>重設預設</span>
              </button>
            </div>
          </div>

          {/* Educational Notice explaining no self-redeem */}
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 rounded-3xl p-4 md:p-5 flex items-start gap-3.5 shadow-xs">
            <div className="w-10 h-10 rounded-2xl bg-amber-200 border border-amber-300 flex items-center justify-center text-xl shrink-0">
              💡
            </div>
            <div className="text-xs text-amber-950 leading-relaxed font-medium">
              <div className="font-black text-sm text-amber-900 mb-0.5">
                校園禮品換領營運指引 (已移除線上自助兌換)
              </div>
              <p>
                本頁面供校長、主任及負責老師<strong>上傳可換領商品之圖片與詳細介紹</strong>，設定兌換所需積點與庫存。
                全校學生<strong>僅可在個人帳戶「精彩禮品展館」中查閱</strong>可兌換之項目與所需標準。學生積點達標後，需於每週禮品開放日親臨學校禮品站，由協理生或老師使用「協理生/超市收銀」感應學生卡現場扣點核發。
              </p>
            </div>
          </div>

          {/* Add / Edit Gift Form (Collapsible Card) */}
          <AnimatePresence>
            {isFormOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <form
                  onSubmit={handleSaveGift}
                  className="bg-white border-3 border-purple-400 rounded-3xl p-5 md:p-7 shadow-xl space-y-6"
                >
                  <div className="flex items-center justify-between pb-4 border-b border-purple-100">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-black">
                        {formGiftId ? <Edit className="w-4 h-4" /> : <PackagePlus className="w-4 h-4" />}
                      </div>
                      <div>
                        <h3 className="text-base font-black text-slate-900">
                          {formGiftId ? `編輯換領禮品：${formName || '無標題'}` : '上架全新可換領禮品'}
                        </h3>
                        <p className="text-xs text-slate-500 font-medium">
                          請上傳禮品外觀照片、輸入吸引人的商品介紹與換領規則
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsFormOpen(false)}
                      className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left: Picture Upload & Live Preview (5 Cols) */}
                    <div className="lg:col-span-5 flex flex-col gap-4">
                      <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-purple-600" />
                        <span>禮品照片上傳與預覽</span>
                      </label>

                      {/* Preview Box */}
                      <div className="w-full h-52 rounded-2xl bg-purple-50/70 border-2 border-dashed border-purple-300 relative flex items-center justify-center overflow-hidden group">
                        {formImage ? (
                          <>
                            <img
                              src={formImage}
                              alt="禮品預覽"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              onError={() => setImageUploadError('圖片載入失敗，請確認網址或重新上傳')}
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="bg-white text-purple-900 text-xs font-black px-3 py-1.5 rounded-xl shadow-md cursor-pointer hover:bg-purple-50"
                              >
                                更換照片
                              </button>
                              <button
                                type="button"
                                onClick={() => setFormImage('')}
                                className="bg-rose-600 text-white text-xs font-black px-3 py-1.5 rounded-xl shadow-md cursor-pointer hover:bg-rose-700"
                              >
                                清除
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="text-center p-4">
                            <Gift className="w-12 h-12 text-purple-300 mx-auto mb-2" />
                            <p className="text-xs font-bold text-purple-700">尚未上傳禮品照片</p>
                            <p className="text-[10px] text-purple-400 mt-0.5">
                              支援選擇電腦本機相片或貼上圖片 URL
                            </p>
                          </div>
                        )}
                      </div>

                      {imageUploadError && (
                        <p className="text-xs font-bold text-rose-600 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>{imageUploadError}</span>
                        </p>
                      )}

                      {/* Upload Button */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="w-full bg-purple-100 hover:bg-purple-200 text-purple-900 border border-purple-300 rounded-xl py-2 px-3 text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>📁 選擇電腦照片上傳</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const url = prompt('請輸入圖片網址 (URL):', formImage);
                            if (url !== null) setFormImage(url.trim());
                          }}
                          className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-xl py-2 px-3 text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
                        >
                          <span>🌐 輸入圖片網址</span>
                        </button>
                      </div>

                      {/* Quick Presets */}
                      <div>
                        <div className="text-[10px] font-bold text-slate-400 mb-1.5">快速選用推薦範例圖：</div>
                        <div className="flex flex-wrap gap-1.5">
                          {SAMPLE_IMAGES.map((s, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setFormImage(s.url);
                                setImageUploadError(null);
                              }}
                              className="text-[11px] font-bold bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 px-2.5 py-1 rounded-lg transition-all cursor-pointer"
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Right: Form Details (7 Cols) */}
                    <div className="lg:col-span-7 space-y-4">
                      {/* Name */}
                      <div>
                        <label className="text-xs font-black text-slate-800 mb-1.5 block">
                          禮品名稱 <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formName}
                          onChange={e => setFormName(e.target.value)}
                          placeholder="例如：善導紀念版四色鋼珠筆組、小小圖書管理員胸章..."
                          className="w-full bg-slate-50 border-2 border-slate-200 focus:border-purple-500 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:outline-none"
                        />
                      </div>

                      {/* Cost & Stock & Category */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="text-xs font-black text-slate-800 mb-1.5 block">
                            所需積點 (點數) <span className="text-rose-500">*</span>
                          </label>
                          <div className="relative">
                            <input
                              type="number"
                              min="1"
                              max="9999"
                              required
                              value={formCost}
                              onChange={e => setFormCost(Math.max(1, parseInt(e.target.value || '0', 10)))}
                              className="w-full bg-slate-50 border-2 border-slate-200 focus:border-purple-500 rounded-xl px-3 py-2 text-xs font-black text-amber-600 focus:outline-none"
                            />
                            <span className="absolute right-3 top-2 text-[10px] text-slate-400 font-bold">點 ⭐</span>
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-black text-slate-800 mb-1.5 block">
                            庫存數量 (現貨) <span className="text-rose-500">*</span>
                          </label>
                          <div className="relative">
                            <input
                              type="number"
                              min="0"
                              max="9999"
                              required
                              value={formStock}
                              onChange={e => setFormStock(Math.max(0, parseInt(e.target.value || '0', 10)))}
                              className="w-full bg-slate-50 border-2 border-slate-200 focus:border-purple-500 rounded-xl px-3 py-2 text-xs font-black text-slate-800 focus:outline-none"
                            />
                            <span className="absolute right-3 top-2 text-[10px] text-slate-400 font-bold">件</span>
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-black text-slate-800 mb-1.5 block">
                            分類歸屬
                          </label>
                          <select
                            value={formCategory}
                            onChange={e => setFormCategory(e.target.value)}
                            className="w-full bg-slate-50 border-2 border-slate-200 focus:border-purple-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none"
                          >
                            <option value="stationery">✏️ 實用文具</option>
                            <option value="gadgets">💡 智慧配件</option>
                            <option value="books">📚 益智 STEAM</option>
                            <option value="experience">👑 特殊體驗</option>
                            <option value="sports">🏀 運動活力</option>
                            <option value="other">🎁 其他精選</option>
                          </select>
                        </div>
                      </div>

                      {/* Description */}
                      <div>
                        <label className="text-xs font-black text-slate-800 mb-1.5 block">
                          詳細介紹與換領說明 <span className="text-rose-500">*</span>
                        </label>
                        <textarea
                          rows={4}
                          required
                          value={formDescription}
                          onChange={e => setFormDescription(e.target.value)}
                          placeholder="請詳細填寫本禮品規格特色、使用方式及兌領資格說明。例如：天主教善導小學 65 週年紀念版多功能圓珠筆，順滑書寫體驗。積點足夠後請於禮品日向老師登記。"
                          className="w-full bg-slate-50 border-2 border-slate-200 focus:border-purple-500 rounded-xl p-3 text-xs font-medium text-slate-900 focus:outline-none leading-relaxed"
                        />
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center justify-end gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setIsFormOpen(false)}
                          className="px-4 py-2.5 rounded-xl border-2 border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-100 transition-all cursor-pointer"
                        >
                          取消
                        </button>
                        <button
                          type="submit"
                          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <Check className="w-4 h-4" />
                          <span>{formGiftId ? '儲存禮品變更' : '✨ 確認上架禮品'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Search & Category Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Category Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              {categories.map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setGiftCategory(c.id)}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-black transition-all shrink-0 cursor-pointer border ${
                    giftCategory === c.id
                      ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                      : 'bg-white hover:bg-purple-50 text-slate-700 border-purple-200'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Search input */}
            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-purple-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={giftSearchQuery}
                onChange={e => setGiftSearchQuery(e.target.value)}
                placeholder="搜尋禮物名稱或介紹關鍵字..."
                className="w-full bg-white border-2 border-purple-200 focus:border-purple-500 pl-9.5 pr-4 py-2 rounded-2xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none transition-all shadow-2xs"
              />
              {giftSearchQuery && (
                <button
                  type="button"
                  onClick={() => setGiftSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Gifts Cards Grid (No self-redeem button, shows upload/edit/stock controls) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filteredGifts.length === 0 ? (
              <div className="col-span-full py-16 text-center bg-white border-2 border-dashed border-purple-200 rounded-3xl p-8">
                <Gift className="w-12 h-12 text-purple-300 mx-auto mb-3" />
                <h4 className="text-sm font-black text-slate-700">查無符合之校園禮品</h4>
                <p className="text-xs text-slate-400 font-medium mt-1">
                  請調整搜尋條件或點擊上方「上架新禮品」新增獎勵項目。
                </p>
              </div>
            ) : (
              filteredGifts.map(gift => {
                const isOutOfStock = gift.stock <= 0;

                return (
                  <div
                    key={gift.id}
                    className={`bg-white rounded-3xl border-2 transition-all flex flex-col justify-between overflow-hidden shadow-xs hover:shadow-md relative group ${
                      isOutOfStock ? 'border-slate-200 bg-slate-50/70' : 'border-purple-200 hover:border-purple-400'
                    }`}
                  >
                    {/* Top Image */}
                    <div className="relative h-44 bg-purple-50 overflow-hidden">
                      {gift.image ? (
                        <img
                          src={gift.image}
                          alt={gift.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={e => {
                            (e.target as any).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Gift className="w-12 h-12 text-purple-300" />
                        </div>
                      )}

                      {/* Required Points Pill */}
                      <div className="absolute top-3 left-3 bg-purple-950/85 backdrop-blur-md text-amber-300 border border-amber-300/40 text-xs font-black px-2.5 py-1 rounded-xl shadow-md flex items-center gap-1">
                        <span>⭐ {gift.cost} 點</span>
                      </div>

                      {/* Stock Badge */}
                      <div className="absolute top-3 right-3">
                        {isOutOfStock ? (
                          <span className="text-[10px] font-black bg-rose-600 text-white px-2 py-0.5 rounded-full shadow-md">
                            已無庫存
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold bg-white/90 backdrop-blur-md text-slate-700 border border-slate-200 px-2 py-0.5 rounded-lg shadow-xs">
                            庫存: {gift.stock} 件
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">
                            {gift.category === 'stationery'
                              ? '✏️ 實用文具'
                              : gift.category === 'gadgets'
                              ? '💡 智慧配件'
                              : gift.category === 'books'
                              ? '📚 益智 STEAM'
                              : gift.category === 'experience'
                              ? '👑 特殊體驗'
                              : gift.category === 'sports'
                              ? '🏀 運動活力'
                              : '🎁 精選禮品'}
                          </span>
                        </div>
                        <h4 className="text-sm font-black text-slate-900 group-hover:text-purple-700 transition-colors line-clamp-1">
                          {gift.name}
                        </h4>
                        <p className="text-[11px] text-slate-500 font-medium line-clamp-2 mt-1 leading-relaxed">
                          {gift.description}
                        </p>
                      </div>

                      {/* Inventory Controls & Management Actions */}
                      <div className="space-y-2 pt-2 border-t border-purple-100">
                        {/* Quick stock +/- */}
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[11px] font-bold text-slate-500">庫存調整：</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleAdjustStock(gift.id, -1)}
                              disabled={gift.stock <= 0}
                              className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-black flex items-center justify-center disabled:opacity-40 cursor-pointer"
                              title="庫存 -1"
                            >
                              -
                            </button>
                            <span className="w-8 text-center font-black text-slate-800 text-xs">
                              {gift.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAdjustStock(gift.id, 1)}
                              className="w-6 h-6 rounded-lg bg-purple-100 hover:bg-purple-200 text-purple-800 font-black flex items-center justify-center cursor-pointer"
                              title="庫存 +1"
                            >
                              +
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdjustStock(gift.id, 5)}
                              className="text-[10px] px-1.5 py-0.5 rounded-md bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold ml-1 cursor-pointer"
                              title="批量入庫 +5"
                            >
                              +5
                            </button>
                          </div>
                        </div>

                        {/* Edit & Delete Buttons for Teachers */}
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditGift(gift)}
                            className="w-full py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 font-black text-xs transition-all flex items-center justify-center gap-1 cursor-pointer border border-purple-200"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>編輯圖文</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteGift(gift)}
                            className="w-full py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-black text-xs transition-all flex items-center justify-center gap-1 cursor-pointer border border-rose-200"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>下架刪除</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 2: CASHIER HELPER CHECKOUT & QUICK DEDUCTION                         */}
      {/* ========================================================================= */}
      {kioskMode === 'cashier' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN (4 Cols): Student Sensing & Identification */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            {/* Active Student Status Card OR Sensing Station */}
            {activeStudent ? (
              <div className="bg-white border-2 border-purple-200 rounded-3xl p-5 shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-amber-100/60 rounded-full blur-2xl pointer-events-none" />

                <div className="flex items-center justify-between border-b border-purple-100 pb-3 mb-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-purple-800 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-200">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                    已感應學生身分
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStudent(null);
                      setErrorMessage(null);
                    }}
                    className="text-xs text-rose-600 hover:text-rose-800 font-bold flex items-center gap-1 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-xl transition-all cursor-pointer"
                    title="更換學生或感應下一位同學"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>換人/退卡</span>
                  </button>
                </div>

                {/* Student Identity Banner */}
                <div className="flex items-center gap-3.5 mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-500 text-white font-black text-2xl flex items-center justify-center shadow-md shrink-0">
                    {activeStudent.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-slate-900 leading-tight">
                      {activeStudent.name}
                    </h3>
                    <p className="text-xs text-slate-500 font-bold mt-0.5">
                      {activeStudent.class} 班 {activeStudent.number ? `(${activeStudent.number} 號)` : ''} · 學號{' '}
                      {activeStudent.studentNum || activeStudent.id}
                    </p>
                  </div>
                </div>

                {/* Points Summary Pill */}
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-2xl p-4 mb-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-amber-900 flex items-center gap-1">
                      <Coins className="w-4 h-4 text-amber-500" />
                      可用積點餘額
                    </span>
                    <span className="text-3xl font-black text-amber-600 tracking-tight">
                      ⭐ {activeStudent.points}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-bold mt-2 pt-2 border-t border-amber-200/60">
                    <span>已累積換領：{activeStudent.redeemed || 0} 點</span>
                    <span className="text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full font-black">
                      已啟動 1% 每日複利
                    </span>
                  </div>
                </div>

                {/* Compound Interest Badge */}
                <div className="bg-purple-50/80 border border-purple-200 rounded-xl p-2.5 flex items-start gap-2 text-xs text-purple-900">
                  <TrendingUp className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>每日 1% 複利息：</strong>點數滾存銀行每天自動增長，不急著換領就能滾存更多獎勵點數！
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-white border-2 border-purple-200 rounded-3xl p-5 shadow-lg">
                <div className="text-center py-4 border-b border-purple-100 mb-4">
                  <div className="w-16 h-16 rounded-3xl bg-purple-100 text-purple-600 flex items-center justify-center mx-auto mb-3 shadow-inner">
                    <Radio className="w-8 h-8 animate-pulse text-purple-600" />
                  </div>
                  <h3 className="text-base font-black text-slate-800">
                    嗶！請放置學生智能卡或感應條碼
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-1">
                    支援實體 RFID 讀卡器嗶卡、掃描卡背條碼、或手動快速指定學生
                  </p>
                </div>

                {/* Fast Scanner Barcode Form */}
                <form onSubmit={handleScanSubmit} className="space-y-3 mb-4">
                  <div className="relative">
                    <input
                      ref={scanInputRef}
                      type="text"
                      value={scanInput}
                      onChange={e => setScanInput(e.target.value)}
                      placeholder="請將光標置此，直接刷卡感應..."
                      className="w-full bg-purple-50/60 border-2 border-purple-300 focus:border-purple-600 rounded-2xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none transition-all shadow-xs"
                    />
                    <button
                      type="submit"
                      className="absolute right-1.5 top-1.5 bottom-1.5 px-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                    >
                      感應
                    </button>
                  </div>
                </form>

                {/* Quick Simulator Picker for Teachers/Helpers without Scanner */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-purple-600" />
                      手動模擬嗶卡選擇：
                    </span>
                    <span className="text-[10px] text-slate-400">免讀卡器測試</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={selectedClass}
                      onChange={e => {
                        setSelectedClass(e.target.value);
                        setSelectedSeatNo('');
                      }}
                      className="bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-500"
                    >
                      {allClasses.map(cls => (
                        <option key={cls} value={cls}>
                          {cls} 班
                        </option>
                      ))}
                    </select>

                    <select
                      value={selectedSeatNo}
                      onChange={e => {
                        const num = e.target.value;
                        setSelectedSeatNo(num);
                        if (num) {
                          const st = classStudents.find(s => String(s.number) === num);
                          if (st) handleSelectStudent(st);
                        }
                      }}
                      className="bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-500"
                    >
                      <option value="">選擇座號同學...</option>
                      {classStudents.map(s => (
                        <option key={s.id} value={s.number}>
                          {s.number} 號 {s.name} ({s.points} 點)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Session Transaction History Log */}
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-4 shadow-sm flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 pb-2 border-b border-slate-100">
                <span className="flex items-center gap-1.5 text-slate-800">
                  <Clock className="w-3.5 h-3.5 text-purple-600" />
                  本機當班交易日誌
                </span>
                <span className="text-[11px] font-mono text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full font-bold">
                  {sessionTxs.length} 筆
                </span>
              </div>

              {sessionTxs.length === 0 ? (
                <p className="text-center py-4 text-xs text-slate-400 font-medium">
                  本機尚無換領或收銀交易
                </p>
              ) : (
                <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                  {sessionTxs.map(tx => (
                    <div
                      key={tx.id}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {tx.studentName} ({tx.class})
                        </div>
                        <div className="text-[10px] text-slate-500">{tx.reason}</div>
                      </div>
                      <span className="font-black text-rose-600 shrink-0">{tx.points} ⭐</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN (8 Cols): Cashier Checkout Workshop */}
          <div className="lg:col-span-8 flex flex-col gap-5">
            <div className="bg-white border-2 border-amber-300 rounded-3xl p-5 md:p-7 shadow-lg flex flex-col gap-6">
              <div className="pb-4 border-b border-amber-100 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                    <Receipt className="w-5 h-5 text-amber-600" />
                    <span>協理生 / 超市收銀快速扣點 (Helper Cashier Kiosk)</span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    由超市協理生、風紀或老師操作：輸入消費點數，學生感應卡片即可現場完成核發與扣點！
                  </p>
                </div>
                <span className="bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black px-3 py-1 rounded-full">
                  校園收銀站
                </span>
              </div>

              {/* Cashier Controls */}
              <div className="bg-gradient-to-br from-amber-50/60 to-orange-50/60 border-2 border-amber-200 rounded-2xl p-5 space-y-5">
                {/* Option to select uploaded gift for checkout */}
                <div>
                  <label className="text-xs font-black text-slate-700 mb-2 flex items-center justify-between">
                    <span>🎁 快速指定換領禮品 (自動帶入點數與扣庫存)：</span>
                    {selectedRedeemGift && (
                      <button
                        type="button"
                        onClick={() => setSelectedRedeemGift(null)}
                        className="text-[11px] text-rose-600 font-bold hover:underline cursor-pointer"
                      >
                        清除指定禮品
                      </button>
                    )}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {gifts.slice(0, 8).map(gift => (
                      <button
                        key={gift.id}
                        type="button"
                        onClick={() => {
                          setSelectedRedeemGift(gift);
                          setDeductAmount(gift.cost);
                        }}
                        className={`p-2 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ${
                          selectedRedeemGift?.id === gift.id
                            ? 'bg-amber-500 text-white border-amber-600 shadow-md scale-102'
                            : 'bg-white border-amber-200 hover:border-amber-400 text-slate-800'
                        }`}
                      >
                        <div className="text-[11px] font-black line-clamp-1">{gift.name}</div>
                        <div
                          className={`text-[10px] font-bold mt-1 ${
                            selectedRedeemGift?.id === gift.id ? 'text-amber-100' : 'text-amber-600'
                          }`}
                        >
                          ⭐ {gift.cost} 點 (餘 {gift.stock})
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preset Chips */}
                <div>
                  <label className="text-xs font-black text-slate-700 mb-2 block">
                    或直接點選定額扣點：
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[5, 10, 20, 50, 100, 150, 200].map(amt => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setDeductAmount(amt);
                          setSelectedRedeemGift(null);
                        }}
                        className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                          deductAmount === amt && !selectedRedeemGift
                            ? 'bg-amber-500 text-white shadow-md scale-105'
                            : 'bg-white border border-amber-300 text-amber-900 hover:bg-amber-100'
                        }`}
                      >
                        -{amt} 點 ⭐
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Amount & Reason */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-black text-slate-700 mb-1.5 block">
                      自訂扣點金額：
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="1"
                        max="999"
                        value={deductAmount}
                        onChange={e => {
                          setDeductAmount(Math.max(1, parseInt(e.target.value || '0', 10)));
                          setSelectedRedeemGift(null);
                        }}
                        className="w-full bg-white border-2 border-amber-200 focus:border-amber-500 rounded-xl px-3 py-2 text-sm font-black text-slate-900 focus:outline-none"
                      />
                      <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-bold">
                        點數
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-black text-slate-700 mb-1.5 block">
                      消費結帳事由：
                    </label>
                    <select
                      value={deductReason}
                      onChange={e => setDeductReason(e.target.value)}
                      disabled={!!selectedRedeemGift}
                      className="w-full bg-white border-2 border-amber-200 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
                    >
                      <option value="校園文具小品兌換">校園文具小品兌換</option>
                      <option value="校園禮品站商品換領">校園禮品站商品換領</option>
                      <option value="小食部特約商品換領">小食部特約商品換領</option>
                      <option value="校園義賣會商品購買">校園義賣會商品購買</option>
                      <option value="圖書借閱獎勵扣點">圖書借閱獎勵扣點</option>
                      <option value="校園活動入場換領">校園活動入場換領</option>
                      <option value="自訂其他商品扣款">自訂其他商品扣款</option>
                    </select>
                  </div>
                </div>

                {/* Checkout Button */}
                <div className="pt-2">
                  <button
                    type="button"
                    disabled={!activeStudent}
                    onClick={handleCashierDeduct}
                    className={`w-full py-3.5 px-6 rounded-2xl font-black text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer ${
                      activeStudent
                        ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Receipt className="w-4 h-4" />
                    <span>
                      {activeStudent
                        ? selectedRedeemGift
                          ? `為 ${activeStudent.name} 換領「${selectedRedeemGift.name}」(扣除 ${selectedRedeemGift.cost} 點)`
                          : `為 ${activeStudent.name} 嗶卡扣除 ${deductAmount} 點`
                        : '請先在左側嗶卡或選定學生'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUCCESS POPUP (FOR CASHIER CHECKOUT)                                      */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {successInfo && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 15 }}
              className="bg-white border-4 border-emerald-400 rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center space-y-4 relative overflow-hidden"
            >
              <div className="text-5xl animate-bounce">🎉</div>

              <div>
                <h3 className="text-xl font-black text-slate-900">收銀扣點核發成功！</h3>
                <p className="text-xs text-emerald-700 font-black mt-1">{successInfo.message}</p>
              </div>

              {successInfo.giftImage && (
                <div className="w-24 h-24 mx-auto rounded-2xl overflow-hidden border-2 border-emerald-300 shadow-md">
                  <img
                    src={successInfo.giftImage}
                    alt={successInfo.giftName || 'Gift'}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-xs space-y-1.5 font-bold">
                <div className="flex justify-between text-slate-600">
                  <span>扣除積點：</span>
                  <span className="text-rose-600 font-black">-{successInfo.pointsDeducted} 點</span>
                </div>
                <div className="flex justify-between text-slate-600 border-t border-emerald-200/60 pt-1.5">
                  <span>剩餘可用餘額：</span>
                  <span className="text-emerald-700 font-black">
                    ⭐ {successInfo.remainingPoints} 點
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-amber-700 font-bold">
                🎒 寶貝禮物已由現場協理生/老師核發完成！
              </p>

              <button
                type="button"
                onClick={() => setSuccessInfo(null)}
                className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black text-xs rounded-xl shadow-md transition-all cursor-pointer"
              >
                完成本次收銀 ✨
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

