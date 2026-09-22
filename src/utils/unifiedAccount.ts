/**
 * GCCPS Unified Account System (單一統一帳號架構)
 * 連結「校園心情加油站」與「天主教善導小學積點系統」
 */

export interface UnifiedAccount {
  role: 'student' | 'teacher' | 'portal' | 'prefect';
  email?: string;
  studentId?: string;
  class?: string;
  number?: number | string;
  chineseName?: string;
  englishName?: string;
  barcode?: string;
  cardId?: string;
  photoUrl?: string;
  source: 'moodtracker' | 'points_system';
  updatedAt: number;
  initialTab?: string;
}

const STORAGE_KEY = 'gccps_unified_account';

/**
 * 取得當前本機儲存之統一帳號
 */
export function getStoredUnifiedAccount(): UnifiedAccount | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UnifiedAccount;
  } catch (err) {
    console.error('Error reading gccps_unified_account:', err);
    return null;
  }
}

/**
 * 更新或儲存統一帳號，並向同源監聽器廣播
 */
export function setStoredUnifiedAccount(account: UnifiedAccount): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(account));
    // 派發自訂事件，讓同頁面組件即時感知
    window.dispatchEvent(new CustomEvent('gccps:unified-account-changed', { detail: account }));
  } catch (err) {
    console.error('Error saving gccps_unified_account:', err);
  }
}

/**
 * 清除當前統一帳號（登出）
 */
export function clearStoredUnifiedAccount(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    const portalAccount: UnifiedAccount = {
      role: 'portal',
      source: 'moodtracker',
      updatedAt: Date.now()
    };
    window.dispatchEvent(new CustomEvent('gccps:unified-account-changed', { detail: portalAccount }));
  } catch (err) {
    console.error('Error clearing gccps_unified_account:', err);
  }
}

/**
 * 根據學生名冊物件與電郵建構統一帳號
 */
export function buildStudentUnifiedAccount(student: {
  class: string;
  number: number | string;
  chineseName: string;
  englishName?: string;
  studentId?: string;
  email?: string;
  barcode?: string;
  cardId?: string;
}, emailFallback?: string): UnifiedAccount {
  const email = student.email || emailFallback || (student.studentId ? `${student.studentId.toLowerCase()}@mail.gccps.edu.hk` : undefined);
  const studentId = student.studentId || (student.email ? student.email.split('@')[0].toLowerCase() : `s_${student.class}_${student.number}`);
  const cardId = student.cardId || undefined;
  const barcode = student.cardId || student.barcode || studentId || '999999';

  return {
    role: 'student',
    email,
    studentId,
    class: student.class,
    number: student.number,
    chineseName: student.chineseName,
    englishName: student.englishName || '',
    barcode,
    cardId,
    source: 'moodtracker',
    updatedAt: Date.now()
  };
}

/**
 * 根據教師身分建構統一帳號
 */
export function buildTeacherUnifiedAccount(email?: string, cls?: string): UnifiedAccount {
  return {
    role: 'teacher',
    email: email || 'teacher@mail.gccps.edu.hk',
    class: cls || 'GCCPS',
    chineseName: email?.includes('hony') ? '測試管理員 (Hony)' : '善導小學校園教師',
    englishName: 'GCCPS Teacher',
    source: 'moodtracker',
    updatedAt: Date.now()
  };
}

/**
 * 根據風紀身分建構統一帳號
 */
export function buildPrefectUnifiedAccount(student?: any): UnifiedAccount {
  return {
    role: 'prefect',
    studentId: student?.studentId || 'prefect_duty',
    class: student?.class || '風紀隊',
    number: student?.number || 1,
    chineseName: student?.chineseName || '善導風紀隊員',
    englishName: student?.englishName || 'Prefect Officer',
    initialTab: 'prefect-duty',
    source: 'moodtracker',
    updatedAt: Date.now()
  };
}
