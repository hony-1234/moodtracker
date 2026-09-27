import { doc, getDoc, Firestore } from 'firebase/firestore';
import { getDefaultPass } from './dateHelpers';

/**
 * Utility for hashing passwords securely on the client side using the
 * browser's native standard Web Crypto API.
 */
export async function sha256(message: string): Promise<string> {
  const cryptoObj = typeof crypto !== 'undefined' ? crypto : (globalThis as any).crypto;
  if (!cryptoObj || !cryptoObj.subtle) {
    return '';
  }
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await cryptoObj.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export interface VerifyPasswordResult {
  success: boolean;
  error?: string;
}

/**
 * Validates a class teacher password (used for Teacher Terminal & 初小代登系統).
 * Supports custom hashed/plaintext passwords in Firestore `class_passwords/{class}`
 * with fallback to the standard default rule (e.g. 6A -> 6a6a).
 */
export async function verifyClassTeacherPassword(
  targetClass: string,
  inputPass: string,
  db?: Firestore | null
): Promise<VerifyPasswordResult> {
  const cleanClass = (targetClass || '').trim().toUpperCase();
  const trimmedPass = (inputPass || '').trim();

  if (!cleanClass) {
    return { success: false, error: '請先選擇班別！' };
  }
  if (!trimmedPass) {
    return { success: false, error: `請輸入 ${cleanClass} 班安全密碼！` };
  }

  const defaultPass = getDefaultPass(cleanClass);
  let correctPass = defaultPass;

  if (db) {
    try {
      const docRef = doc(db, 'class_passwords', cleanClass);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data && typeof data.password === 'string' && data.password.trim() !== '') {
          correctPass = data.password.trim();
        }
      }
    } catch (err) {
      console.warn('Error reading class password from Firestore, using default:', err);
    }
  }

  // 1. If stored as sha256 hash
  if (correctPass.startsWith('sha256:')) {
    const inputHash = await sha256(trimmedPass);
    const inputHashLower = await sha256(trimmedPass.toLowerCase());
    if (`sha256:${inputHash}` === correctPass || `sha256:${inputHashLower}` === correctPass) {
      return { success: true };
    }
  } else {
    // Plaintext or direct match (case-insensitive)
    if (trimmedPass.toLowerCase() === correctPass.toLowerCase()) {
      return { success: true };
    }
  }

  // 2. Default password fallback (e.g. 6a -> 6a6a)
  if (trimmedPass.toLowerCase() === defaultPass.toLowerCase()) {
    return { success: true };
  }

  // 3. Fallbacks for GCCPS and TEST
  if (cleanClass === 'GCCPS' && (trimmedPass.toLowerCase() === 'gccpsgccps' || trimmedPass.toLowerCase() === 'gccps')) {
    return { success: true };
  }
  if (cleanClass === 'TEST' && (trimmedPass.toLowerCase() === 'testtest' || trimmedPass.toLowerCase() === 'test')) {
    return { success: true };
  }

  return {
    success: false,
    error: "密碼不正確，請重試。若忘記密碼請聯絡系統管理員。"
  };
}
