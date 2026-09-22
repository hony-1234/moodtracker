import { GCCPS_STUDENTS } from '../../../data/studentsRoster';

export const GCCPS_ASPECTS = [
  '達成指標',
  '語文',
  '體藝',
  '學業',
  '宗德',
  '圖書'
] as const;

export type GccpsAspect = typeof GCCPS_ASPECTS[number];

export interface PointStudent {
  id: string;
  name: string;
  nameEn: string;
  class: string;
  number: string | number;
  year?: string;
  points: number;
  redeemed: number;
  email?: string;
  studentNum?: string;
  barcode?: string;
  cardId?: string;
  aspectScores?: Record<string, number>;
  rankingScore?: number;
  interestLastCredited?: string;
  totalInterestEarned?: number;
}

export interface PointGift {
  id: string;
  name: string;
  description: string;
  cost: number;
  stock: number;
  image: string;
  category: 'stationery' | 'books' | 'experience' | 'gadgets' | 'sports' | 'other' | string;
}

export interface PointTransaction {
  id: string;
  studentId: string;
  studentName: string;
  class: string;
  number: string | number;
  type: 'award' | 'redeem' | 'prefect';
  points: number;
  reason: string;
  category?: string;
  teacherName?: string;
  timestamp: number;
  dateStr: string;
  isBulk?: boolean;
  batchId?: string;
}

export interface PrefectCheckIn {
  id: string;
  studentId: string;
  studentName: string;
  class: string;
  location: string;
  shift: string;
  timestamp: number;
  dateStr: string;
  pointsAwarded: number;
}

const STORAGE_KEYS = {
  STUDENTS: 'student_points_db_students',
  GIFTS: 'student_points_db_gifts',
  TRANSACTIONS: 'student_points_db_transactions',
  PREFECT_CHECKINS: 'student_points_db_prefect_checkins',
  WISHLIST: 'gccps_points_wishlist',
};

// Initial Testing Account (Hony testing account, reset to 0 points)
const TESTING_STUDENT_HONY: PointStudent = {
  id: 's_test_hony',
  name: '測試同學 (Hony)',
  nameEn: 'HONY (Testing Account)',
  class: '4C',
  number: '99',
  year: 'P.4',
  points: 0,
  redeemed: 0,
  rankingScore: 0,
  totalInterestEarned: 0,
  email: 'hony@mail.gccps.edu.hk',
  studentNum: 'hony',
  barcode: '999999',
  cardId: '0001836874',
  aspectScores: {
    '達成指標': 0,
    '語文': 0,
    '體藝': 0,
    '學業': 0,
    '宗德': 0,
    '圖書': 0,
  },
};

// Default Initial Gifts Showcase Catalog
export const DEFAULT_GIFTS: PointGift[] = [
  {
    id: 'gift-1',
    name: '精裝繪圖本套裝',
    description: '精裝硬皮視覺日記，附贈 12 支專業素描鉛筆與高級美術橡皮擦。',
    cost: 150,
    stock: 12,
    image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=400',
    category: 'stationery',
  },
  {
    id: 'gift-2',
    name: '經典校園四色鋼珠筆組',
    description: '天主教善導小學 65 週年紀念版多功能圓珠筆，順滑書寫體驗。',
    cost: 60,
    stock: 45,
    image: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&q=80&w=400',
    category: 'stationery',
  },
  {
    id: 'gift-3',
    name: '小小圖書管理員專用徽章',
    description: '金屬烤漆榮譽胸章，可享有校內圖書館借閱額外 2 本圖書的特權。',
    cost: 100,
    stock: 25,
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=400',
    category: 'books',
  },
  {
    id: 'gift-4',
    name: '午休自由活動免排隊手環',
    description: '在特定週五午休時段可優先使用電腦室或活動室，快樂加倍！',
    cost: 300,
    stock: 5,
    image: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&q=80&w=400',
    category: 'experience',
  },
  {
    id: 'gift-5',
    name: '靜音人體工學無線滑鼠',
    description: '2.4G 雙模便攜式充電滑鼠，靜音微動按鍵設計，敲擊無噪音不擾人。',
    cost: 200,
    stock: 10,
    image: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&q=80&w=400',
    category: 'gadgets',
  },
  {
    id: 'gift-6',
    name: '校長下午茶聚會特別通行證',
    description: '榮譽特許體驗！與校長及師長享用精緻下午茶點，暢談校園生活與願景。',
    cost: 500,
    stock: 8,
    image: 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&q=80&w=400',
    category: 'experience',
  },
  {
    id: 'gift-7',
    name: '不鏽鋼真空保溫運動水壺',
    description: '750ml 食品級雙層 304 不鏽鋼保溫瓶，長效保溫保冷達 24 小時。',
    cost: 180,
    stock: 18,
    image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&q=80&w=400',
    category: 'sports',
  },
  {
    id: 'gift-8',
    name: 'STEAM 創意機械積木套裝',
    description: '精細齒輪驅動聯動拼裝玩具，鍛煉空間邏輯思維與動手實踐能力。',
    cost: 250,
    stock: 6,
    image: 'https://images.unsplash.com/photo-1581822261290-991b38693d1b?auto=format&fit=crop&q=80&w=400',
    category: 'books',
  },
];

function getYearFromClass(cls: string): string {
  if (cls.startsWith('1')) return 'P.1';
  if (cls.startsWith('2')) return 'P.2';
  if (cls.startsWith('3')) return 'P.3';
  if (cls.startsWith('4')) return 'P.4';
  if (cls.startsWith('5')) return 'P.5';
  if (cls.startsWith('6')) return 'P.6';
  return 'P.6';
}

function buildInitialStudents(): PointStudent[] {
  const list: PointStudent[] = [TESTING_STUDENT_HONY];
  const todayStr = new Date().toISOString().split('T')[0];

  GCCPS_STUDENTS.forEach((st) => {
    list.push({
      id: st.studentId || `s_${st.class}_${st.number}`,
      name: st.chineseName,
      nameEn: st.englishName,
      class: st.class,
      number: String(st.number),
      year: getYearFromClass(st.class),
      points: 0,
      redeemed: 0,
      rankingScore: 0,
      totalInterestEarned: 0,
      interestLastCredited: todayStr,
      email: st.email,
      studentNum: st.studentId,
      barcode: st.barcode || (st.studentId.startsWith('s') ? '20' + st.studentId.slice(1) : st.studentId),
      cardId: st.cardId || '',
      aspectScores: {
        '達成指標': 0,
        '語文': 0,
        '體藝': 0,
        '學業': 0,
        '宗德': 0,
        '圖書': 0,
      },
    });
  });

  return list;
}

function buildInitialTransactions(): PointTransaction[] {
  return [];
}

class PointsDatabaseService {
  private students: PointStudent[] = [];
  private gifts: PointGift[] = [];
  private transactions: PointTransaction[] = [];
  private prefectCheckins: PrefectCheckIn[] = [];
  private initialized = false;

  constructor() {
    this.init();
  }

  public init() {
    if (this.initialized) return;
    this.initialized = true;

    if (typeof window === 'undefined' && typeof localStorage === 'undefined') {
      this.students = buildInitialStudents();
      this.gifts = DEFAULT_GIFTS;
      this.transactions = buildInitialTransactions();
      return;
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEYS.STUDENTS);
      if (raw) {
        this.students = JSON.parse(raw);
        if (!this.students.some((s) => s.email === TESTING_STUDENT_HONY.email)) {
          this.students.unshift(TESTING_STUDENT_HONY);
        }
        // Sync & update student barcode (BarCode column) and cardId from GCCPS_STUDENTS
        const rosterMap = new Map(GCCPS_STUDENTS.map((s) => [(s.studentId || '').toLowerCase(), s]));
        let updated = false;
        this.students.forEach((s) => {
          const match = rosterMap.get((s.studentNum || s.id || '').toLowerCase());
          if (match) {
            if (match.barcode && s.barcode !== match.barcode) {
              s.barcode = match.barcode;
              updated = true;
            }
            if (match.cardId !== undefined && s.cardId !== match.cardId) {
              s.cardId = match.cardId;
              updated = true;
            }
          }
        });

        // Add any missing students from GCCPS_STUDENTS into this.students (e.g. newly added students like 4C 24 謝佩瀅)
        const todayStr = new Date().toISOString().split('T')[0];
        GCCPS_STUDENTS.forEach((st) => {
          if (!this.students.some((s) => (s.studentNum || s.id || '').toLowerCase() === (st.studentId || '').toLowerCase())) {
            this.students.push({
              id: st.studentId || `s_${st.class}_${st.number}`,
              name: st.chineseName,
              nameEn: st.englishName,
              class: st.class,
              number: String(st.number),
              year: getYearFromClass(st.class),
              points: 0,
              redeemed: 0,
              rankingScore: 0,
              totalInterestEarned: 0,
              interestLastCredited: todayStr,
              email: st.email,
              studentNum: st.studentId,
              barcode: st.barcode || (st.studentId.startsWith('s') ? '20' + st.studentId.slice(1) : st.studentId),
              cardId: st.cardId || '',
              aspectScores: {
                '達成指標': 0,
                '語文': 0,
                '體藝': 0,
                '學業': 0,
                '宗德': 0,
                '圖書': 0,
              },
            });
            updated = true;
          }
        });

        // Ensure Hony testing account has the registered RFID cardId: 0001836874
        const honyStudent = this.students.find((s) => s.email === 'hony@mail.gccps.edu.hk' || s.id === 's_test_hony');
        if (honyStudent) {
          if (honyStudent.cardId !== '0001836874') {
            honyStudent.cardId = '0001836874';
            updated = true;
          }
        }

        if (updated) {
          this.saveStudents();
        }
      } else {
        this.students = buildInitialStudents();
        this.saveStudents();
      }
    } catch {
      this.students = buildInitialStudents();
    }

    try {
      const rawGifts = localStorage.getItem(STORAGE_KEYS.GIFTS);
      if (rawGifts) {
        this.gifts = JSON.parse(rawGifts);
      } else {
        this.gifts = DEFAULT_GIFTS;
        this.saveGifts();
      }
    } catch {
      this.gifts = DEFAULT_GIFTS;
    }

    try {
      const rawTx = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      if (rawTx) {
        this.transactions = JSON.parse(rawTx);
      } else {
        this.transactions = buildInitialTransactions();
        this.saveTransactions();
      }
    } catch {
      this.transactions = buildInitialTransactions();
    }

    try {
      const rawPrefect = localStorage.getItem(STORAGE_KEYS.PREFECT_CHECKINS);
      if (rawPrefect) {
        this.prefectCheckins = JSON.parse(rawPrefect);
      }
    } catch {
      this.prefectCheckins = [];
    }

    // Migration: Clear all credit scores across the whole credit system (Reset all 571 students to 0)
    const CLEAR_ALL_CREDITS_KEY = 'gccps_credits_scores_reset_20260916_v3';
    if (localStorage.getItem(CLEAR_ALL_CREDITS_KEY) !== 'done') {
      this.clearAllScores();
      localStorage.setItem(CLEAR_ALL_CREDITS_KEY, 'done');
    }

    // Process daily 1% compound interest on spendable purchasing points
    try {
      this.processDailyInterest();
    } catch (e) {
      console.warn('Failed to process daily interest on init:', e);
    }

    this.initialized = true;
  }

  public getLocalDateString(date: Date = new Date()): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  public calculateMeritScore(student: PointStudent): number {
    if (student.rankingScore !== undefined && student.rankingScore > 0) {
      return student.rankingScore;
    }
    if (student.aspectScores) {
      return Object.values(student.aspectScores).reduce((acc, val) => acc + (val || 0), 0);
    }
    return 0;
  }

  private saveStudents() {
    try {
      localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(this.students));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gccps:points-updated', { detail: { timestamp: Date.now() } }));
      }
    } catch (e) {
      console.warn('Failed to save students to localStorage', e);
    }
  }

  private saveGifts() {
    try {
      localStorage.setItem(STORAGE_KEYS.GIFTS, JSON.stringify(this.gifts));
    } catch (e) {
      console.warn('Failed to save gifts to localStorage', e);
    }
  }

  private saveTransactions() {
    try {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(this.transactions));
    } catch (e) {
      console.warn('Failed to save transactions to localStorage', e);
    }
  }

  private savePrefectCheckins() {
    try {
      localStorage.setItem(STORAGE_KEYS.PREFECT_CHECKINS, JSON.stringify(this.prefectCheckins));
    } catch (e) {
      console.warn('Failed to save prefect checkins to localStorage', e);
    }
  }

  public clearAllScores(): void {
    if (!this.initialized) this.init();
    const todayStr = this.getLocalDateString();
    this.students.forEach((s) => {
      s.points = 0;
      s.redeemed = 0;
      s.rankingScore = 0;
      s.totalInterestEarned = 0;
      s.interestLastCredited = todayStr;
      s.aspectScores = {
        '達成指標': 0,
        '語文': 0,
        '體藝': 0,
        '學業': 0,
        '宗德': 0,
        '圖書': 0,
      };
    });

    this.transactions = [];
    this.prefectCheckins = [];
    this.saveStudents();
    this.saveTransactions();
    this.savePrefectCheckins();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('gccps:transactions-updated', {
          detail: { timestamp: Date.now() },
        })
      );
      window.dispatchEvent(
        new CustomEvent('gccps:points-updated', {
          detail: { timestamp: Date.now() },
        })
      );
    }
  }

  public processDailyInterest(targetDateStr?: string): { count: number; totalInterest: number } {
    const todayStr = targetDateStr || this.getLocalDateString();
    let interestCount = 0;
    let totalInterestAwarded = 0;
    let changed = false;

    for (const student of this.students) {
      if (!student.interestLastCredited) {
        student.interestLastCredited = todayStr;
        changed = true;
        continue;
      }

      if (student.interestLastCredited < todayStr) {
        let tempPoints = student.points || 0;
        let studentChanged = false;

        const cursor = new Date(student.interestLastCredited + 'T00:00:00');
        while (this.getLocalDateString(cursor) < todayStr) {
          cursor.setDate(cursor.getDate() + 1);
          const dayStr = this.getLocalDateString(cursor);

          const txId = `tx-interest-${student.id}-${dayStr}`;
          const txExists = this.transactions.some((t) => t.id === txId);

          if (!txExists) {
            // 1% compound interest rounded to nearest integer
            const interest = Math.round(tempPoints * 0.01);
            if (interest > 0) {
              tempPoints += interest;
              student.points = tempPoints;
              student.totalInterestEarned = (student.totalInterestEarned || 0) + interest;

              // NOTE: aspectScores and rankingScore are INTENTIONALLY NOT UPDATED!
              // The interest system strictly affects the credit available to use for purchase,
              // and does NOT affect the score for each criteria or ranking score boards.

              const tx: PointTransaction = {
                id: txId,
                studentId: student.id,
                studentName: student.name,
                class: student.class,
                number: student.number,
                type: 'award',
                points: interest,
                reason: `💰 每日 1% 儲蓄複利息增長 (${dayStr})`,
                category: '儲蓄利息',
                teacherName: '系統自動計息',
                timestamp: new Date(dayStr + 'T12:00:00').getTime(),
                dateStr: dayStr,
              };
              this.transactions.unshift(tx);
              interestCount++;
              totalInterestAwarded += interest;
            }
            student.points = tempPoints;
            student.interestLastCredited = dayStr;
            studentChanged = true;
          } else {
            student.interestLastCredited = dayStr;
            studentChanged = true;
          }
        }

        if (studentChanged) {
          changed = true;
        }
      }
    }

    if (changed) {
      this.saveStudents();
      this.saveTransactions();
    }

    return { count: interestCount, totalInterest: totalInterestAwarded };
  }

  public clearTransactions(studentId?: string): void {
    if (!this.initialized) this.init();
    if (studentId) {
      this.transactions = this.transactions.filter((tx) => tx.studentId !== studentId);
    } else {
      this.transactions = [];
    }
    this.saveTransactions();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('gccps:transactions-updated', {
          detail: { studentId, timestamp: Date.now() },
        })
      );
      window.dispatchEvent(
        new CustomEvent('gccps:points-updated', {
          detail: { timestamp: Date.now() },
        })
      );
    }
  }

  public clearCreditsHistory(options?: { studentId?: string; resetPoints?: boolean }): void {
    if (!this.initialized) this.init();
    const studentId = options?.studentId;
    const resetPoints = options?.resetPoints ?? true;

    this.clearTransactions(studentId);

    if (resetPoints) {
      if (studentId) {
        const student = this.students.find((s) => s.id === studentId);
        if (student) {
          student.points = 0;
          student.redeemed = 0;
          student.rankingScore = 0;
          student.totalInterestEarned = 0;
          student.aspectScores = {
            '達成指標': 0,
            '語文': 0,
            '體藝': 0,
            '學業': 0,
            '宗德': 0,
            '圖書': 0,
          };
        }
      } else {
        this.clearAllScores();
      }
      this.saveStudents();
    }
  }

  public getAllStudents(): PointStudent[] {
    if (!this.initialized) this.init();
    return [...this.students];
  }

  public upsertStudent(student: PointStudent): PointStudent {
    if (!this.initialized) this.init();
    const idx = this.students.findIndex(
      (s) => s.id === student.id || (s.class === student.class && Number(s.number) === Number(student.number))
    );
    if (idx >= 0) {
      this.students[idx] = { ...this.students[idx], ...student };
      this.saveStudents();
      return this.students[idx];
    } else {
      this.students.push(student);
      this.saveStudents();
      return student;
    }
  }

  public getStudentsByClass(cls: string, includeTestAccounts: boolean = false): PointStudent[] {
    if (!this.initialized) this.init();
    return this.students
      .filter((s) => {
        if (!includeTestAccounts && (s.id === 's_test_hony' || s.class === 'TEST')) return false;
        return s.class.toUpperCase() === cls.toUpperCase();
      })
      .sort((a, b) => Number(a.number) - Number(b.number));
  }

  public getStudentsByYear(year: string, includeTestAccounts: boolean = false): PointStudent[] {
    if (!this.initialized) this.init();
    const cleanYear = year.trim();
    const yearNum = cleanYear.replace(/[^0-9]/g, '');
    return this.students
      .filter((s) => {
        if (!includeTestAccounts && (s.id === 's_test_hony' || s.class === 'TEST')) return false;
        if (s.year && s.year.includes(yearNum)) return true;
        if (s.class && s.class.startsWith(yearNum)) return true;
        return false;
      })
      .sort((a, b) => {
        if (a.class !== b.class) return a.class.localeCompare(b.class);
        return Number(a.number) - Number(b.number);
      });
  }

  public findStudent(identifier: {
    email?: string;
    studentId?: string;
    class?: string;
    number?: string | number;
  }): PointStudent | undefined {
    if (!this.initialized) this.init();

    if (identifier.email) {
      const targetEmail = identifier.email.toLowerCase().trim();
      const byEmail = this.students.find((s) => s.email && s.email.toLowerCase().trim() === targetEmail);
      if (byEmail) return byEmail;
    }

    if (identifier.studentId) {
      const targetId = identifier.studentId.toLowerCase().trim();
      const byId = this.students.find(
        (s) => s.id.toLowerCase() === targetId || (s.studentNum && s.studentNum.toLowerCase() === targetId)
      );
      if (byId) return byId;
    }

    if (identifier.class && identifier.number !== undefined) {
      const cls = identifier.class.toUpperCase().trim();
      const num = Number(identifier.number);
      return this.students.find((s) => s.class.toUpperCase().trim() === cls && Number(s.number) === num);
    }

    return undefined;
  }

  public findStudentByCardId(cardId: string): PointStudent | undefined {
    if (!this.initialized) this.init();
    if (!cardId) return undefined;
    const raw = cardId.trim();
    const rawLower = raw.toLowerCase();
    const cleanCard = rawLower.replace(/^0+/, '');

    // Special testing account shortcuts
    if (
      rawLower === '0001836874' ||
      cleanCard === '1836874' ||
      rawLower === '0009999999' ||
      cleanCard === '9999999' ||
      cleanCard === '999999' ||
      cleanCard === '20251004' ||
      cleanCard === 's_test_hony' ||
      cleanCard === 'hony' ||
      cleanCard === 'test' ||
      cleanCard === 'test-01'
    ) {
      const hony = this.students.find((s) => s.email === 'hony@mail.gccps.edu.hk' || s.id === 's_test_hony');
      if (hony) return hony;
    }

    return this.students.find((s) => {
      const bar = (s.barcode || '').trim().toLowerCase();
      const cleanBar = bar.replace(/^0+/, '');
      const cid = (s.cardId || '').trim().toLowerCase();
      const cleanCid = cid.replace(/^0+/, '');
      const sid = (s.studentNum || s.id || '').trim().toLowerCase();
      const cleanSid = sid.replace(/^0+/, '');
      const email = (s.email || '').trim().toLowerCase();

      // 1. Primary: Match against BarCode column (exact or stripped leading zeros)
      if (bar && (bar === rawLower || (cleanBar && cleanBar === cleanCard))) {
        return true;
      }

      // 2. Secondary: Match against Card ID column (exact or stripped leading zeros)
      if (cid && (cid === rawLower || (cleanCid && cleanCid === cleanCard))) {
        return true;
      }

      // 3. Fallback: Match student ID / studentNum (e.g. s261002)
      if (sid === rawLower || cleanSid === cleanCard) {
        return true;
      }

      // 4. Fallback: Match email
      if (email === rawLower || email.startsWith(rawLower + '@')) {
        return true;
      }

      return false;
    });
  }

  public getStudentAspectScores(studentId: string): Record<string, number> {
    if (!this.initialized) this.init();
    const student = this.students.find((s) => s.id === studentId);
    if (!student) {
      return {
        '達成指標': 0,
        '語文': 0,
        '體藝': 0,
        '學業': 0,
        '宗德': 0,
        '圖書': 0,
      };
    }

    // Ensure student has initialized persistent aspectScores
    if (!student.aspectScores) {
      student.aspectScores = {
        '達成指標': 0,
        '語文': 0,
        '體藝': 0,
        '學業': 0,
        '宗德': 0,
        '圖書': 0,
      };
      this.saveStudents();
    }

    return { ...student.aspectScores };
  }

  public awardPoints(
    studentIdentifier: { email?: string; studentId?: string; class?: string; number?: string | number },
    pointsToAdd: number,
    reason: string,
    teacherName: string = '善導教師',
    category: string = '達成指標'
  ): { success: boolean; student?: PointStudent; message: string } {
    if (!this.initialized) this.init();

    const student = this.findStudent(studentIdentifier);
    if (!student) {
      return { success: false, message: '找不到對應的學生資料' };
    }

    student.points = Math.max(0, (student.points || 0) + pointsToAdd);
    student.rankingScore = (student.rankingScore || 0) + pointsToAdd;
    if (!student.aspectScores) {
      this.getStudentAspectScores(student.id);
    }
    if (student.aspectScores) {
      student.aspectScores[category] = (student.aspectScores[category] || 0) + pointsToAdd;
    }
    this.saveStudents();

    const tx: PointTransaction = {
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      studentId: student.id,
      studentName: student.name,
      class: student.class,
      number: student.number,
      type: 'award',
      points: pointsToAdd,
      reason,
      category,
      teacherName,
      timestamp: Date.now(),
      dateStr: new Date().toLocaleDateString('zh-HK'),
    };
    this.transactions.unshift(tx);
    this.saveTransactions();

    return {
      success: true,
      student,
      message: `成功為 ${student.class} 班 ${student.name} 同學在「${category}」頒發 ${pointsToAdd} 點！理由: ${reason}`,
    };
  }

  public awardPointsBulk(
    studentsToAward: PointStudent[],
    pointsToAdd: number,
    reason: string,
    teacherName: string = '訓輔處老師',
    category: string = '宗德'
  ): { success: boolean; count: number; totalPoints: number; message: string; updatedStudents: PointStudent[] } {
    if (!this.initialized) this.init();
    if (!studentsToAward || studentsToAward.length === 0) {
      return { success: false, count: 0, totalPoints: 0, message: '未選擇任何受獎學生', updatedStudents: [] };
    }

    const targetIds = new Set(studentsToAward.map((s) => s.id));
    const now = Date.now();
    const dateStr = new Date().toLocaleDateString('zh-HK');
    const batchId = `bulk_${now}_${Math.random().toString(36).slice(2, 7)}`;
    const newTransactions: PointTransaction[] = [];
    const updatedStudents: PointStudent[] = [];

    this.students.forEach((student) => {
      if (targetIds.has(student.id)) {
        student.points = Math.max(0, (student.points || 0) + pointsToAdd);
        student.rankingScore = (student.rankingScore || 0) + pointsToAdd;
        if (!student.aspectScores) {
          this.getStudentAspectScores(student.id);
        }
        if (student.aspectScores) {
          student.aspectScores[category] = (student.aspectScores[category] || 0) + pointsToAdd;
        }
        updatedStudents.push(student);

        newTransactions.push({
          id: `tx_${now}_${student.id}_${Math.random().toString(36).slice(2, 6)}`,
          studentId: student.id,
          studentName: student.name,
          class: student.class,
          number: student.number,
          type: 'award',
          points: pointsToAdd,
          reason,
          category,
          teacherName,
          timestamp: now,
          dateStr,
          isBulk: true,
          batchId,
        });
      }
    });

    this.saveStudents();
    this.transactions = [...newTransactions, ...this.transactions];
    this.saveTransactions();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('gccps:transactions-updated', {
          detail: { timestamp: now, count: updatedStudents.length },
        })
      );
    }

    // Background Firestore cloud sync if available
    if (typeof window !== 'undefined') {
      import('../../../firebase/config').then(({ db }) => {
        if (db) {
          import('firebase/firestore').then(({ doc, writeBatch }) => {
            let batch = writeBatch(db);
            let count = 0;
            for (const s of updatedStudents) {
              const docRef = doc(db, 'students', s.id);
              batch.set(docRef, { points: s.points, aspectScores: s.aspectScores || null }, { merge: true });
              count++;
              if (count % 400 === 0) {
                batch.commit().catch(() => {});
                batch = writeBatch(db);
              }
            }
            if (count % 400 !== 0) {
              batch.commit().catch(() => {});
            }
          }).catch(() => {});
        }
      }).catch(() => {});
    }

    return {
      success: true,
      count: updatedStudents.length,
      totalPoints: updatedStudents.length * pointsToAdd,
      message: `🎉 成功為 ${updatedStudents.length} 名學生各頒發 +${pointsToAdd} 點積點！共發放 ${updatedStudents.length * pointsToAdd} 點！`,
      updatedStudents,
    };
  }

  public getBulkAwardHistory(limit = 40): PointTransaction[] {
    if (!this.initialized) this.init();
    return this.transactions
      .filter((tx) => tx.type === 'award' && (tx.isBulk || tx.reason.includes('訓輔') || tx.reason.includes('集體') || tx.reason.includes('全班') || tx.reason.includes('全級') || tx.reason.includes('全校')))
      .slice(0, limit);
  }

  public getTransactions(studentId?: string): PointTransaction[] {
    if (!this.initialized) this.init();
    if (!studentId) return [...this.transactions];
    return this.transactions.filter((tx) => tx.studentId === studentId);
  }

  public getGifts(): PointGift[] {
    if (!this.initialized) this.init();
    return [...this.gifts];
  }

  public upsertGift(gift: PointGift): PointGift {
    if (!this.initialized) this.init();
    const idx = this.gifts.findIndex((g) => g.id === gift.id);
    if (idx >= 0) {
      this.gifts[idx] = { ...this.gifts[idx], ...gift };
    } else {
      this.gifts.unshift(gift);
    }
    this.saveGifts();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gccps:gifts-updated', { detail: { timestamp: Date.now() } }));
    }
    return gift;
  }

  public deleteGift(giftId: string): boolean {
    if (!this.initialized) this.init();
    const initialLen = this.gifts.length;
    this.gifts = this.gifts.filter((g) => g.id !== giftId);
    if (this.gifts.length !== initialLen) {
      this.saveGifts();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gccps:gifts-updated', { detail: { timestamp: Date.now() } }));
      }
      return true;
    }
    return false;
  }

  public updateGiftStock(giftId: string, delta: number): PointGift | null {
    if (!this.initialized) this.init();
    const gift = this.gifts.find((g) => g.id === giftId);
    if (gift) {
      gift.stock = Math.max(0, (gift.stock || 0) + delta);
      this.saveGifts();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gccps:gifts-updated', { detail: { timestamp: Date.now() } }));
      }
      return gift;
    }
    return null;
  }

  public resetGifts(): PointGift[] {
    if (!this.initialized) this.init();
    this.gifts = JSON.parse(JSON.stringify(DEFAULT_GIFTS));
    this.saveGifts();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gccps:gifts-updated', { detail: { timestamp: Date.now() } }));
    }
    return [...this.gifts];
  }

  public getWishlist(): string[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.WISHLIST);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  public toggleWishlist(giftId: string): boolean {
    const list = this.getWishlist();
    const idx = list.indexOf(giftId);
    let isAdded = false;
    if (idx >= 0) {
      list.splice(idx, 1);
      isAdded = false;
    } else {
      list.push(giftId);
      isAdded = true;
    }
    localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(list));
    return isAdded;
  }

  public recordPrefectCheckIn(
    student: PointStudent,
    location: string,
    shift: string
  ): { success: boolean; checkIn: PrefectCheckIn; newPoints: number } {
    if (!this.initialized) this.init();

    const points = 5;
    const category = '達成指標';
    student.points = (student.points || 0) + points;
    student.rankingScore = (student.rankingScore || 0) + points;
    if (!student.aspectScores) {
      this.getStudentAspectScores(student.id);
    }
    if (student.aspectScores) {
      student.aspectScores[category] = (student.aspectScores[category] || 0) + points;
    }
    this.saveStudents();

    const checkIn: PrefectCheckIn = {
      id: `chk_${Date.now()}`,
      studentId: student.id,
      studentName: student.name,
      class: student.class,
      location,
      shift,
      timestamp: Date.now(),
      dateStr: new Date().toLocaleDateString('zh-HK'),
      pointsAwarded: points,
    };
    this.prefectCheckins.unshift(checkIn);
    this.savePrefectCheckins();

    this.transactions.unshift({
      id: `tx_prefect_${Date.now()}`,
      studentId: student.id,
      studentName: student.name,
      class: student.class,
      number: student.number,
      type: 'prefect',
      points,
      reason: `風紀當值報到 (${location} · ${shift})`,
      category,
      teacherName: '風紀隊長',
      timestamp: Date.now(),
      dateStr: checkIn.dateStr,
    });
    this.saveTransactions();

    return { success: true, checkIn, newPoints: student.points };
  }

  public getPrefectCheckIns(): PrefectCheckIn[] {
    if (!this.initialized) this.init();
    return [...this.prefectCheckins];
  }

  public getStudentLeaderboard(limit = 20, yearFilter?: string): PointStudent[] {
    if (!this.initialized) this.init();
    let filtered = [...this.students];
    if (yearFilter && yearFilter !== 'ALL') {
      if (yearFilter === 'PRIMARY_JUNIOR') {
        filtered = filtered.filter((s) => ['1', '2', '3'].includes(s.class[0]));
      } else if (yearFilter === 'PRIMARY_SENIOR') {
        filtered = filtered.filter((s) => ['4', '5', '6'].includes(s.class[0]));
      } else {
        filtered = filtered.filter((s) => s.year === yearFilter || s.class.startsWith(yearFilter.replace('P.', '')));
      }
    }
    // Sort strictly by merit/rankingScore (the interest system only affects purchasing points)
    return filtered
      .sort((a, b) => {
        const scoreA = this.calculateMeritScore(a);
        const scoreB = this.calculateMeritScore(b);
        return scoreB - scoreA;
      })
      .slice(0, limit);
  }

  public getClassLeaderboard(): { className: string; totalPoints: number; studentCount: number; avgPoints: number }[] {
    if (!this.initialized) this.init();
    const classMap: Record<string, { total: number; count: number }> = {};

    this.students.forEach((s) => {
      if (!s.class || s.class === 'TEST') return;
      if (!classMap[s.class]) {
        classMap[s.class] = { total: 0, count: 0 };
      }
      classMap[s.class].total += this.calculateMeritScore(s);
      classMap[s.class].count += 1;
    });

    return Object.entries(classMap)
      .map(([className, data]) => ({
        className,
        totalPoints: data.total,
        studentCount: data.count,
        avgPoints: data.count > 0 ? Math.round((data.total / data.count) * 10) / 10 : 0,
      }))
      .sort((a, b) => b.totalPoints - a.totalPoints);
  }

  public redeemGift(studentId: string, giftId: string): { student: PointStudent; gift: PointGift; tx: PointTransaction } {
    if (!this.initialized) this.init();
    const student = this.students.find((s) => s.id === studentId);
    const gift = this.gifts.find((g) => g.id === giftId);

    if (!student) throw new Error('找不到該學生資料');
    if (!gift) throw new Error('找不到該禮品規格');
    if (gift.stock <= 0) throw new Error('該禮品庫存已被搶光囉！');
    if (student.points < gift.cost) {
      throw new Error(`可用積點不足，還差 ${gift.cost - student.points} 點`);
    }

    student.points -= gift.cost;
    student.redeemed = (student.redeemed || 0) + gift.cost;
    gift.stock = Math.max(0, gift.stock - 1);

    this.saveStudents();
    this.saveGifts();

    const tx: PointTransaction = {
      id: `tx_redeem_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      studentId: student.id,
      studentName: student.name,
      class: student.class,
      number: student.number,
      type: 'redeem',
      category: '獎勵換領',
      points: -gift.cost,
      reason: `自助換領禮物：${gift.name}`,
      teacherName: 'Kiosk 自助終端',
      timestamp: Date.now(),
      dateStr: new Date().toLocaleDateString('zh-HK'),
    };

    this.transactions.unshift(tx);
    this.saveTransactions();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('gccps:points-updated', {
          detail: { studentId, timestamp: Date.now() },
        })
      );
      window.dispatchEvent(
        new CustomEvent('gccps:transactions-updated', {
          detail: { studentId, timestamp: Date.now() },
        })
      );
    }

    return { student, gift, tx };
  }

  public deductPoints(
    studentId: string,
    points: number,
    reason?: string
  ): { student: PointStudent; tx: PointTransaction } {
    if (!this.initialized) this.init();
    const student = this.students.find((s) => s.id === studentId);
    if (!student) throw new Error('找不到該學生資料');
    if (student.points < points) {
      throw new Error(`可用積點不足，目前僅有 ${student.points} 點`);
    }

    student.points -= points;
    student.redeemed = (student.redeemed || 0) + points;

    this.saveStudents();

    const tx: PointTransaction = {
      id: `tx_deduct_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      studentId: student.id,
      studentName: student.name,
      class: student.class,
      number: student.number,
      type: 'redeem',
      category: '超市扣點',
      points: -points,
      reason: reason || 'Kiosk 超市收銀扣點購買',
      teacherName: 'Kiosk 收銀站',
      timestamp: Date.now(),
      dateStr: new Date().toLocaleDateString('zh-HK'),
    };

    this.transactions.unshift(tx);
    this.saveTransactions();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('gccps:points-updated', {
          detail: { studentId, timestamp: Date.now() },
        })
      );
      window.dispatchEvent(
        new CustomEvent('gccps:transactions-updated', {
          detail: { studentId, timestamp: Date.now() },
        })
      );
    }

    return { student, tx };
  }
}

export const pointsDbService = new PointsDatabaseService();
