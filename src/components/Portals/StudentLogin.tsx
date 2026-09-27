import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CheckCircle2, 
  User, 
  LogOut, 
  ArrowRight, 
  Sparkles, 
  GraduationCap, 
  AlertTriangle,
  ClipboardList,
  Home,
  Info,
  Volume2,
  VolumeX,
  FastForward,
  Compass,
  MapPin,
  ChevronDown,
  Laptop,
  Radio,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck
} from 'lucide-react';
import { StudentCardSystemModal } from '../Common/StudentCardSystemModal';
import { auth, db } from '../../firebase/config';
import { verifyClassTeacherPassword } from '../../utils/passwordHashing';
import { 
  loginWithGoogle, 
  logoutUser, 
  formatAuthErrorMessage,
  saveStudentToFirestore,
  fetchStudentByEmailFromFirestore
} from '../../firebase/services';
import { getPublicAssetUrl, getWebpUrl } from '../../utils/assetHelper';
import { getSharedAudioContext } from '../../utils/audioHelper';
import { getActiveCostume, MascotCostume } from '../../utils/mascotCostumes';
import { User as FirebaseUser } from 'firebase/auth';
import { 
  findStudentByGoogleEmail, 
  getStudentsByClass, 
  StudentRecord,
  registerDynamicStudent,
  findStudentByCardId,
  findStudentByBarcode,
  findStudentByClassAndNumber
} from '../../data/studentsRoster';
import { pointsDbService } from '../PointsRewardSystem/data/pointsDbService';
import { 
  UnifiedAccount, 
  buildStudentUnifiedAccount, 
  getStoredUnifiedAccount,
  setStoredUnifiedAccount,
  clearStoredUnifiedAccount
} from '../../utils/unifiedAccount';
import { useDevice } from '../../hooks/useDevice';

interface StudentLoginProps {
  ALL_CLASSES: string[];
  selectedClass: string;
  setSelectedClass: (val: string) => void;
  studentNoInput: string;
  setStudentNoInput: (val: string) => void;
  loginPassword: string;
  setLoginPassword: (val: string) => void;
  rememberMe: boolean;
  setRememberMe: (val: boolean) => void;
  loading: boolean;
  handleStudentLoginSubmit: (e?: FormEvent, overrideClass?: string, overrideStudentNo?: string, overridePassword?: string) => void;
  setViewState: (view: 'LANDING' | 'STUDENT_LOGIN' | 'STUDENT_DASHBOARD' | 'TEACHER_LOGIN' | 'TEACHER_DASHBOARD' | 'TEACHER_P1_3_BATCH' | 'POINTS_REWARD_SYSTEM') => void;
  onOpenChurch?: (tab?: 'student-profile' | 'student-shop') => void;
  onOpenBasketballCourt?: () => void;
  onOpenSchoolBuilding?: () => void;
  onOpenTeacherCreditSystem?: () => void;
  onOpenPrefectCheckin?: () => void;
  onOpenGuidanceDiscipline?: () => void;
  onOpenKioskSystem?: () => void;
  onAccountChange?: (account: UnifiedAccount | null) => void;
  isExploringSchoolMap?: boolean;
  onResetExploringSchoolMap?: () => void;
}

export default function StudentLogin({
  ALL_CLASSES,
  selectedClass,
  setSelectedClass,
  studentNoInput,
  setStudentNoInput,
  rememberMe,
  setRememberMe,
  loading: parentLoading,
  handleStudentLoginSubmit,
  setViewState,
  onOpenChurch,
  onOpenBasketballCourt,
  onOpenSchoolBuilding,
  onOpenTeacherCreditSystem,
  onOpenPrefectCheckin,
  onOpenGuidanceDiscipline,
  onOpenKioskSystem,
  onAccountChange,
  isExploringSchoolMap,
  onResetExploringSchoolMap,
}: StudentLoginProps) {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(auth.currentUser);
  const [matchedStudent, setMatchedStudent] = useState<StudentRecord | null>(() => {
    if (selectedClass && studentNoInput) {
      const s = findStudentByClassAndNumber(selectedClass, studentNoInput);
      if (s) return s;
    }
    const stored = getStoredUnifiedAccount();
    if (stored && stored.role === 'student' && stored.class && stored.number) {
      const s = findStudentByClassAndNumber(stored.class, stored.number);
      if (s) return s;
    }
    return null;
  });
  const [localLoading, setLocalLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showStudentCardModal, setShowStudentCardModal] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Batch grader / 初小全班代登 password protection states
  const [batchPassword, setBatchPassword] = useState('');
  const [showBatchPassword, setShowBatchPassword] = useState(false);
  const [isVerifyingBatch, setIsVerifyingBatch] = useState(false);
  const [batchAuthError, setBatchAuthError] = useState<string | null>(null);

  // Points balance lookup from student_points_db_students or default roster
  const [studentPoints, setStudentPoints] = useState<number | null>(null);

  // Minimizing/collapsing the login dialog so students can choose terminal functions by pressing picture locations directly
  const [isLoginBoxMinimized, setIsLoginBoxMinimized] = useState<boolean>(() => {
    return !!isExploringSchoolMap;
  });

  // When exploring school map from diary, minimize login box to reveal the campus map
  useEffect(() => {
    if (isExploringSchoolMap) {
      setIsLoginBoxMinimized(true);
    } else {
      setIsLoginBoxMinimized(false);
    }
  }, [isExploringSchoolMap]);

  // RFID Scanner Keystroke Buffer & State
  const rfidBufferRef = useRef<string>('');
  const rfidLastTimeRef = useRef<number>(0);
  const [rfidStatusMsg, setRfidStatusMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Listen for RFID/Barcode scanner keystrokes across the page
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

      const now = Date.now();
      // Rapid scanner keystroke check (< 90ms gap between keys)
      if (now - rfidLastTimeRef.current > 90) {
        rfidBufferRef.current = '';
      }
      rfidLastTimeRef.current = now;

      if (e.key === 'Enter') {
        const scannedCode = rfidBufferRef.current.trim();
        rfidBufferRef.current = '';

        if (scannedCode.length >= 3) {
          e.preventDefault();
          if (isInput) {
            (target as HTMLInputElement).blur?.();
          }

          // 1. Look up student by card ID or barcode in studentsRoster
          let student = findStudentByCardId(scannedCode) || findStudentByBarcode(scannedCode);
          if (!student) {
            const pStudent = pointsDbService.findStudentByCardId(scannedCode);
            if (pStudent) {
              student = findStudentByClassAndNumber(pStudent.class, pStudent.studentNum);
            }
          }

          if (student) {
            playSound('chime');
            setRfidStatusMsg({
              text: `🎉 RFID 嗶卡成功！歡迎 ${student.class} 班 ${student.number} 號 ${student.chineseName} 同學進入校園心靈地圖`,
              type: 'success'
            });

            setMatchedStudent(student);
            setSelectedClass(student.class);
            setStudentNoInput(String(student.number));

            const acc = buildStudentUnifiedAccount(student);
            setStoredUnifiedAccount(acc);
            onAccountChange?.(acc);

            // Persist session to local storage
            localStorage.setItem('student_token_session', JSON.stringify({ 
              cls: student.class, 
              view: 'STUDENT_DASHBOARD', 
              studentNo: String(student.number),
              email: student.email || ''
            }));

            // Direct jump to 今日心情日記!
            playSound('chime');
            handleStudentLoginSubmit(undefined, student.class, String(student.number));
            return;
          } else {
            playSound('pop');
            setRfidStatusMsg({
              text: `⚠️ 未識別的學生卡號 [${scannedCode}]，請向老師查詢或使用 Google 登入。`,
              type: 'error'
            });
            setTimeout(() => setRfidStatusMsg(null), 4000);
          }
        }
      } else if (e.key.length === 1) {
        rfidBufferRef.current += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onAccountChange, setSelectedClass, setStudentNoInput]);


  useEffect(() => {
    if (matchedStudent) {
      try {
        const raw = localStorage.getItem('student_points_db_students');
        if (raw) {
          const list = JSON.parse(raw);
          if (Array.isArray(list)) {
            const found = list.find((s: any) => 
              (matchedStudent.email && s.email && s.email.toLowerCase() === matchedStudent.email.toLowerCase()) ||
              (s.class === matchedStudent.class && parseInt(s.number, 10) === parseInt(matchedStudent.number, 10))
            );
            if (found && typeof found.points === 'number') {
              setStudentPoints(found.points);
              return;
            }
          }
        }
      } catch (e) {}
      if (typeof (matchedStudent as any).points === 'number') {
        setStudentPoints((matchedStudent as any).points);
      } else {
        setStudentPoints(null);
      }
    } else {
      setStudentPoints(null);
    }
  }, [matchedStudent, selectedClass, studentNoInput]);

  // Dynamic self-registration form state for new students
  const [newClass, setNewClass] = useState<string>('');
  const [newNumber, setNewNumber] = useState<string>('');
  const [newChineseName, setNewChineseName] = useState<string>('');
  const [newEnglishName, setNewEnglishName] = useState<string>('');
  const [isSubmittingNewStudent, setIsSubmittingNewStudent] = useState<boolean>(false);


  // Mascot dynamic costume
  const [currentCostume, setCurrentCostume] = useState<MascotCostume>(() => getActiveCostume());

  useEffect(() => {
    const handleCostume = (e: Event) => {
      const customEvent = e as CustomEvent<MascotCostume>;
      if (customEvent.detail) setCurrentCostume(customEvent.detail);
    };
    window.addEventListener('gccps:costume-changed', handleCostume);
    return () => window.removeEventListener('gccps:costume-changed', handleCostume);
  }, []);

  // Transition Animation Phases:
  // 1. 'GATE_OPENING': School main gate doors swing open outward with sunshine rays
  // 2. 'ENTERING_CAMPUS': Camera rushes forward along the cobblestone path into the campus
  // 3. 'MAP_VIEW': Camera lands and zooms onto the cartoon school map (the login page)
  const [phase, setPhase] = useState<'GATE_OPENING' | 'ENTERING_CAMPUS' | 'MAP_VIEW'>(() => {
    if (isExploringSchoolMap) return 'MAP_VIEW';
    return 'GATE_OPENING';
  });
  const [gateDoorOpen, setGateDoorOpen] = useState(() => {
    if (isExploringSchoolMap) return true;
    return false;
  });

  // Mode Selection on the Map: 'STUDENT_LOGIN' vs 'TEACHER_INSERT'
  const [activeOption, setActiveOption] = useState<'STUDENT_LOGIN' | 'TEACHER_INSERT'>('STUDENT_LOGIN');

  // Web Audio Synthesizer for rich cartoon sound effects
  const playSound = (type: 'gate' | 'enter' | 'pop' | 'chime' | 'error') => {
    if (!soundEnabled) return;
    try {
      const ctx = getSharedAudioContext();
      if (!ctx) return;

      if (type === 'error') {
        [220, 196].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.12);
          gain.gain.setValueAtTime(0.12, ctx.currentTime + idx * 0.12);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.12 + 0.2);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + idx * 0.12);
          osc.stop(ctx.currentTime + idx * 0.12 + 0.2);
        });
      } else if (type === 'gate') {
        // Grand warm welcoming chord arpeggio
        [392, 523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.1);
          gain.gain.setValueAtTime(0.18, ctx.currentTime + idx * 0.1);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.1 + 0.85);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + idx * 0.1);
          osc.stop(ctx.currentTime + idx * 0.1 + 0.85);
        });
      } else if (type === 'enter') {
        // Light uplifting chime chord
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.08);
          gain.gain.setValueAtTime(0.14, ctx.currentTime + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.08 + 0.6);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + idx * 0.08);
          osc.stop(ctx.currentTime + idx * 0.08 + 0.6);
        });
      } else if (type === 'pop') {
        // Playful bubble sound
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.08);
      } else if (type === 'chime') {
        // Sweet magical sparkles
        [659.25, 830.61, 987.77, 1318.51].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.09);
          gain.gain.setValueAtTime(0.15, ctx.currentTime + idx * 0.09);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.09 + 0.5);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + idx * 0.09);
          osc.stop(ctx.currentTime + idx * 0.09 + 0.5);
        });
      }
    } catch {
      // Audio blocked or unavailable
    }
  };

  const handleOpenSchoolBuilding = (e?: React.MouseEvent | FormEvent) => {
    if (e && e.preventDefault) e.preventDefault();
    playSound('chime');
    if (matchedStudent) {
      handleStudentLoginSubmit(undefined, matchedStudent.class, String(matchedStudent.number));
    } else if (selectedClass && studentNoInput) {
      handleStudentLoginSubmit(undefined, selectedClass, studentNoInput);
    } else if (onOpenSchoolBuilding) {
      onOpenSchoolBuilding();
    } else {
      setIsLoginBoxMinimized(false);
      setActiveOption('STUDENT_LOGIN');
      setAuthError('🔒 請先感應學生證或使用學校帳號登入，即可進入今日心情日記！');
    }
  };

  const handleOpenChurch = (tab: 'student-profile' | 'student-shop' = 'student-profile') => {
    playSound('chime');
    // Security Guard: Checking personal scores requires student login
    if (tab === 'student-profile' && !currentUser && !matchedStudent) {
      setIsLoginBoxMinimized(false);
      setActiveOption('STUDENT_LOGIN');
      setAuthError('🔒 請先感應學生證或使用學校 Google 帳號登入，即可查詢個人成績與積點！');
      return;
    }
    if (onOpenChurch) {
      onOpenChurch(tab);
    } else {
      setViewState('POINTS_REWARD_SYSTEM');
    }
  };

  const handleOpenBasketballCourt = () => {
    playSound('pop');
    if (onOpenBasketballCourt) {
      onOpenBasketballCourt();
    } else {
      setViewState('POINTS_REWARD_SYSTEM');
    }
  };

  // Run the entrance animation sequence upon mounting
  useEffect(() => {
    if (phase === 'MAP_VIEW') {
      setGateDoorOpen(true);
      return;
    }
    // 1. Open the gate after a short dramatic pause
    const t1 = setTimeout(() => {
      setGateDoorOpen(true);
      playSound('gate');
    }, 150);

    // 2. Camera rushes forward through the open gates
    const t2 = setTimeout(() => {
      setPhase('ENTERING_CAMPUS');
      playSound('enter');
    }, 1300);

    // 3. Zoom down onto the School Map
    const t3 = setTimeout(() => {
      setPhase('MAP_VIEW');
    }, 2200);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  // Quick skip function
  const handleSkipAnimation = () => {
    setGateDoorOpen(true);
    setPhase('MAP_VIEW');
    playSound('pop');
  };

  // Sync auth state and identify student from official GCCPS roster or Firestore
  useEffect(() => {
    const unsub = auth.onAuthStateChanged(async (user) => {
      setCurrentUser(user);
      if (user && user.email) {
        const cleanEmail = user.email.toLowerCase().trim();
        let student = findStudentByGoogleEmail(cleanEmail);
        if (!student) {
          student = await fetchStudentByEmailFromFirestore(cleanEmail);
          if (student) {
            registerDynamicStudent(student);
          }
        }

        if (student) {
          setMatchedStudent(student);
          setSelectedClass(student.class);
          setStudentNoInput(String(student.number));
          // User Directive: The login page always leads directly to 今日心情日記!
          // You can only go to the school map when you press back to map in the corner of 今日心情日記
          if (!isExploringSchoolMap) {
            playSound('chime');
            handleStudentLoginSubmit(undefined, student.class, String(student.number));
            return;
          }
        } else {
          setMatchedStudent(null);
          // Pre-populate name fields if Google user has displayName
          if (user.displayName) {
            const hasChinese = /[\u4e00-\u9fa5]/.test(user.displayName);
            if (hasChinese) {
              setNewChineseName(user.displayName);
            } else {
              setNewEnglishName(user.displayName);
            }
          }
        }
      } else {
        const stored = getStoredUnifiedAccount();
        if (stored && stored.role === 'student' && stored.class && stored.number) {
          const s = findStudentByClassAndNumber(stored.class, stored.number);
          if (s) {
            setMatchedStudent(s);
            setSelectedClass(s.class);
            setStudentNoInput(String(s.number));
            if (!isExploringSchoolMap) {
              playSound('chime');
              handleStudentLoginSubmit(undefined, s.class, String(s.number));
              return;
            }
            return;
          }
        }
        if (selectedClass && studentNoInput) {
          const s = findStudentByClassAndNumber(selectedClass, studentNoInput);
          if (s) {
            setMatchedStudent(s);
            if (!isExploringSchoolMap) {
              playSound('chime');
              handleStudentLoginSubmit(undefined, s.class, String(s.number));
              return;
            }
            return;
          }
        }
        setMatchedStudent(null);
      }
    });
    return () => unsub();
  }, [setSelectedClass, setStudentNoInput, selectedClass, studentNoInput, isExploringSchoolMap, handleStudentLoginSubmit]);

  const handleGoogleSignIn = async () => {
    setLocalLoading(true);
    setAuthError(null);
    playSound('pop');
    try {
      const result = await loginWithGoogle();
      const user = result.user;
      setCurrentUser(user);
      if (user && user.email) {
        const cleanEmail = user.email.toLowerCase().trim();
        const isSchoolEmail = cleanEmail.endsWith('@mail.gccps.edu.hk') || cleanEmail.endsWith('@gccps.edu.hk');
        
        if (!isSchoolEmail) {
          setAuthError(`請使用天主教善導小學專用 Google 帳號 (@mail.gccps.edu.hk) 登入。\n當前帳號：${user.email}`);
          return;
        }

        let student = findStudentByGoogleEmail(cleanEmail);
        if (!student) {
          student = await fetchStudentByEmailFromFirestore(cleanEmail);
          if (student) {
            registerDynamicStudent(student);
          }
        }

        if (student) {
          setMatchedStudent(student);
          setSelectedClass(student.class);
          setStudentNoInput(String(student.number));
          playSound('chime');
          handleStudentLoginSubmit(undefined, student.class, String(student.number));
          return;
        } else {
          setMatchedStudent(null);
          if (user.displayName) {
            const hasChinese = /[\u4e00-\u9fa5]/.test(user.displayName);
            if (hasChinese) {
              setNewChineseName(user.displayName);
            } else {
              setNewEnglishName(user.displayName);
            }
          }
        }
      }
    } catch (err: any) {
      console.error('Student Google Auth Error:', err);
      setAuthError(formatAuthErrorMessage(err));
    } finally {
      setLocalLoading(false);
    }
  };

  const handleCreateStudentProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser || !currentUser.email) return;

    const cleanEmail = currentUser.email.toLowerCase().trim();
    const isSchool = cleanEmail.endsWith('@mail.gccps.edu.hk') || cleanEmail.endsWith('@gccps.edu.hk');
    if (!isSchool) {
      alert("請使用天主教善導小學官方 Google 帳號 (@mail.gccps.edu.hk)！");
      return;
    }

    const cls = newClass.toUpperCase().trim();
    const num = parseInt(newNumber.trim(), 10);
    const chName = newChineseName.trim();
    const enName = newEnglishName.trim() || currentUser.displayName || chName;

    if (!cls) {
      alert("請選擇班別！");
      return;
    }
    if (isNaN(num) || num <= 0 || num > 50) {
      alert("請輸入有效的班內座號（1-50）！");
      return;
    }
    if (!chName) {
      alert("請輸入學生中文姓名！");
      return;
    }

    setIsSubmittingNewStudent(true);
    playSound('pop');

    try {
      // Check if studentId format exists in email (e.g. s261055@mail.gccps.edu.hk)
      const emailPrefix = cleanEmail.split('@')[0];
      const studentId = /^s\d+$/i.test(emailPrefix) ? emailPrefix.toLowerCase() : '';

      const studentRecord: StudentRecord = {
        class: cls,
        number: num,
        chineseName: chName,
        englishName: enName,
        studentId: studentId,
        email: cleanEmail
      };

      // 1. Save directly into Firestore 'students' collection
      await saveStudentToFirestore(studentRecord);

      // 2. Register dynamically in memory
      registerDynamicStudent(studentRecord);

      // 3. Update local component state
      setMatchedStudent(studentRecord);
      setSelectedClass(cls);
      setStudentNoInput(String(num));

      playSound('chime');

      // 4. Smoothly log student into dashboard
      handleStudentLoginSubmit(undefined, cls, String(num));
    } catch (err: any) {
      console.error("Failed to create student account:", err);
      alert("建立學生檔案失敗，請重試：" + (err.message || err));
    } finally {
      setIsSubmittingNewStudent(false);
    }
  };

  const handleSwitchAccount = async () => {
    setLocalLoading(true);
    playSound('pop');
    try {
      if (currentUser) {
        await logoutUser();
      }
      setCurrentUser(null);
      setMatchedStudent(null);
      setSelectedClass('');
      setStudentNoInput('');
      setStudentPoints(null);
      setNewClass('');
      setNewNumber('');
      setNewChineseName('');
      setNewEnglishName('');
      setAuthError(null);
      clearStoredUnifiedAccount();
      onAccountChange?.(null);
      onResetExploringSchoolMap?.();
      setIsLoginBoxMinimized(false);
    } catch (err: any) {
      console.error('Logout error:', err);
    } finally {
      setLocalLoading(false);
    }
  };


  const handleEnterTeacherBatch = async (e: FormEvent) => {
    e.preventDefault();
    setBatchAuthError(null);
    if (!selectedClass) {
      setBatchAuthError("請先選擇要代登分的班別！");
      return;
    }
    if (!batchPassword.trim()) {
      setBatchAuthError(`請輸入 ${selectedClass} 班安全密碼！`);
      return;
    }

    setIsVerifyingBatch(true);
    try {
      const verifyResult = await verifyClassTeacherPassword(selectedClass, batchPassword, db);
      if (!verifyResult.success) {
        playSound('error');
        setBatchAuthError(verifyResult.error || "密碼不正確，請重試！");
        setIsVerifyingBatch(false);
        return;
      }

      playSound('pop');
      setStudentNoInput(''); // Empty seat number signals batch grader mode
      handleStudentLoginSubmit(e, selectedClass, '', batchPassword);
      setBatchPassword('');
    } catch (err: any) {
      console.error("Batch verify error:", err);
      setBatchAuthError("驗證密碼時發生錯誤，請稍後重試。");
    } finally {
      setIsVerifyingBatch(false);
    }
  };

  const isSchoolEmail = !!(
    currentUser?.email && (
      currentUser.email.toLowerCase().trim().endsWith('@mail.gccps.edu.hk') ||
      currentUser.email.toLowerCase().trim().endsWith('@gccps.edu.hk')
    )
  );

  const loading = parentLoading || localLoading;
  const classStudents = selectedClass ? getStudentsByClass(selectedClass) : [];

  // Device & responsive metrics
  const {
    deviceType,
    isMobile,
    isTablet,
    isDesktop,
    isPortrait,
    isLandscape,
    width: windowWidth,
    height: windowHeight,
    uiScale
  } = useDevice();

  // Calculate cover geometry for the 16:9 gate scene (native ratio: 1.777)
  const gateImgAspect = 16 / 9;
  const screenAspect = (windowWidth || 1440) / (windowHeight || 900);
  let gateStageW: number;
  let gateStageH: number;
  if (screenAspect > gateImgAspect) {
    gateStageW = windowWidth;
    gateStageH = windowWidth / gateImgAspect;
  } else {
    gateStageH = windowHeight;
    gateStageW = windowHeight * gateImgAspect;
  }

  return (
    <div className="fixed inset-0 z-40 overflow-hidden select-none bg-sky-100 flex items-center justify-center font-sans">

      {/* ========================================================================= */}
      {/* PHASE 1 & 2: SCHOOL GATE OPENING & CAMPUS ENTRANCE TRANSITION            */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {phase !== 'MAP_VIEW' && (
          <motion.div
            key="gate-sequence"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: 'easeInOut' }}
            className="absolute inset-0 z-50 overflow-hidden bg-sky-200"
            style={{ perspective: 1200 }}
          >
            {/* Centered Device-Adaptive Gate Stage Container */}
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              style={{
                width: gateStageW,
                height: gateStageH,
                perspective: 1200
              }}
            >
              {/* Background view behind the gate: sunlit campus walkway */}
              <motion.div 
                className="absolute inset-0 transform-gpu"
                animate={phase === 'ENTERING_CAMPUS' ? { scale: 2.2, opacity: 0.3 } : { scale: 1, opacity: 1 }}
                transition={{ duration: 1.1, ease: 'easeIn' }}
              >
                <picture>
                  <source srcSet={getWebpUrl('/學校圖檔/school_main_gate.png')} type="image/webp" />
                  <img
                    src={getPublicAssetUrl('/學校圖檔/school_main_gate.png')}
                    alt="天主教善導小學校門"
                    decoding="async"
                    loading="eager"
                    className="w-full h-full object-cover object-center"
                  />
                </picture>
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-amber-100/10 pointer-events-none" />
              </motion.div>

              {/* Left Gate Door - 3D swinging outward open */}
              <motion.div
                className="absolute top-0 bottom-0 left-[21.5%] w-[28.5%] z-20 pointer-events-none origin-left transform-gpu will-change-transform"
                animate={gateDoorOpen ? { rotateY: -80, opacity: 0.15 } : { rotateY: 0, opacity: 1 }}
                transition={{ duration: 1.2, ease: [0.25, 1, 0.5, 1] }}
                style={{
                  backgroundImage: `url(${getWebpUrl('/學校圖檔/school_main_gate.png')})`,
                  backgroundPosition: '21.5% center',
                  backgroundSize: `${100 / 0.285}% 100%`,
                  backgroundRepeat: 'no-repeat',
                  transformStyle: 'preserve-3d',
                  boxShadow: gateDoorOpen ? 'none' : 'inset -10px 0 20px rgba(0,0,0,0.3)'
                }}
              />

              {/* Right Gate Door - 3D swinging outward open */}
              <motion.div
                className="absolute top-0 bottom-0 right-[21.5%] w-[28.5%] z-20 pointer-events-none origin-right transform-gpu will-change-transform"
                animate={gateDoorOpen ? { rotateY: 80, opacity: 0.15 } : { rotateY: 0, opacity: 1 }}
                transition={{ duration: 1.2, ease: [0.25, 1, 0.5, 1] }}
                style={{
                  backgroundImage: `url(${getWebpUrl('/學校圖檔/school_main_gate.png')})`,
                  backgroundPosition: '78.5% center',
                  backgroundSize: `${100 / 0.285}% 100%`,
                  backgroundRepeat: 'no-repeat',
                  transformStyle: 'preserve-3d',
                  boxShadow: gateDoorOpen ? 'none' : 'inset 10px 0 20px rgba(0,0,0,0.3)'
                }}
              />
            </div>

            {/* Burst of morning sunlight rays as gates open */}
            <AnimatePresence>
              {gateDoorOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: [0, 0.9, 0.4], scale: [0.6, 1.8, 2.2] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.2, ease: 'easeOut' }}
                  className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center transform-gpu"
                >
                  <div className="w-[80vw] h-[80vh] bg-gradient-to-r from-amber-200/60 via-yellow-100/90 to-amber-200/60 rounded-full blur-3xl" />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Welcoming Banner as gates open */}
            <AnimatePresence>
              {gateDoorOpen && (
                <motion.div
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: 0.2, duration: 0.5 }}
                  className="absolute bottom-8 sm:bottom-12 md:bottom-14 left-1/2 -translate-x-1/2 z-40 pointer-events-none px-4 max-w-full transform-gpu"
                >
                  <div className="bg-white/95 backdrop-blur-md px-4 py-2 sm:px-7 sm:py-3 rounded-full shadow-2xl border-2 sm:border-3 border-amber-400 text-amber-950 font-black text-xs sm:text-base md:text-xl flex items-center gap-2 sm:gap-2.5 whitespace-nowrap">
                    <Sparkles className="w-4 h-4 sm:w-6 sm:h-6 text-amber-500 animate-spin" />
                    <span>歡迎進入天主教善導小學校園 🌟</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Skip Button during Gate Transition */}
            <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-40">
              <button
                type="button"
                onClick={handleSkipAnimation}
                className="flex items-center gap-1.5 bg-black/50 hover:bg-black/75 text-white text-xs font-bold px-3 py-1.5 rounded-full backdrop-blur-md transition-all cursor-pointer border border-white/20 shadow-md"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span>跳過動畫</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* PHASE 3: THE CARTOON SCHOOL MAP (LOGIN INTERFACE)                        */}
      {/* ========================================================================= */}
      <motion.div
        key="school-map-container"
        initial={{ scale: 1.15, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="relative w-full h-full flex flex-col justify-between overflow-hidden"
      >
        {/* Full-Screen Cartoon Campus Map Backdrop */}
        <div className="absolute inset-0 z-0">
          <picture>
            <source srcSet={getWebpUrl('/學校圖檔/school_cartoon_map.png')} type="image/webp" />
            <img
              src={getPublicAssetUrl('/學校圖檔/school_cartoon_map.png')}
              alt="天主教善導小學校園探索地圖"
              decoding="async"
              loading="eager"
              className="w-full h-full object-cover object-center filter saturate-[1.08] contrast-[1.02]"
            />
          </picture>
          {/* Subtle parchment vignette overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-amber-900/15 via-transparent to-amber-950/10 pointer-events-none" />
          <div className="absolute inset-0 bg-amber-100/10 mix-blend-overlay pointer-events-none" />
        </div>

        {/* Ambient Drifting Clouds over the Map */}
        <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
          <motion.div
            animate={{ x: ['-20%', '115%'] }}
            transition={{ duration: 55, repeat: Infinity, ease: 'linear' }}
            className="absolute top-4 left-0 opacity-70 transform-gpu will-change-transform"
          >
            <div className="w-48 h-14 bg-white/80 rounded-full blur-[2px]" />
          </motion.div>
          <motion.div
            animate={{ x: ['-10%', '120%'] }}
            transition={{ duration: 70, repeat: Infinity, ease: 'linear', delay: 10 }}
            className="absolute top-12 left-0 opacity-60 transform-gpu will-change-transform"
          >
            <div className="w-64 h-16 bg-white/70 rounded-full blur-[3px]" />
          </motion.div>
        </div>

        {/* Interactive Map Landmark Pins & Building Hotspots directly on the Picture */}
        {isMobile ? (
          <div className={`absolute inset-0 z-20 transition-all duration-300 pointer-events-none ${
            !isLoginBoxMinimized ? 'opacity-35 select-none grayscale-[0.2]' : 'opacity-100'
          }`}>
            {/* Top Hotspot: Main Academic Building */}
            <motion.div
              whileHover={isLoginBoxMinimized ? { scale: 1.05 } : {}}
              whileTap={isLoginBoxMinimized ? { scale: 0.95 } : {}}
              onClick={isLoginBoxMinimized ? handleOpenSchoolBuilding : undefined}
              className={`absolute top-[10%] left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full shadow-lg border-2 border-emerald-500 text-xs font-black text-emerald-950 transition-all ${
                isLoginBoxMinimized ? 'pointer-events-auto active:scale-95 cursor-pointer' : 'pointer-events-none cursor-not-allowed opacity-60'
              }`}
              title={isLoginBoxMinimized ? "進入主教學樓：記錄今日心情與評語" : "登入完成後即可進入主教學樓"}
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>🏫 主教學樓</span>
            </motion.div>

            {/* Bottom Left Hotspot: Basketball Court */}
            <motion.div
              whileHover={isLoginBoxMinimized ? { scale: 1.05 } : {}}
              whileTap={isLoginBoxMinimized ? { scale: 0.95 } : {}}
              onClick={isLoginBoxMinimized ? handleOpenBasketballCourt : undefined}
              className={`absolute bottom-[20%] left-3 flex items-center gap-1.5 bg-white/95 backdrop-blur-md px-2.5 py-1.5 rounded-full shadow-lg border-2 border-indigo-500 text-xs font-black text-indigo-950 transition-all ${
                isLoginBoxMinimized ? 'pointer-events-auto active:scale-95 cursor-pointer' : 'pointer-events-none cursor-not-allowed opacity-60'
              }`}
              title={isLoginBoxMinimized ? "進入活力球場：查看各領域榮譽龍虎榜" : "登入完成後即可進入活力球場"}
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
              </span>
              <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>🏀 活力球場</span>
            </motion.div>

            {/* Bottom Right Hotspot: Church */}
            <motion.div
              whileHover={isLoginBoxMinimized ? { scale: 1.05 } : {}}
              whileTap={isLoginBoxMinimized ? { scale: 0.95 } : {}}
              onClick={isLoginBoxMinimized ? () => handleOpenChurch('student-profile') : undefined}
              className={`absolute bottom-[20%] right-3 flex items-center gap-1.5 bg-white/95 backdrop-blur-md px-2.5 py-1.5 rounded-full shadow-lg border-2 border-amber-500 text-xs font-black text-amber-950 transition-all ${
                isLoginBoxMinimized ? 'pointer-events-auto active:scale-95 cursor-pointer' : 'pointer-events-none cursor-not-allowed opacity-60'
              }`}
              title={isLoginBoxMinimized ? "進入聖堂：學生自助終端 (個人成績 & 禮品展館)" : "登入完成後即可進入聖堂"}
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
              </span>
              <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>⛪ 聖堂 · 自助終端</span>
            </motion.div>
          </div>
        ) : (
          <div className={`absolute inset-0 z-20 transition-all duration-300 pointer-events-none ${
            !isLoginBoxMinimized ? 'opacity-35 select-none grayscale-[0.2]' : 'opacity-100'
          }`}>
            {/* HOTSPOT 1: MAIN ACADEMIC BUILDING (School Building) */}
            <div
              onClick={isLoginBoxMinimized ? handleOpenSchoolBuilding : undefined}
              className={`absolute top-[7%] left-[36%] w-[42%] h-[48%] rounded-3xl group transition-all ${
                isLoginBoxMinimized ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none cursor-not-allowed'
              }`}
              title={isLoginBoxMinimized ? "點擊主教學樓：進入每日心情花園，記錄心情與班導師評語" : "登入完成後即可點選主教學樓"}
            >
              <div className="w-full h-full rounded-3xl border-2 border-dashed border-emerald-400/0 group-hover:border-emerald-500/80 group-hover:bg-emerald-400/10 group-hover:shadow-[0_0_35px_rgba(16,185,129,0.3)] transition-all flex items-start justify-center pt-3">
                <motion.div
                  whileHover={isLoginBoxMinimized ? { scale: 1.08 } : {}}
                  whileTap={isLoginBoxMinimized ? { scale: 0.95 } : {}}
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                  className={`flex items-center gap-2 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-2xl shadow-xl border-2 border-emerald-500 text-xs font-black text-emerald-950 transition-all ${
                    isLoginBoxMinimized ? 'pointer-events-auto group-hover:bg-emerald-50 group-hover:shadow-2xl' : 'pointer-events-none opacity-60'
                  }`}
                >
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0 group-hover:scale-110 transition-transform" />
                  <span className="leading-tight">🏫 主教學樓 · 心情花園</span>
                </motion.div>
              </div>
            </div>

            {/* HOTSPOT 2: CHAPEL OF ST. LAWRENCE (Church - Student Terminal) */}
            <div
              className={`absolute top-[44%] right-[11%] w-[25%] h-[35%] rounded-3xl group transition-all ${
                isLoginBoxMinimized ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none cursor-not-allowed'
              }`}
              title={isLoginBoxMinimized ? "點擊聖堂：學生自助終端，查詢個人成績與精彩禮品展館" : "登入完成後即可點選聖堂"}
              onClick={isLoginBoxMinimized ? () => handleOpenChurch('student-profile') : undefined}
            >
              <div className="w-full h-full rounded-3xl border-2 border-dashed border-amber-400/0 group-hover:border-amber-500/80 group-hover:bg-amber-400/10 group-hover:shadow-[0_0_35px_rgba(245,158,11,0.3)] transition-all flex items-start justify-center pt-1">
                <motion.div
                  whileHover={isLoginBoxMinimized ? { scale: 1.08 } : {}}
                  whileTap={isLoginBoxMinimized ? { scale: 0.95 } : {}}
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
                  className={`flex items-center gap-2 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-2xl shadow-xl border-2 border-amber-500 text-xs font-black text-amber-950 transition-all ${
                    isLoginBoxMinimized ? 'pointer-events-auto group-hover:bg-amber-50/90 group-hover:shadow-2xl' : 'pointer-events-none opacity-60'
                  }`}
                >
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
                  </span>
                  <MapPin className="w-4 h-4 text-amber-600 shrink-0 group-hover:scale-110 transition-transform" />
                  <span className="leading-tight">⛪ 聖堂 · 自助終端</span>
                </motion.div>
              </div>
            </div>

            {/* HOTSPOT 3: SPORTS PLAYGROUND (Basketball Yard - Leaderboard) */}
            <div
              onClick={isLoginBoxMinimized ? handleOpenBasketballCourt : undefined}
              className={`absolute top-[35%] left-[8%] w-[34%] h-[40%] rounded-3xl group transition-all ${
                isLoginBoxMinimized ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none cursor-not-allowed'
              }`}
              title={isLoginBoxMinimized ? "點擊活力球場：榮譽龍虎榜，查看全校各領域排行榜" : "登入完成後即可點選活力球場"}
            >
              <div className="w-full h-full rounded-3xl border-2 border-dashed border-indigo-400/0 group-hover:border-indigo-500/80 group-hover:bg-indigo-400/10 group-hover:shadow-[0_0_35px_rgba(99,102,241,0.3)] transition-all flex items-center justify-center">
                <motion.div
                  whileHover={isLoginBoxMinimized ? { scale: 1.08 } : {}}
                  whileTap={isLoginBoxMinimized ? { scale: 0.95 } : {}}
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }}
                  className={`flex items-center gap-2 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-2xl shadow-xl border-2 border-indigo-500 text-xs font-black text-indigo-950 transition-all ${
                    isLoginBoxMinimized ? 'pointer-events-auto group-hover:bg-indigo-50 group-hover:shadow-2xl' : 'pointer-events-none opacity-60'
                  }`}
                >
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-500"></span>
                  </span>
                  <MapPin className="w-4 h-4 text-indigo-600 shrink-0 group-hover:scale-110 transition-transform" />
                  <span className="leading-tight">🏀 活力球場 · 龍虎榜</span>
                </motion.div>
              </div>
            </div>
          </div>
        )}

        {/* TOP NAVBAR / SCHOOL CREST & CONTROLS */}
        <header className="relative z-30 px-3 sm:px-6 md:px-8 py-2.5 sm:py-3.5 flex items-center justify-between pointer-events-auto">
          {/* School Badge & Map Title */}
          <div className="flex items-center gap-2 sm:gap-3 bg-white/90 backdrop-blur-md px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-2xl shadow-md border-2 border-amber-200">
            <img
              src={getPublicAssetUrl('/學校圖檔/學校logo/school_logo.png')}
              alt="天主教善導小學校徽"
              className="w-7 h-7 sm:w-9 sm:h-9 object-contain drop-shadow"
            />
            <div>
              <div className="flex items-center gap-1 sm:gap-1.5">
                <Compass className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
                <h1 className="text-xs sm:text-sm md:text-base font-black text-slate-800 tracking-tight whitespace-nowrap">
                  善導校園心靈地圖
                </h1>
              </div>
              <p className="text-[9px] sm:text-[10px] md:text-[11px] font-bold text-emerald-700 whitespace-nowrap">
                天主教善導小學 · 學生空間
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2">

            {/* Audio Toggle */}
            <button
              type="button"
              onClick={() => {
                setSoundEnabled(!soundEnabled);
                playSound('pop');
              }}
              className="bg-white/90 hover:bg-white text-slate-700 p-2 sm:p-2.5 rounded-full shadow-md border border-amber-200 transition-all hover:scale-105 active:scale-95 cursor-pointer"
              title={soundEnabled ? '音效已開啟' : '音效已關閉'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>

            {/* Info / Help Popover Modal */}
            <button
              type="button"
              onClick={() => {
                setShowInfoModal(true);
                playSound('pop');
              }}
              className="bg-white/90 hover:bg-white text-slate-700 p-2 sm:p-2.5 rounded-full shadow-md border border-amber-200 transition-all hover:scale-105 active:scale-95 cursor-pointer"
              title="登入說明"
            >
              <Info className="w-4 h-4 text-indigo-600" />
            </button>

            {/* Back to School Gate (Landing) */}
            <button
              type="button"
              onClick={() => {
                playSound('pop');
                onResetExploringSchoolMap?.();
                setViewState('LANDING');
              }}
              data-role="back-to-landing-btn"
              className="flex items-center gap-1 sm:gap-1.5 bg-white/95 hover:bg-white text-slate-800 hover:text-emerald-700 font-black px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-2xl shadow-md border-2 border-emerald-300 transition-all hover:scale-105 active:scale-95 text-xs sm:text-sm cursor-pointer whitespace-nowrap"
            >
              <Home className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600" />
              <span>{isMobile ? '校門' : '返回校門'}</span>
            </button>
          </div>
        </header>

        {/* ========================================================================= */}
        {/* CENTER STAGE: SIMPLISTIC CARTOON MAP LOGIN HUB                            */}
        {/* ========================================================================= */}
        <main className="relative z-25 flex-1 flex flex-col items-center justify-start p-2.5 sm:p-4 pointer-events-none">
          {/* FLOATING RFID SCAN NOTIFICATION ON THE MAP */}
          <AnimatePresence>
            {rfidStatusMsg && isLoginBoxMinimized && (
              <motion.div
                initial={{ y: -20, opacity: 0, scale: 0.95 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: -20, opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3 }}
                className={`pointer-events-auto z-40 max-w-lg mx-auto mb-2 px-4 py-2.5 rounded-2xl shadow-xl border-2 flex items-center justify-center gap-2 text-xs sm:text-sm font-black ${
                  rfidStatusMsg.type === 'success'
                    ? 'bg-emerald-600 text-white border-emerald-300'
                    : 'bg-red-600 text-white border-red-300'
                }`}
              >
                <span className="text-base">{rfidStatusMsg.type === 'success' ? '💳' : '⚠️'}</span>
                <span>{rfidStatusMsg.text}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* FLOATING STUDENT ISLAND / STATUS BAR (When Login Box is Minimized) */}
          {isLoginBoxMinimized && (
            <motion.div
              initial={{ y: -20, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="pointer-events-auto w-full max-w-4xl mx-auto mt-1 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border-2 border-amber-300 p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2.5"
            >
              {matchedStudent ? (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-sm overflow-hidden">
                      {currentUser?.photoURL ? (
                        <img src={currentUser.photoURL} alt="Student" className="w-full h-full object-cover" />
                      ) : matchedStudent.class === 'VISITOR' ? (
                        <span className="text-base">👀</span>
                      ) : (
                        <User className="w-5 h-5" />
                      )}
                    </div>
                    <div className="truncate">
                      <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-slate-800">
                        <span>🎒 {matchedStudent.class === 'VISITOR' ? '訪客嘉賓 (尊貴訪客)' : `${matchedStudent.class} 班 ${matchedStudent.number} 號 ${matchedStudent.chineseName}`}</span>
                        {matchedStudent.class === 'VISITOR' && (
                          <span className="bg-emerald-100 text-emerald-900 border border-emerald-300 text-[10px] font-black px-1.5 py-0.5 rounded-full">
                            訪客參觀
                          </span>
                        )}
                        {studentPoints !== null && (
                          <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-black px-2 py-0.5 rounded-full shadow-2xs">
                            ⭐ {studentPoints} 點
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-emerald-700 font-bold truncate">
                        ✨ 請直接點選地圖上的建築物：🏫 記錄心情 ｜ ⛪ 個人成績與禮品 ｜ 🏀 龍虎榜
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setIsLoginBoxMinimized(false);
                        playSound('pop');
                      }}
                      className="text-xs font-black text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 rounded-xl shadow-xs transition-transform active:scale-95 cursor-pointer flex items-center gap-1"
                      title="展開快捷選單卡片"
                    >
                      <span>📋 展開選單</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSwitchAccount}
                      className="text-xs font-bold text-slate-500 hover:text-red-600 bg-slate-100 hover:bg-white border border-slate-200 px-2.5 py-1.5 rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1"
                      title="切換帳號"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">切換</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="w-full flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-black text-slate-700">
                    <span>🌟 校園全景探索中</span>
                    <span className="text-[11px] text-amber-700 font-normal">（點選地圖建築物可直接體驗各項終端功能）</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsLoginBoxMinimized(false);
                      playSound('pop');
                    }}
                    className="text-xs font-black text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 rounded-xl shadow-xs transition-transform active:scale-95 cursor-pointer flex items-center gap-1"
                  >
                    <span>🔑 展開學生登入框</span>
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* MAIN MODAL WINDOW (When Not Minimized) */}
          {!isLoginBoxMinimized && (
            <div className="flex-1 flex items-center justify-center w-full my-auto pointer-events-none">
              
          <div className="relative w-full max-w-[94vw] sm:max-w-md pointer-events-auto">
            {/* Top Cartoon Pin / Header Ribbon */}
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-30 bg-gradient-to-r from-amber-400 to-amber-500 text-amber-950 font-black text-xs px-5 py-1 rounded-full shadow-md border-2 border-white flex items-center gap-1 whitespace-nowrap pointer-events-none">
              <span>🌟 {isExploringSchoolMap ? 'GCCPS 校園地圖探索' : 'GCCPS 心情空間入口'}</span>
            </div>

            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="w-full max-h-[calc(100vh-80px)] overflow-y-auto bg-white/95 backdrop-blur-md rounded-3xl shadow-2xl border-4 border-amber-300/80 p-4 sm:p-6 pt-5 pointer-events-auto"
            >
              {/* Mascot Avatar & Speech Bubble */}
              {/* Collapse / View Map Fullscreen Toggle */}
              <div className="flex items-center justify-between mb-3 -mt-1 pb-2 border-b border-amber-200/80">
                <span className="text-[11px] font-black text-amber-900 flex items-center gap-1">
                  <span>🗺️ 校園全景導覽</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsLoginBoxMinimized(true);
                    playSound('pop');
                  }}
                  className="py-1 px-2.5 bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 rounded-xl font-black text-xs shadow-2xs transition-transform active:scale-95 flex items-center gap-1 cursor-pointer"
                  title="收起此視窗，直接在全景地圖圖片上點選建築物"
                >
                  <span>收起選單 · 點選地圖建築物 ➜</span>
                </button>
              </div>

              <div className="flex items-center gap-3.5 mb-4 mt-1">
              <motion.div
                animate={{ rotate: [-3, 3, -3] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                className="w-16 h-16 md:w-18 md:h-18 bg-gradient-to-tr from-emerald-100 to-amber-100 rounded-2xl p-1.5 shadow-md border-2 border-amber-200 shrink-0 flex items-center justify-center overflow-hidden"
              >
                <picture className="w-full h-full flex items-center justify-center">
                  <source srcSet={getWebpUrl(activeOption === 'STUDENT_LOGIN' ? currentCostume.imagePath : '/學校圖檔/吉祥物/enen_reading.png')} type="image/webp" />
                  <img
                    src={getPublicAssetUrl(activeOption === 'STUDENT_LOGIN' ? currentCostume.imagePath : '/學校圖檔/吉祥物/enen_reading.png')}
                    alt={`吉祥物恩恩 (${currentCostume.name})`}
                    className="w-full h-full object-contain filter drop-shadow"
                  />
                </picture>
              </motion.div>

              {/* Welcoming Speech Bubble */}
              <div className="relative bg-amber-50 border-2 border-amber-200 rounded-2xl px-4 py-2.5 shadow-xs flex-1">
                <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-0 h-0 border-t-6 border-t-transparent border-r-8 border-r-amber-200 border-b-6 border-b-transparent" />
                <p className="text-xs md:text-sm font-black text-amber-950 leading-snug">
                  {activeOption === 'STUDENT_LOGIN'
                    ? `「${currentCostume.name}恩恩：早安！歡迎回到善導校園，開始今日的心情探索吧！${currentCostume.sparkleEmoji}」`
                    : '「老師與班長由此進入，翻開全班心情日記 📖」'}
                </p>
              </div>
            </div>


            {/* SIMPLISTIC WOODEN MODE SWITCHER TABS */}
            <div className="grid grid-cols-2 gap-2 bg-amber-100/70 p-1.5 rounded-2xl mb-4 border border-amber-200">
              {/* TAB 1: 學生個人登入 */}
              <button
                type="button"
                onClick={() => {
                  setActiveOption('STUDENT_LOGIN');
                  playSound('pop');
                }}
                className={`py-2.5 px-3 rounded-xl font-black text-xs md:text-sm transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeOption === 'STUDENT_LOGIN'
                    ? 'bg-white text-indigo-950 shadow-md border-2 border-indigo-400 scale-[1.02]'
                    : 'text-amber-900/70 hover:text-amber-950 hover:bg-white/50'
                }`}
              >
                <GraduationCap className={`w-4 h-4 ${activeOption === 'STUDENT_LOGIN' ? 'text-indigo-600' : 'text-amber-700'}`} />
                <span>🎒 學生個人登入</span>
              </button>

              {/* TAB 2: 初小全班代登 */}
              <button
                type="button"
                onClick={() => {
                  setActiveOption('TEACHER_INSERT');
                  if (!selectedClass) setSelectedClass('1A');
                  setStudentNoInput('');
                  setBatchPassword('');
                  setBatchAuthError(null);
                  playSound('pop');
                }}
                className={`py-2.5 px-3 rounded-xl font-black text-xs md:text-sm transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeOption === 'TEACHER_INSERT'
                    ? 'bg-white text-amber-950 shadow-md border-2 border-amber-500 scale-[1.02]'
                    : 'text-amber-900/70 hover:text-amber-950 hover:bg-white/50'
                }`}
              >
                <ClipboardList className={`w-4 h-4 ${activeOption === 'TEACHER_INSERT' ? 'text-amber-600' : 'text-amber-700'}`} />
                <span>📖 初小全班代登</span>
              </button>
            </div>

            {/* AUTH ERROR ALERT IF ANY */}
            {authError && (
              <div className="mb-4 p-3 bg-red-50 border-2 border-red-200 text-red-700 text-xs font-bold rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
                <span className="flex-1 whitespace-pre-line">{authError}</span>
              </div>
            )}

            {/* ========================================================================= */}
            {/* OPTION 1 CONTENT: SIMPLISTIC STUDENT GOOGLE LOGIN                        */}
            {/* ========================================================================= */}
            {activeOption === 'STUDENT_LOGIN' && (
              <div className="space-y-3.5">
                {/* CASE A: NOT LOGGED IN */}
                {!matchedStudent && (
                  <div className="space-y-3">
                    {/* RFID Active Sensor Indicator */}
                    <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 border-2 border-indigo-200 rounded-2xl p-3 shadow-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm animate-pulse">
                          <Radio className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-black text-xs sm:text-sm text-indigo-950">智能 RFID 感應已就緒</span>
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-200 text-indigo-900 animate-pulse">
                              ● 即時感應中
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 font-bold mt-0.5">學生可直接拍卡 / 嗶卡登入個人空間</p>
                        </div>
                      </div>
                      {rfidStatusMsg && (
                        <div className={`mt-2 p-2 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                          rfidStatusMsg.type === 'success' ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' : 'bg-red-100 text-red-900 border border-red-300'
                        }`}>
                          <span>{rfidStatusMsg.type === 'success' ? '✅' : '⚠️'}</span>
                          <span>{rfidStatusMsg.text}</span>
                        </div>
                      )}
                    </div>

                    {/* Primary Big Google Login Button */}
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={loading}
                      className="w-full py-3.5 px-4 bg-white hover:bg-slate-50 border-3 border-indigo-400 hover:border-indigo-600 text-slate-800 rounded-2xl font-black text-sm md:text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-3 cursor-pointer group pointer-events-auto"
                    >
                      <svg className="w-6 h-6 shrink-0 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.93 6.72-4.93z"
                        />
                      </svg>
                      <span>{loading ? "連線登入中..." : "使用學校 Google 帳號登入"}</span>
                      <ArrowRight className="w-4 h-4 text-indigo-500 group-hover:translate-x-1 transition-transform" />
                    </motion.button>
                  </div>
                )}

                {/* CASE B1: ALREADY LOGGED IN & STUDENT RECOGNIZED -> CAMPUS EXPLORATION HUB */}
                {matchedStudent && (
                  <div className="space-y-3.5">
                    {/* Student Identity Card */}
                    <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-indigo-50 border-2 border-emerald-300 rounded-2xl p-3.5 flex items-center justify-between shadow-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        {currentUser?.photoURL ? (
                          <img
                            src={currentUser.photoURL}
                            alt="Student"
                            className="w-12 h-12 rounded-full border-2 border-emerald-500 object-cover shrink-0 shadow-sm"
                          />
                        ) : matchedStudent.class === 'VISITOR' ? (
                          <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xl shrink-0 shadow-sm">
                            👀
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-base shrink-0 shadow-sm">
                            <User className="w-6 h-6" />
                          </div>
                        )}
                        <div className="truncate">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span className="font-black text-sm md:text-base">
                              {matchedStudent.class === 'VISITOR' ? '訪客嘉賓 (尊貴訪客)' : `${matchedStudent.class} 班 ${matchedStudent.number} 號 ${matchedStudent.chineseName}`}
                            </span>
                            {matchedStudent.class === 'VISITOR' && (
                              <span className="bg-emerald-100 text-emerald-900 border border-emerald-300 text-[10px] font-black px-1.5 py-0.5 rounded-full">
                                訪客模式
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            {studentPoints !== null ? (
                              <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-black px-2 py-0.5 rounded-full shadow-2xs">
                                <span>⭐ {studentPoints} 點</span>
                              </span>
                            ) : null}
                            <span className="text-[11px] text-emerald-700 truncate font-mono">
                              {matchedStudent.studentId ? `學號：${matchedStudent.studentId}` : (currentUser?.email || '訪客體驗帳號')}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Switch Account */}
                      <button
                        type="button"
                        onClick={handleSwitchAccount}
                        className="text-xs font-bold text-slate-500 hover:text-red-600 transition-colors flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white bg-slate-100 border border-slate-200 cursor-pointer shrink-0 ml-2"
                        title="切換其他帳號"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>切換</span>
                      </button>
                    </div>

                    {/* Special Testing Switcher for Hony */}
                    {currentUser?.email?.toLowerCase().trim() === 'hony@mail.gccps.edu.hk' && (
                      <div className="bg-purple-50/90 border border-purple-200 rounded-xl p-2.5 flex items-center gap-2 text-xs">
                        <span className="font-bold text-purple-900 shrink-0">切換測試班級：</span>
                        <select
                          className="flex-1 text-xs border border-purple-300 rounded-lg p-1 font-bold bg-white text-purple-950"
                          value={selectedClass}
                          onChange={(e) => {
                            const newClass = e.target.value;
                            setSelectedClass(newClass);
                            setStudentNoInput(newClass === '4C' ? '24' : '1');
                          }}
                        >
                          <option value="4C">4C 班 (24號 謝佩澄)</option>
                          <option value="TEST">TEST 班 (1號)</option>
                          <option value="1A">1A 班</option>
                        </select>
                      </div>
                    )}

                    {/* Selection Prompt */}
                    <div className="text-center py-0.5">
                      <p className="text-xs font-black text-slate-700">
                        🗺️ 請選擇你想前往的校園場域（或直接點擊地圖上的地標）：
                      </p>
                    </div>

                    {/* 3 Main Campus Destination Portals */}
                    <div className="grid grid-cols-1 gap-2.5">
                      {/* Destination 1: School Building -> Record Daily Comment */}
                      <motion.button
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.99 }}
                        type="button"
                        onClick={handleOpenSchoolBuilding}
                        className="w-full text-left p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-between border-2 border-emerald-300/40 group ring-2 ring-emerald-400/30"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-xl shrink-0 group-hover:scale-110 transition-transform">
                            ☀️
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-black text-sm md:text-base">今日心情日記</span>
                              <span className="bg-white/25 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">每日打卡</span>
                            </div>
                            <p className="text-xs text-emerald-100 font-medium">記錄每日心情評語與班導師悄悄話</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-xs font-black bg-white/20 px-2.5 py-1 rounded-xl shrink-0">
                          <span>進入日記</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </motion.button>

                      {/* Destination 2: Church -> View Scores & Look at Items available for purchase */}
                      <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md hover:shadow-lg transition-all border-2 border-amber-300/40 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-xl shrink-0">
                              ⛪
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-black text-sm md:text-base">聖堂 · 心靈加油站</span>
                                <span className="bg-white/25 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">學生自助終端</span>
                              </div>
                              <p className="text-xs text-amber-100 font-medium">查詢個人積點成績 · 探索精彩禮品展館</p>
                            </div>
                          </div>
                        </div>

                        {/* Two Sub-Actions for Church */}
                        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/20">
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            type="button"
                            onClick={() => handleOpenChurch('student-profile')}
                            className="bg-white/95 hover:bg-white text-slate-900 font-black text-xs py-2 px-2.5 rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <span>🔮 查詢個人成績</span>
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            type="button"
                            onClick={() => handleOpenChurch('student-shop')}
                            className="bg-emerald-950/40 hover:bg-emerald-950/60 text-white font-black text-xs py-2 px-2.5 rounded-xl border border-white/30 shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <span>🎁 瀏覽精彩禮品</span>
                          </motion.button>
                        </div>
                      </div>

                      {/* Destination 3: Basketball Yard -> 龍虎榜 for different aspects */}
                      <motion.button
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.99 }}
                        type="button"
                        onClick={handleOpenBasketballCourt}
                        className="w-full text-left p-3 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-700 hover:from-indigo-700 hover:to-purple-800 text-white shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-between border-2 border-indigo-300/40 group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-xl shrink-0 group-hover:scale-110 transition-transform">
                            🏀
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-black text-sm md:text-base">活力球場 · 快樂奔跑</span>
                              <span className="bg-white/25 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">榮譽龍虎榜</span>
                            </div>
                            <p className="text-xs text-indigo-200 font-medium">各領域排行榜：全校積分 · 體育榜 · 圖書榜</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-xs font-black bg-white/20 px-2.5 py-1 rounded-xl shrink-0">
                          <span>查看龍虎榜</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </motion.button>
                    </div>

                    {/* Remember me checkbox */}
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        id="student-remember"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 text-emerald-600 border-slate-300 rounded focus:ring-emerald-500 cursor-pointer"
                      />
                      <label htmlFor="student-remember" className="text-xs font-bold text-slate-600 cursor-pointer select-none">
                        記住我的登入 (下次免重複認證)
                      </label>
                    </div>
                  </div>
                )}

                {/* CASE B2: LOGGED IN WITH GCCPS EMAIL BUT NOT IN DATABASE -> AUTO PROFILE CREATION */}
                {currentUser && !matchedStudent && isSchoolEmail && (
                  <form onSubmit={handleCreateStudentProfile} className="space-y-3.5 bg-gradient-to-b from-amber-50/80 to-orange-50/50 border-2 border-amber-300/90 rounded-2xl p-4 shadow-sm">
                    {/* Welcome Header */}
                    <div className="flex items-center justify-between pb-2.5 border-b border-amber-200/80">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-amber-500 text-white flex items-center justify-center text-lg shrink-0 shadow-xs">
                          🎉
                        </div>
                        <div className="truncate">
                          <h4 className="text-sm font-black text-amber-950">
                            歡迎新同學！開通學生個人檔案
                          </h4>
                          <p className="text-[11px] text-amber-800 font-mono truncate">
                            {currentUser.email}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleSwitchAccount}
                        className="text-[11px] font-bold text-slate-500 hover:text-red-600 transition-colors flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 cursor-pointer shadow-xs shrink-0 ml-2"
                        title="切換其他帳號"
                      >
                        <LogOut className="w-3 h-3" />
                        <span>切換帳號</span>
                      </button>
                    </div>

                    <p className="text-xs text-amber-900 font-medium leading-relaxed">
                      系統偵測到您首次使用學校 Google 帳號登入。請填寫您的班別、座號與姓名，系統將自動為您建立檔案並直接進入心情花園：
                    </p>

                    <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                      {/* Class Selection */}
                      <div>
                        <label className="block text-xs font-black text-slate-700 mb-1">
                          🏫 班別 <span className="text-red-500">*</span>
                        </label>
                        <select
                          required
                          value={newClass}
                          onChange={(e) => setNewClass(e.target.value)}
                          className="w-full text-xs md:text-sm font-bold bg-white border-2 border-slate-300 focus:border-amber-500 rounded-xl p-2.5 text-slate-800 outline-none shadow-xs"
                        >
                          <option value="">選擇班別...</option>
                          {ALL_CLASSES.map((c) => (
                            <option key={c} value={c}>{c} 班</option>
                          ))}
                        </select>
                      </div>

                      {/* Seat Number */}
                      <div>
                        <label className="block text-xs font-black text-slate-700 mb-1">
                          🔢 班內座號 <span className="text-red-500">*</span>
                        </label>
                        <input
                          required
                          type="number"
                          min="1"
                          max="50"
                          placeholder="例如: 12"
                          value={newNumber}
                          onChange={(e) => setNewNumber(e.target.value)}
                          className="w-full text-xs md:text-sm font-bold bg-white border-2 border-slate-300 focus:border-amber-500 rounded-xl p-2 text-slate-800 outline-none shadow-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {/* Chinese Name */}
                      <div>
                        <label className="block text-xs font-black text-slate-700 mb-1">
                          👤 學生姓名 (中文) <span className="text-red-500">*</span>
                        </label>
                        <input
                          required
                          type="text"
                          placeholder="例如: 鄒書藝 / 陳小明"
                          value={newChineseName}
                          onChange={(e) => setNewChineseName(e.target.value)}
                          className="w-full text-xs md:text-sm font-bold bg-white border-2 border-slate-300 focus:border-amber-500 rounded-xl p-2 text-slate-800 outline-none shadow-xs"
                        />
                      </div>

                      {/* English Name (Optional) */}
                      <div>
                        <label className="block text-xs font-black text-slate-700 mb-1">
                          🔤 英文姓名 <span className="text-slate-400 font-normal">(選填)</span>
                        </label>
                        <input
                          type="text"
                          placeholder="例如: CHAN SIU MING"
                          value={newEnglishName}
                          onChange={(e) => setNewEnglishName(e.target.value)}
                          className="w-full text-xs md:text-sm font-bold bg-white border-2 border-slate-300 focus:border-amber-500 rounded-xl p-2 text-slate-800 outline-none shadow-xs"
                        />
                      </div>
                    </div>

                    {/* Remember me checkbox */}
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        id="student-reg-remember"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 text-amber-600 border-slate-300 rounded focus:ring-amber-500 cursor-pointer"
                      />
                      <label htmlFor="student-reg-remember" className="text-xs font-bold text-slate-600 cursor-pointer select-none">
                        記住我的登入 (下次免重複認證)
                      </label>
                    </div>

                    {/* Submit Button */}
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={isSubmittingNewStudent || !newClass || !newNumber.trim() || !newChineseName.trim()}
                      className="w-full py-3.5 px-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 disabled:opacity-50 text-white rounded-2xl font-black text-sm md:text-base tracking-wide transition-all cursor-pointer shadow-md hover:shadow-lg flex items-center justify-center gap-2 mt-1"
                    >
                      <Sparkles className="w-5 h-5 text-yellow-200" />
                      <span>{isSubmittingNewStudent ? "建立檔案中..." : "✨ 建立學生檔案並直接進入心情花園"}</span>
                      {!isSubmittingNewStudent && <ArrowRight className="w-4 h-4" />}
                    </motion.button>
                  </form>
                )}

                {/* CASE B3: LOGGED IN WITH NON-SCHOOL EMAIL */}
                {currentUser && !matchedStudent && !isSchoolEmail && (
                  <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0 font-bold">
                        ⚠️
                      </div>
                      <div className="text-xs text-red-950 space-y-1">
                        <div className="font-black text-sm text-red-800">非天主教善導小學專用帳號</div>
                        <p>
                          您目前登入的 Google 帳號為 <strong className="font-mono">{currentUser.email}</strong>。
                        </p>
                        <p className="text-red-700">
                          本系統僅開放學校官方學生帳號（以 <strong className="font-mono">@mail.gccps.edu.hk</strong> 結尾）登入。
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleSwitchAccount}
                      className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white font-black text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>切換至學校 Google 帳號登入</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ========================================================================= */}
            {/* OPTION 2 CONTENT: SIMPLISTIC TEACHER BATCH CLASS SELECTOR                */}
            {/* ========================================================================= */}
            {activeOption === 'TEACHER_INSERT' && (
              <form onSubmit={handleEnterTeacherBatch} className="space-y-3.5">
                {/* BATCH AUTH ERROR BANNER */}
                {batchAuthError && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="p-3 bg-red-50 border-2 border-red-300 text-red-900 rounded-xl text-xs font-bold flex items-start gap-2 shadow-xs"
                  >
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <div className="flex-1 leading-relaxed">
                      <span>{batchAuthError}</span>
                    </div>
                  </motion.div>
                )}

                {/* CLASS SELECTOR */}
                <div className="bg-amber-50/80 border-2 border-amber-200 rounded-2xl p-3.5 space-y-2">
                  <label htmlFor="teacher-batch-class-select" className="block text-xs font-black text-amber-950 uppercase tracking-wide flex items-center justify-between">
                    <span>1. 請選擇今日要點名錄入的班別</span>
                    <span className="text-red-500">*</span>
                  </label>

                  <div className="relative">
                    <select
                      id="teacher-batch-class-select"
                      className="w-full h-12 px-3.5 border-2 border-amber-300 focus:border-amber-600 rounded-xl font-black text-slate-800 bg-white focus:ring-2 focus:ring-amber-200 text-sm cursor-pointer appearance-none"
                      value={selectedClass}
                      onChange={(e) => {
                        setSelectedClass(e.target.value);
                        setStudentNoInput('');
                        setBatchAuthError(null);
                        playSound('pop');
                      }}
                      required
                    >
                      <option value="">-- 請選擇班別 --</option>
                      <optgroup label="初小 (P.1 - P.3) 班級">
                        {['1A','1B','1C','2A','2B','2C','2D','3A','3B','3C','3D'].map(c => (
                          <option key={c} value={c}>{c} 班</option>
                        ))}
                      </optgroup>
                      <optgroup label="高小 (P.4 - P.6) 班級">
                        {['4A','4B','4C','4D','5A','5B','5C','5D','6A','6B','6C','6D'].map(c => (
                          <option key={c} value={c}>{c} 班</option>
                        ))}
                      </optgroup>
                      <optgroup label="測試專用">
                        <option value="TEST">TEST 測試班級</option>
                      </optgroup>
                    </select>
                    <ChevronDown className="w-5 h-5 text-amber-600 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  {selectedClass && (
                    <div className="text-[11px] font-bold text-amber-800 flex items-center justify-between pt-1">
                      <span>🏫 已選擇：<strong>{selectedClass} 班</strong></span>
                      <span className="bg-white px-2 py-0.5 rounded-md border border-amber-200 text-amber-900">
                        共 {classStudents.length || 30} 位同學
                      </span>
                    </div>
                  )}
                </div>

                {/* CLASS PASSWORD INPUT */}
                <div className="bg-amber-50/80 border-2 border-amber-200 rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="teacher-batch-password-input" className="block text-xs font-black text-amber-950 uppercase tracking-wide flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-700" />
                      <span>2. 班級安全密碼 (Class Password)</span>
                      <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[10px] text-amber-900 font-bold bg-amber-200/70 px-2 py-0.5 rounded-full border border-amber-300">
                      🔒 班級專屬安全密碼
                    </span>
                  </div>

                  <div className="relative">
                    <input
                      id="teacher-batch-password-input"
                      type={showBatchPassword ? 'text' : 'password'}
                      required
                      value={batchPassword}
                      onChange={(e) => {
                        setBatchPassword(e.target.value);
                        setBatchAuthError(null);
                      }}
                      placeholder={
                        selectedClass
                          ? `請輸入 ${selectedClass} 班安全密碼`
                          : '請先選擇班別，再輸入安全密碼'
                      }
                      className="w-full h-12 pl-3.5 pr-11 border-2 border-amber-300 focus:border-amber-600 rounded-xl font-mono text-sm font-black text-slate-800 bg-white focus:ring-2 focus:ring-amber-200 outline-none transition-all placeholder:font-sans placeholder:text-xs placeholder:text-slate-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowBatchPassword(!showBatchPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-800 p-1 cursor-pointer transition-colors"
                      title={showBatchPassword ? "隱藏密碼" : "顯示密碼"}
                    >
                      {showBatchPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                    </button>
                  </div>

                  <p className="text-[11px] text-amber-900/80 font-medium leading-relaxed flex items-center gap-1.5 pt-0.5">
                    <Lock className="w-3 h-3 text-amber-700 shrink-0" />
                    <span>
                      請輸入學校配置之班級專屬安全密碼；若忘記密碼請聯絡系統管理員。
                    </span>
                  </p>
                </div>

                {/* Big Action Submit Button for Batch */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={isVerifyingBatch || loading || !selectedClass || !batchPassword.trim()}
                  className="w-full h-13 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 disabled:from-slate-300 disabled:to-slate-300 disabled:cursor-not-allowed text-white rounded-2xl font-black text-sm md:text-base tracking-wide transition-all cursor-pointer shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-5 h-5 text-amber-100" />
                  <span>
                    {isVerifyingBatch || loading
                      ? "驗證安全密碼中..." 
                      : `🎨 驗證並翻開 ${selectedClass ? selectedClass + ' 班 ' : ''}全班心情日記`}
                  </span>
                  {!isVerifyingBatch && !loading && <ArrowRight className="w-4 h-4" />}
                </motion.button>
              </form>
            )}
          </motion.div>
          </div>
        
            </div>
          )}
        </main>

        {/* ========================================================================= */}
        {/* BOTTOM FUNCTION DOCK: LIST OF CAMPUS DESTINATIONS & FUNCTIONS            */}
        {/* ========================================================================= */}
        {isLoginBoxMinimized && (
          <div className="relative z-30 w-full max-w-4xl mx-auto px-3 sm:px-4 pb-2 sm:pb-3 pointer-events-auto">
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl shadow-xl border-2 sm:border-3 border-amber-300 p-2 sm:p-2.5"
            >
              <div className="flex items-center justify-between mb-1.5 px-1 sm:px-2">
                <span className="text-[11px] sm:text-xs font-black text-amber-950 flex items-center gap-1.5">
                  <span>🗺️ 校園場域功能快捷列</span>
                  <span className="text-[10px] text-amber-700/80 font-normal hidden sm:inline">（點選下方按鈕或地圖建築物進入）</span>
                </span>
                <span className="text-[10px] sm:text-[11px] font-bold text-emerald-700">
                  天主教善導小學 · 仁愛、忍耐 🕊️
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {/* Function 1: School Building */}
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleOpenSchoolBuilding}
                  className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white p-2 sm:p-2.5 rounded-xl sm:rounded-2xl shadow-sm transition-all flex items-center justify-between group cursor-pointer border border-emerald-300/40"
                  title="進入主教學樓：每日心情花園，記錄心情與評語"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/20 flex items-center justify-center text-lg shrink-0">
                      🏫
                    </div>
                    <div className="text-left min-w-0">
                      <div className="font-black text-xs sm:text-sm truncate">主教學樓</div>
                      <div className="text-[10px] text-emerald-100 truncate hidden sm:block">每日心情記錄 📝</div>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-white/80 group-hover:translate-x-0.5 transition-transform shrink-0 hidden sm:block" />
                </motion.button>

                {/* Function 2: Church / Student Terminal */}
                <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white p-1.5 sm:p-2 rounded-xl sm:rounded-2xl shadow-sm flex items-center justify-between gap-1 sm:gap-2 border border-amber-300/40">
                  <div className="flex items-center gap-1.5 min-w-0 pl-1">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/20 flex items-center justify-center text-lg shrink-0">
                      ⛪
                    </div>
                    <div className="text-left min-w-0 hidden md:block">
                      <div className="font-black text-xs sm:text-sm truncate">聖堂 · 自助終端</div>
                      <div className="text-[10px] text-amber-100 truncate">成績與精彩禮品 🎁</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 flex-1 md:flex-initial justify-end">
                    <button
                      type="button"
                      onClick={() => handleOpenChurch('student-profile')}
                      className="bg-white hover:bg-amber-50 text-slate-900 font-black text-[10px] sm:text-xs py-1.5 px-1.5 sm:px-2.5 rounded-lg sm:rounded-xl shadow-xs transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
                      title="查詢個人成績與積點"
                    >
                      🔮 成績
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenChurch('student-shop')}
                      className="bg-emerald-700 hover:bg-emerald-800 text-white font-black text-[10px] sm:text-xs py-1.5 px-1.5 sm:px-2.5 rounded-lg sm:rounded-xl border border-white/30 shadow-xs transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
                      title="瀏覽精彩校園禮品展館"
                    >
                      🎁 禮品
                    </button>
                  </div>
                </div>

                {/* Function 3: Basketball Court */}
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleOpenBasketballCourt}
                  className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white p-2 sm:p-2.5 rounded-xl sm:rounded-2xl shadow-sm transition-all flex items-center justify-between group cursor-pointer border border-indigo-300/40"
                  title="進入活力球場：查看各領域榮譽龍虎榜"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/20 flex items-center justify-center text-lg shrink-0">
                      🏀
                    </div>
                    <div className="text-left min-w-0">
                      <div className="font-black text-xs sm:text-sm truncate">活力球場</div>
                      <div className="text-[10px] text-indigo-100 truncate hidden sm:block">榮譽龍虎榜 🏆</div>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-white/80 group-hover:translate-x-0.5 transition-transform shrink-0 hidden sm:block" />
                </motion.button>
              </div>
            </motion.div>
          </div>
        )}
      </motion.div>

      {/* ========================================================================= */}
      {/* COLLAPSIBLE INFO MODAL (ZERO SCREEN CLUTTER)                              */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {showInfoModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border-4 border-amber-300 relative space-y-4 text-slate-800"
            >
              <div className="flex items-center gap-2 text-indigo-900 font-black text-base border-b border-slate-100 pb-2">
                <Info className="w-5 h-5 text-indigo-600" />
                <span>善導小學 登入說明指南</span>
              </div>

              <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed font-medium">
                <p>
                  🎒 <strong>學生個人登入</strong>：全校小一至小六同學，可使用學校派發的 Google 帳號（例如 <code className="bg-indigo-50 px-1 py-0.5 rounded text-indigo-900 font-mono font-bold">sXXXXXX@mail.gccps.edu.hk</code>）一鍵登入。
                </p>
                <p>
                  📖 <strong>初小全班代登</strong>：老師或班長可選擇班級，翻開全班心情日記進行批次心情點名。
                </p>
                <p className="text-[11px] text-slate-500 pt-1">
                  如在登入時遇到問題，請聯繫班主任或校務處資訊科技組。
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowInfoModal(false)}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black text-xs cursor-pointer shadow-md transition-all"
              >
                我知道了，返回地圖
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* STUDENT CARD SYSTEM MODAL (TEACHER AWARD & PREFECT CHECK-IN)              */}
      {/* ========================================================================= */}
      <StudentCardSystemModal
        isOpen={showStudentCardModal}
        onClose={() => setShowStudentCardModal(false)}
        onOpenTeacherCreditSystem={() => {
          if (onOpenTeacherCreditSystem) {
            onOpenTeacherCreditSystem();
          } else {
            setViewState('POINTS_REWARD_SYSTEM');
          }
        }}
        onOpenPrefectCheckin={() => {
          if (onOpenPrefectCheckin) {
            onOpenPrefectCheckin();
          } else {
            setViewState('POINTS_REWARD_SYSTEM');
          }
        }}
        onOpenGuidanceDiscipline={() => {
          if (onOpenGuidanceDiscipline) {
            onOpenGuidanceDiscipline();
          } else {
            setViewState('POINTS_REWARD_SYSTEM');
          }
        }}
        onOpenKioskSystem={() => {
          if (onOpenKioskSystem) {
            onOpenKioskSystem();
          } else {
            setViewState('POINTS_REWARD_SYSTEM');
          }
        }}
        currentUser={currentUser}
      />
    </div>
  );
}
