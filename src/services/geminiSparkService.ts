import { GoogleGenAI } from '@google/genai';
import { findStudentByClassAndNumber } from '../data/studentsRoster';
import { ConsecutiveLowMoodAlert, detectConsecutiveLowMood } from '../utils/consecutiveDetection';
import { analyzeTextNlp } from '../utils/sensitivityEngine';
import { fetchAllSchoolCompiledMoodReports } from '../firebase/services';
import { getDisplayDate } from '../utils/dateHelpers';

export interface GeminiConfig {
  apiKey: string;
  modelName: string; // default: 'gemini-2.5-flash'
  autoMorningSend: boolean;
  morningSendTime: string; // default: '09:00'
  autoAfternoonSend?: boolean; // default: true
  afternoonSendTime?: string; // default: '13:00'
  onlySchoolDays?: boolean; // default: true (Monday to Friday only)
  recipients: string[];
  lastSentDate?: string; // YYYY-MM-DD
}

export const DEFAULT_GEMINI_CONFIG: GeminiConfig = {
  apiKey: (import.meta as any).env?.VITE_GEMINI_API_KEY || '',
  modelName: 'gemini-2.5-flash',
  autoMorningSend: false, // Temporarily disabled per user request
  morningSendTime: '09:00',
  autoAfternoonSend: false, // Temporarily disabled per user request
  afternoonSendTime: '13:00',
  onlySchoolDays: true,
  recipients: [
    'principal@mail.gccps.edu.hk',
    'vice_principal@mail.gccps.edu.hk',
    'counselor@mail.gccps.edu.hk',
    'social_worker@mail.gccps.edu.hk'
  ]
};

export interface StudentCarePriority {
  class: string;
  studentNo: string;
  chineseName: string;
  englishName: string;
  studentId: string;
  currentMood: number;
  reason: string;
  urgency: 'CRITICAL' | 'ATTENTION';
  recentScores: number[];
  studentComment: string;
  aiSuggestedAction: string;
}

export interface ClassStat {
  class: string;
  totalSubmissions: number;
  avgMood: number; // 1-10 scale (e.g. 8.6)
  lowMoodCount: number; // 連續三天低落人數 (<3分)
  consecutiveLowCount?: number; // 連續三天低落人數 (<3分)
  status: 'SUBMITTED' | 'PARTIAL' | 'NOT_SUBMITTED';
}

export interface ConsecutiveLowCase {
  class: string;
  studentNo: string;
  chineseName: string;
  englishName: string;
  studentId: string;
  streakCount: number;
  scores: number[];
  dates: string[];
  comments: string[];
  urgency: 'CRITICAL' | 'ATTENTION';
  reason: string;
  aiSuggestedAction: string;
}

export interface SeriousCase {
  class: string;
  studentNo: string;
  chineseName: string;
  englishName: string;
  studentId: string;
  currentMood: number;
  reason: string;
  urgency: 'CRITICAL' | 'ATTENTION';
  comment: string;
  aiSuggestedAction: string;
}

export type AttentionCategory = 'STRESS' | 'FRIENDSHIP' | 'FAMILY' | 'TALK_TO_TEACHER';

export interface AttentionCase {
  class: string;
  studentNo: string;
  chineseName: string;
  englishName: string;
  studentId: string;
  currentMood: number;
  category: AttentionCategory;
  categoryLabel: string;
  reason: string;
  comment: string;
  aiSuggestedAction?: string;
}

export interface GradeStat {
  grade: string;
  totalSubmissions: number;
  avgMood: number;
  lowMoodCount: number;
}

export interface DailyMorningReport {
  reportId: string;
  reportDate: string;
  reportSlot?: '09:00' | '13:00';
  reportTitle?: string;
  generatedAt: string;
  totalSubmissions: number;
  overallSchoolAvgMood: number;
  highRiskCount: number;
  consecutiveLowCount: number;
  attentionCount?: number;
  gradeStats: GradeStat[];
  classStats: ClassStat[];
  unsubmittedClasses: string[];
  consecutiveLowStudents: ConsecutiveLowCase[];
  seriousCases: SeriousCase[];
  attentionCases?: AttentionCase[];
  priorityStudents: StudentCarePriority[];
  executiveSummary: string;
  keyObservations: string[];
  priorityInterventions: string[];
  morningAssemblyTip?: string;
  status: 'draft' | 'generated' | 'sent';
  sentTo?: string[];
  sentAt?: string;
}

/**
 * Retrieve active Gemini API key from localStorage, Firestore cache or env
 */
export const getActiveGeminiApiKey = (): string => {
  const localKey = localStorage.getItem('gccps_gemini_api_key');
  if (localKey && localKey.trim()) return localKey.trim();
  const envKey = (import.meta as any).env?.VITE_GEMINI_API_KEY;
  if (envKey && envKey.trim()) return envKey.trim();
  // Check default firebase key if provided as fallback
  const fbKey = (import.meta as any).env?.VITE_FIREBASE_API_KEY;
  if (fbKey && fbKey.startsWith('AIza')) return fbKey;
  return '';
};

/**
 * Robust caller to Gemini Flash via SDK with direct REST API fallback
 */
export async function callGeminiSpark(
  prompt: string,
  systemInstruction?: string,
  customApiKey?: string
): Promise<string> {
  const apiKey = (customApiKey || getActiveGeminiApiKey() || '').trim();
  if (!apiKey) {
    throw new Error('未設定 Gemini API 金鑰 (Gemini API Key missing)。請在智能監控中心輸入金鑰。');
  }

  // 1. Try official @google/genai SDK
  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: systemInstruction ? { systemInstruction } : undefined
    });
    if (response && response.text) {
      return response.text;
    }
  } catch (sdkErr: any) {
    console.warn('Gemini SDK call error, trying direct REST endpoint:', sdkErr?.message || sdkErr);
  }

  // 2. Direct REST API fallback for guaranteed browser compatibility
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
  const bodyPayload: any = {
    contents: [
      {
        parts: [{ text: prompt }]
      }
    ],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 2048
    }
  };

  if (systemInstruction) {
    bodyPayload.systemInstruction = {
      parts: [{ text: systemInstruction }]
    };
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bodyPayload)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API 回應錯誤 (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!candidateText) {
    throw new Error('Gemini API 未回傳有效文字內容。');
  }

  return candidateText;
}

/**
 * Deep Sentiment & Crisis NLP Analysis for a flagged student entry
 */
export async function analyzeStudentSentimentWithGemini(
  comment: string,
  moodScore: number,
  studentMeta: { class: string; studentNo: string; name?: string }
): Promise<{
  riskLevel: 'CRITICAL' | 'ATTENTION' | 'NORMAL';
  sentimentLabel: string;
  psychologicalInsight: string;
  recommendedAction: string;
}> {
  const localNlp = analyzeTextNlp(comment);

  if (!comment || comment.trim().length === 0) {
    return {
      riskLevel: moodScore <= 2 ? 'ATTENTION' : 'NORMAL',
      sentimentLabel: moodScore <= 2 ? '低落未留言' : '平靜',
      psychologicalInsight: moodScore <= 2 ? '學生填報低情緒指數但無文字抒發，可能存在未言明的隱性情緒困擾。' : '情緒狀態常態。',
      recommendedAction: moodScore <= 2 ? '由班主任在早晨點名或第一小息進行主動口頭關懷。' : '持續常態觀察。'
    };
  }

  const systemPrompt = `你是天主教善導小學 (GCCPS) 專用的小學生心理輔導與危機介入 AI 專家『Gemini Spark』。
請分析學生的心情評分及日常留言，並輸出合法 JSON 格式（不要包含任何 Markdown 標記）：
{
  "riskLevel": "CRITICAL" | "ATTENTION" | "NORMAL",
  "sentimentLabel": "如：自傷隱憂 / 親友重大變故 / 身心高度壓力 / 焦慮恐懼 / 同儕衝突 / 學業壓力 / 沮喪失落 / 平和喜悅",
  "psychologicalInsight": "以 40-70 字客觀剖析學生當前心理狀態與背後動機",
  "recommendedAction": "以 30-50 字給予班主任及駐校社工具體的黃金 24 小時輔導介入行動指引"
}`;

  const userPrompt = `班級：${studentMeta.class}
學號：${studentMeta.studentNo}
學生姓名：${studentMeta.name || '未提供'}
自評心情分數 (1-5)：${moodScore}
學生文字留言：「${comment}」
本地規則初篩檢驗結果：${localNlp.level.toUpperCase()} (${localNlp.category} - ${localNlp.matchedRuleSummary})`;

  try {
    const rawOutput = await callGeminiSpark(userPrompt, systemPrompt);
    const cleanJson = rawOutput.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    return {
      riskLevel: parsed.riskLevel || (localNlp.level === 'red' ? 'CRITICAL' : 'ATTENTION'),
      sentimentLabel: parsed.sentimentLabel || '需跟進',
      psychologicalInsight: parsed.psychologicalInsight || '學生文字中透露出明顯情緒負載。',
      recommendedAction: parsed.recommendedAction || '建議由班主任儘速聯繫學生進行深度面談。'
    };
  } catch (err) {
    console.warn('Gemini sentiment analysis fallback to rule engine:', err);
    return {
      riskLevel: localNlp.level === 'red' ? 'CRITICAL' : (moodScore <= 2 || localNlp.level === 'yellow' ? 'ATTENTION' : 'NORMAL'),
      sentimentLabel: localNlp.category === 'family_crisis' ? '親友健康/重大變故' : (localNlp.category === 'mental_health' ? '身心健康高度壓力' : (localNlp.category || '情緒異常')),
      psychologicalInsight: `本地規則檢測結果：${localNlp.matchedRuleSummary}`,
      recommendedAction: localNlp.level === 'red' 
        ? '🚨 高危警示：請輔導主任與社工立即於今晨第一時間介入！'
        : (localNlp.category === 'family_crisis'
            ? '🏥 親友健康變故：請班主任於小息主動給予關懷面談，提供心理撫慰並通報輔導組。'
            : (localNlp.category === 'mental_health'
                ? '💛 身心高度壓力：請班主任關心學生壓力來源，指導放鬆並通報輔導組跟進。'
                : '請班主任在今日第一節小息關心學生身心狀況。'))
    };
  }
}

export const STANDARD_SCHOOL_CLASSES = [
  '1A', '1B', '1C',
  '2A', '2B', '2C', '2D',
  '3A', '3B', '3C', '3D',
  '4A', '4B', '4C', '4D',
  '5A', '5B', '5C', '5D',
  '6A', '6B', '6C', '6D'
];

export const getTodayLocalStr = (d: Date = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const normalizeDateStr = (raw: any): string => {
  if (!raw) return '';
  const str = String(raw).trim();
  const parts = str.split(/[\/\-]/);
  if (parts.length === 3) {
    const y = parts[0];
    const m = parts[1].padStart(2, '0');
    const day = parts[2].padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return str;
};

/**
 * Generate comprehensive School-wide Daily Morning Report
 */
export async function generateDailyMorningReport(
  allReports: any[],
  targetDateStr: string = '',
  slot: '09:00' | '13:00' = '09:00'
): Promise<DailyMorningReport> {
  const dateStr = normalizeDateStr(targetDateStr) || getTodayLocalStr();
  
  // Guarantee whole-school compilation: If dataset only contains a single class (e.g. from local filtered UI)
  // or has fewer than 5 classes, automatically fetch compiled records from Firestore for all 23 classes!
  let pool = allReports || [];
  const distinctClassesInParam = new Set(pool.map(r => String(r.class || r.班別 || '').trim().toUpperCase()).filter(Boolean));
  if (distinctClassesInParam.size < 5) {
    console.warn(`[Gemini Spark] Provided dataset contains only ${distinctClassesInParam.size} classes. Compiling 100% fresh whole-school data from Firestore...`);
    try {
      const allFirestoreReports = await fetchAllSchoolCompiledMoodReports();
      if (allFirestoreReports && allFirestoreReports.length > 0) {
        pool = allFirestoreReports;
      }
    } catch (e) {
      console.warn('Could not auto-fetch all school reports in generator fallback:', e);
    }

    const recheckClasses = new Set(pool.map(r => String(r.class || r.班別 || '').trim().toUpperCase()).filter(Boolean));
    if (recheckClasses.size < 5) {
      throw new Error(`全校數據不完整（僅偵測到 ${recheckClasses.size} 個班級），為防止發送單班不完整報告，已安全中止。請確認全校各班數據正常。`);
    }
  }

  // 1. Filter reports for target date (comparing both slash and hyphen local formats)
  const todayReports = pool.filter(r => {
    const disp = getDisplayDate(r);
    if (disp && disp !== 'INVALID_DATE') {
      if (normalizeDateStr(disp) === dateStr) return true;
    }
    const d = r.date || r.日期;
    if (d && normalizeDateStr(d) === dateStr) return true;
    const ts = r.timestamp ? (r.timestamp.toMillis ? r.timestamp.toMillis() : (r.timestamp.seconds ? r.timestamp.seconds * 1000 : r.timestamp)) : 0;
    if (ts > 0) {
      const dt = new Date(ts);
      const localStr = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      if (localStr === dateStr) return true;
    }
    return false;
  });

  // Current day data strictly uses today's submissions - never fallback to old historical records
  const activePool = todayReports;

  // 2. Students that have inserted <= 3 for 3 consecutive school days
  const streakAlerts: ConsecutiveLowMoodAlert[] = detectConsecutiveLowMood(allReports, {
    lowScoreThreshold: 3, // <= 3 (matches teacher dashboard and system specification)
    criticalScoreThreshold: 2,
    minStreakDays: 3,
    detectSevereDrop: false,
    onlySchoolDays: true
  });

  const consecutiveLowStudents: ConsecutiveLowCase[] = streakAlerts.map(alert => ({
    class: alert.class,
    studentNo: alert.studentNo,
    chineseName: alert.chineseName,
    englishName: alert.englishName,
    studentId: alert.studentId,
    streakCount: alert.streakCount,
    scores: alert.scores,
    dates: alert.dates,
    comments: alert.comments,
    urgency: alert.urgency === 'high' ? 'CRITICAL' : 'ATTENTION',
    reason: `連續 ${alert.streakCount} 個上課日自評分數低於或等於 3 分 (${alert.scores.join('分 → ')}分) [僅計週一至五上課日]`,
    aiSuggestedAction: `學生已連續 ${alert.streakCount} 個上課日自評低落 (≤ 3分)，建議啟動輔導關愛個案，由社工與班主任深入面談。`
  }));

  const consecutiveLowCountByClass: Record<string, number> = {};
  streakAlerts.forEach(alert => {
    const cls = alert.class;
    consecutiveLowCountByClass[cls] = (consecutiveLowCountByClass[cls] || 0) + 1;
  });

  // 3. Class Stats for ALL 24 classes (1A to 6D)
  const classStats: ClassStat[] = STANDARD_SCHOOL_CLASSES.map(clsName => {
    const classRecords = todayReports.filter(r => {
      const c = String(r.class || r.班別 || '').trim().toUpperCase();
      return c === clsName;
    });

    const validScores = classRecords
      .map(r => parseInt(r.moodScore || r.心情指數 || '0', 10))
      .filter(s => !isNaN(s) && s > 0 && s <= 10);

    const total = classRecords.length;
    const avg = validScores.length > 0
      ? parseFloat((validScores.reduce((a, b) => a + b, 0) / validScores.length).toFixed(1))
      : 0;

    // Consecutive 3-day low mood count (<3分)
    const consecutiveCount = consecutiveLowCountByClass[clsName] || 0;

    let status: 'SUBMITTED' | 'PARTIAL' | 'NOT_SUBMITTED' = 'NOT_SUBMITTED';
    if (total >= 15) status = 'SUBMITTED';
    else if (total > 0) status = 'PARTIAL';

    return {
      class: clsName,
      totalSubmissions: total,
      avgMood: avg,
      lowMoodCount: consecutiveCount, // 連續三天低落人數 (<3分)
      consecutiveLowCount: consecutiveCount,
      status
    };
  });

  // Classes that haven't submitted today (count === 0)
  const unsubmittedClasses = classStats
    .filter(c => c.totalSubmissions === 0)
    .map(c => c.class);

  // Overall School Average Mood (1-10 scale)
  const validScores = activePool
    .map(r => parseInt(r.moodScore || r.心情指數 || '0', 10))
    .filter(s => !isNaN(s) && s > 0 && s <= 10);

  const overallSchoolAvgMood = validScores.length > 0
    ? parseFloat((validScores.reduce((a, b) => a + b, 0) / validScores.length).toFixed(1))
    : 0;

  // Grade-level breakdown (P1 ~ P6)
  const gradeMap: Record<string, { total: number; sum: number; lowCount: number }> = {
    'P.1': { total: 0, sum: 0, lowCount: 0 },
    'P.2': { total: 0, sum: 0, lowCount: 0 },
    'P.3': { total: 0, sum: 0, lowCount: 0 },
    'P.4': { total: 0, sum: 0, lowCount: 0 },
    'P.5': { total: 0, sum: 0, lowCount: 0 },
    'P.6': { total: 0, sum: 0, lowCount: 0 },
  };

  activePool.forEach(r => {
    const cls = String(r.class || r.班別 || '').toUpperCase();
    const gradeNum = cls.charAt(0);
    const gradeKey = `P.${gradeNum}`;
    if (gradeMap[gradeKey]) {
      const score = parseInt(r.moodScore || r.心情指數 || '0', 10);
      if (!isNaN(score) && score > 0 && score <= 10) {
        gradeMap[gradeKey].total++;
        gradeMap[gradeKey].sum += score;
      }
    }
  });

  streakAlerts.forEach(alert => {
    const gradeNum = alert.class.charAt(0);
    const gradeKey = `P.${gradeNum}`;
    if (gradeMap[gradeKey]) {
      gradeMap[gradeKey].lowCount++;
    }
  });

  const gradeStats: GradeStat[] = Object.keys(gradeMap).map(grade => ({
    grade,
    totalSubmissions: gradeMap[grade].total,
    avgMood: gradeMap[grade].total > 0 ? parseFloat((gradeMap[grade].sum / gradeMap[grade].total).toFixed(1)) : 0,
    lowMoodCount: gradeMap[grade].lowCount
  }));

  // 1. Alarming Crisis Comments (Life safety, severe self-harm, serious violence, sudden severe bereavement, emergency hospitalization)
  const isDangerousCrisisComment = (text: string, nlpResult: any): boolean => {
    if (!text || !text.trim()) return false;
    const clean = text.trim();

    // Exclude harmless colloquial venting words like "煩死", "笑死", "攰死", "累死", "熱死" UNLESS true crisis keywords co-occur
    const isColloquialHyperbole = /(煩死|笑死|攰死|累死|熱死|凍死|冷死|激死|悶死|驚死|餓死)/.test(clean) &&
      !/(想死|去死|自殺|自殘|跳樓|割腕|割手|傷害自己|結束生命|尋死|死咗佢算)/.test(clean);
    if (isColloquialHyperbole) return false;

    if (nlpResult && nlpResult.level === 'red') return true;

    // Genuine Bereavement (Relative + died/passed away)
    const bereavementRegex = /(爺爺|爷爷|公公|婆婆|嫲嫲|外公|外婆|阿爺|阿爷|阿公|阿婆|阿嫲|爸爸|媽媽|妈妈|父親|母亲|母親|親人|屋企人|家人|寵物|狗|貓).*(過身|過世|去世|離世|走咗|走左|唔喺度|不在了|死咗|死了|病逝|因病去世|出殯|喪禮|做白事)/i;
    if (bereavementRegex.test(clean)) return true;

    const standaloneBereavement = /(喪親|痛失親人|痛失家人|出殯|喪禮|做白事|告別式|設靈)/;
    if (standaloneBereavement.test(clean)) return true;

    // Family Emergency Hospitalisation
    const familyHospitalization = /(爺爺|爷爷|公公|婆婆|嫲嫲|外公|外婆|阿爺|阿爷|阿公|阿婆|阿嫲|爸爸|媽媽|妈妈|父親|母亲|母親|親人|屋企人|家人).*(入院多天|入院|住院|進醫院|進了醫院|入急症室|急症室|救護車送院|叫白車|進ICU|入ICU|做手術|動手術|病危|病重|昏迷|骨折送院)/i;
    if (familyHospitalization.test(clean)) return true;

    // Severe Physical Trauma / Bleeding
    const severeTrauma = /(傷口流血|流血不止|流曬血|流很多血|頭破血流|割傷好深|嚴重骨折|骨折送院|撞到頭好暈|縫針)/;
    if (severeTrauma.test(clean)) return true;

    // Explicit Suicide / Self-Harm / Extreme Violence / Youth Crisis
    const alarmingRegex = /(自殺|自残|自殘|跳樓|跳楼|割腕|割手|鎅手|界手|𠝹手|劃手|割脈|改花刀|自殘放血|抓傷自己|放血|上吊|吊頸|尋死|寻死|想死|想消失|離開世界|不想活|不想生存|活著沒意思|活着沒意思|做人無意義|做人冇意義|做人無意思|唔想做人|好想上岸|想解脫|想去另一個世界|去遠方|終點站|世界清空|去天國|再見世界|希望下輩子|下輩子做|下世做|下世不想做人|好想跳下去|由天台跳|好想衝落去|衝落馬路|衝出馬路|被車撞死|傷害自己|做傻事|想結束生命|生無可戀|死咗佢算|死左佢算|死咗更好|吞成樽|食成樽|食過量藥物|\bOD\b|overdose|殺|斬|揍死|打死|弄死|同歸於盡|帶刀|帶槍|家暴|虐待|虐打|被打|打我|非禮|性侵|恐嚇|勒索|\b(kms|kill myself|kill my self|commit suicide|end my life|end it all|take my own life|want to die|wanna die|better off dead|wish i was dead|wish i never existed|hate being alive|slit wrist|cut myself|cutting myself|overdose|abuse|sexual assault|passed away|in ICU|critical condition)\b)/i;
    return alarmingRegex.test(clean);
  };

  // 2. Attention Categories Regexes (Non-alarming: Talk to teacher, Stress, Friendship, Family)
  const talkToTeacherRegex = /(心[裏裡]有[事話]|想向?老師分享|想同?老師講|想告訴老師|告訴老師|話[畀俾]老師知|話[畀俾]班主任知|同老師分享|想同|想搵|想找|想同埋|希望能同|好想同|求|請).*(班主任|老師|老师|班導|社工|miss|sir|輔導員)?.*(傾|講|讲|傾偈|傾計|傾訴|傾下|聊|談|谈|傾談|分享|訴說|求助|告訴|话知|話知)|(想搵|想找|想見|想见).*(班主任|社工|輔導老師)|(有嘢想同|有野想同|有事想同|有心事想同|心裡有話想同|心里有话想同|心裡有事想告訴|心里有事想告诉).*(老師|老师|班主任|社工)?|(老師|老师|班主任|社工).*(可唔可以|可不可以|能不能|得唔得閒|得唔得空|有冇時間|有沒有時間).*(搵我|找我|傾下|聊聊|聽我講|听我讲)|(想有人聽我講|想找人傾|想搵人傾|需要人陪|想找人聊聊|好想搵人傾)|(想傾訴|有心事想講)|\b(want to talk to teacher|talk with teacher|talk to class teacher|need teacher's help|talk to social worker|want someone to talk to|talk to miss|talk to sir)\b/i;

  const friendshipRegex = /(拉黑|被拉黑|封鎖|被封鎖|闺蜜|閨蜜|同桌荒謬|同學笑我|被同學笑|被同學排擠|俾人笑|比人笑|俾同學笑|俾人指住笑|成班笑我|玩鳩我|笑鳩我|被玩|玩謝|俾人玩|被整|捉弄|捉弄我|整蠱|整蠱我|怪我|玩遊戲怪我|玩遊戲.*輸了|同伴排斥|欺凌|孤立|孤單|好寂寞|被孤立|嘈交|鬧交|吵架|不和|排擠|唔同我玩|唔理我|唔同我講野|唔同我講嘢|唔同我做朋友|冇朋友|無朋友|冇人同我玩|冇人理我|冇人想同我一組|無人想同我一組|落單|同朋友嘈|爭執|冷戰|吵架了|絕交|疏遠|開名|公審|放上網|放上ig|放上threads|ig story公審|threads爆料|起底|人肉搜索|小圈子|被小圈子|踢出群|踢出grp|踢出group|del friend|unfriend|block我|講我壞話|背後唱我|背後話我|造謠|生事|屈我|冤枉我|無辜被鬧|搶我野|丟我書包|撕我簿|整爛我野|整污糟我|藏我鞋|藏我水樽)|\b(blocked me|argue with friend|fight with friend|friend ignore me|no friends|lonely|nobody to play with|left out|quarrel with classmate|bullied|bully|bullying|make fun of me|laugh at me|ganging up on me|extort|harass|cyberbully|cyberbullying|doxxed|doxing|spread rumors|talk behind my back|excluded me|kicked out of the group)\b/i;

  const familyRegex = /(家人身體不適|爺爺唔舒服|親人病|家人病|屋企人生病|中上被媽媽罵|被媽媽罵|被爸爸罵|被阿媽鬧|被阿爸鬧|爸爸鬧|媽媽鬧|父母鬧|家暴|嘈交|鬧交|吵架|鬧我|打我|罵我|家庭糾紛|想家|想媽媽|想爸爸|屋企好煩|家庭壓力|離婚|分居|爸媽吵架|父母吵架|父母鬧交|爸媽鬧交|阿爸阿媽|被父母打|俾阿媽打|俾阿爸打|被爸爸打|被媽媽打|藤條|衣架打|藤條燜豬肉|趕我出家門|趕我出屋企|鎖喺門外|鎖在門外|唔俾我入屋|不讓我進家門|離家出走|想離家出走|唔要我|送我走|無人要我|說我是累贅|掟野|摔東西|打交報警)|\b(scolded by mom|scolded by dad|parents fighting|family problem|miss my mom|miss my dad|parents quarrel|kicked out of house|hit me with hanger|run away from home)\b/i;

  const stressRegex = /(壓力有[d啲]|好大壓力|好有壓力|好受壓|超大壓力|幾大壓力|幾有壓力|好大壓迫|好辛苦|好攰|好累|太累|太累了|好倦|好疲憊|好疲倦|太疲倦|極度疲倦|身心疲倦|特別疲倦|疲勞|讀書壓力|學業壓力|考試壓力|測驗壓力|功課壓力|默書壓力|升中壓力|好驚考試|失眠|瞓唔著|訓唔著|訓唔到|瞓唔到|瞓得唔好|訓得唔好|好壓抑|好崩潰|情緒低落|好難受|好沮喪|好心煩|好煩躁|壓力很大|壓力好大|有壓力|壓力大|壓力，+大|默書|dict|dictation|默寫|溫默書|怕默書|不想溫默書|不想默書|怕dict|要dict|聽日dict|今日dict|明天就dict|明天要默書|今日英文默書|英文默書|中文默書|考默書|呈分試|考呈分試|不想考呈分試|溫書溫到|溫唔切|溫唔入腦|考唔好|考試好驚|好緊張|10分緊張|好緊張呀|十分緊張|緊張到|預備默書|好多功課|很多功課|好多工課|做唔切功課|欠功課|欠帶功課|忘記帶手冊|忘記帶功課|補習好忙|唔想補習|不想補習|去補習|要補習|補課|我唔想補課|不想補課|要補課|托管|學琴|冇得瞓|唔夠時間|趕唔切|趕功課|時間唔夠|眼瞓|眼訓|好眼瞓|好眼訓|唔夠瞓|未瞓夠|冇瞓|沒有睡好|沒有睡飽|好困|很困|很累|我好累|好emo|超級emo|超emo|突然emo|放負|負能量爆棚|好灰|灰到爆|灰到盡頭|灰爆|破防|徹底破防|精神內耗|內耗|厭世|好厭世|厭世臉|擺爛|躺平|人生好難|活著好累|做人好累|做人好難|生無可戀|爆掣|爆g|short咗|個腦hang咗|個腦爆咗|hang機|癲咗|就快癲|精神錯亂|想自閉|自閉|摺埋|想摺埋|匿喺房|不想面對|想逃避|見家長|被見家長|召見家長|驚見家長|罰企|罰企成堂|罰抄|罰留堂|留堂|放學留堂|留堂做功課|記缺點|記大過|記小過|記黑點|記名|照肺|被照肺|被主任鬧|踢出校|留班|好驚留班|留級|沒收手機|沒收手冊|收左我部電話|肥佬|不及格|唔合格|(?<!\d)0分|零分|食蛋|捧蛋|跌band|落band|驚入band 3|派唔到好中學|操卷|做卷|考衰咗|考爛咗|搞砸咗|腦閉塞|唔敢俾家長睇|唔敢俾阿媽簽名|家長簽名|對唔住父母|改分數|生病|生病了|感冒|感冒了|喉嚨.*不適|喉嚨痛|頭痛|頭暈|有一點頭暈|肚痛|胃痛|嘔|發燒|腳扭傷|扭傷了|拉傷了|隻腳受傷|傷口|我的手|沒有外套|無外套|好凍|無食早餐|未食早餐|好肚餓|冇早餐食|很不舒服|唔舒服|身體不適|不想上課|不想返學|不想開學|還沒放假|不想去|煩死了|idk bruh|punishment|早會答錯問題)|\b(stressed|stressful|under pressure|overwhelmed|breakdown|can't cope|too much homework|tired of studying|feeling stressed|exam stress|afraid of dictation|scared of dictation|nervous about dictation|dictation stress|test stress|afraid of exam|forget to do homework|learning centre|cram school|exhausting schedule|so tired|sleepy|feel exhausted|haven't slept|not enough sleep|very tired|feel sick|feeling sick|sick|injured|headache|stomachache|fever|mental boom|burnt out|burnout|feeling numb|existential dread|can't function|drowning in sadness|detention|failed test|failed exam|fail exam|fail dictation|grounded|scolded by teacher|academic burnout)\b/i;

  const isPositiveComment = (text: string, score: number): boolean => {
    if (score >= 7) {
      if (/(100分|好開心|很開心|开心|超開心|太開心|happy|birthday|生日|旅行|好玩|美食|大滿足|好有成就|不用上補習班|早走.*玩手機|中了大獎|謝謝老師|美味|滿意)/i.test(text)) {
        return true;
      }
    }
    return false;
  };

  const isStressNegated = (text: string): boolean => {
    return /(冇|无|無|没有|沒有|唔覺|不覺得|唔算|不算是|不算|免受).*(壓力|压力|stress)|(壓力|压力|stress).*(不大|唔大|不高|唔高|唔算大|唔算好大|不嚴重|唔嚴重|唔多|不多|減退|減輕|減壓|缓解|舒緩|放鬆|完全無|完全冇)|\b(no|not|without|never|zero)\s+(much\s+)?(stress|pressure|stressed)\b/i.test(text);
  };

  // 4. Serious cases for the day (當日緊急高危個案 - 嚴格僅列出高危危機言論/字詞之個案)
  const seriousCases: SeriousCase[] = [];
  const seenSeriousKeys = new Set<string>();
  const targetRecords = todayReports;

  targetRecords.forEach(r => {
    const cls = String(r.class || r.班別 || '').trim().toUpperCase();
    const sNo = String(r.studentNumber || r.學號 || '').trim();
    if (!cls || !sNo) return;
    const key = `${cls}_${sNo}`;
    if (seenSeriousKeys.has(key)) return;

    const score = parseInt(r.moodScore || r.心情指數 || '0', 10);
    const comment = String(r.comment || r.有事情想向老師分享 || r.學生留言 || '').trim();
    const nlp = analyzeTextNlp(comment);

    // CRITICAL REQUIREMENT: Only show students with truly dangerous crisis comments (suicide, extreme violence, death, trauma)
    if (!isDangerousCrisisComment(comment, nlp)) {
      return;
    }

    seenSeriousKeys.add(key);
    const roster = findStudentByClassAndNumber(cls, sNo);
    const chineseName = roster?.chineseName || r.chineseName || r.studentName || `${sNo}號同學`;
    const englishName = roster?.englishName || r.englishName || '';
    const studentId = roster?.studentId || r.studentId || '';

    let reason = '';
    if (nlp.level === 'red') {
      reason = `🚨 觸發紅色高危言論 (${nlp.matchedRuleSummary || '重大危機識別'})`;
    } else if (/(死|去世|過世|離世|喪親|過身|出殯|喪禮|passed away)/i.test(comment)) {
      reason = `🕊️ 特殊身心/家庭重大事件 (喪親哀傷留言)`;
    } else if (/(入院|住院|在醫院|在医院|急症|ICU|手術|病重|病危|中風|hospital|surgery)/i.test(comment)) {
      reason = `🏥 親友健康/重大變故 (住院、急症或重病)`;
    } else if (/(流血|流曬血|受傷|骨折|急症室|叫白車|救護車)/.test(comment)) {
      reason = `🩹 身體傷痛/意外事故受傷 (急症處理關注)`;
    } else if (/(被打|打我|家暴|虐待|虐打|非禮|性侵|恐嚇|勒索|欺凌|bully)/i.test(comment)) {
      reason = `⚠️ 疑似霸凌或暴力傷害 (即時保護)`;
    } else {
      reason = `🚨 重大身心或言論危機`;
    }

    seriousCases.push({
      class: cls,
      studentNo: sNo,
      chineseName,
      englishName,
      studentId,
      currentMood: score > 0 ? score : 1,
      reason,
      urgency: 'CRITICAL',
      comment,
      aiSuggestedAction: '高危緊急！請班主任與駐校社工於第一小息展開 1 對 1 溫暖面談，啟動危機支援與跟進機制。'
    });
  });

  seriousCases.sort((a, b) => a.currentMood - b.currentMood);

  // 4b. Attention cases for the day (今日需要關注／溫馨關懷名冊 - 壓力、朋友、家庭、想同班主任傾訴)
  const attentionCases: AttentionCase[] = [];
  const seenAttentionKeys = new Set<string>();

  targetRecords.forEach(r => {
    const cls = String(r.class || r.班別 || '').trim().toUpperCase();
    const sNo = String(r.studentNumber || r.學號 || '').trim();
    if (!cls || !sNo) return;
    const key = `${cls}_${sNo}`;
    if (seenSeriousKeys.has(key) || seenAttentionKeys.has(key)) return;

    const score = parseInt(r.moodScore || r.心情指數 || '0', 10);
    const comment = String(r.comment || r.有事情想向老師分享 || r.學生留言 || '').trim();
    if (!comment) return;

    // CRITICAL USER DIRECTIVE: Do not include the exact quote "今天感覺有些疲倦" in the detection system
    // because it is one of the canned comments that students can just press to input in the student terminal
    const isExactCannedFatigue = /^(😴\s*)?今天感覺有些疲倦(\s*😴)?[\s,.，。~！!x0-9zZ]*$/i.test(comment.trim());
    if (isExactCannedFatigue) {
      return;
    }

    // Dual-Signal Protection: If positive context dominates with high mood (>= 7), don't flag as Attention
    if (isPositiveComment(comment, score)) {
      return;
    }

    let category: AttentionCategory | null = null;
    let categoryLabel = '';
    let reason = '';
    let aiSuggestedAction = '';

    if (talkToTeacherRegex.test(comment)) {
      category = 'TALK_TO_TEACHER';
      categoryLabel = '💬 想找班主任傾訴';
      reason = '學生主動表達想與老師或社工傾談/尋求關懷';
      aiSuggestedAction = '學生主動表達傾訴意願，建議班主任或輔導老師於今日小息安排溫暖面談，傾聽其心事。';
    } else if (friendshipRegex.test(comment)) {
      category = 'FRIENDSHIP';
      categoryLabel = '🤝 朋友/同儕相處';
      reason = '留言反映同儕爭執、被冷落或社交人際困擾';
      aiSuggestedAction = '學生提及同儕人際或朋友相處困擾，建議班主任暗中觀察小組互動，促進正向友誼支持。';
    } else if (familyRegex.test(comment)) {
      category = 'FAMILY';
      categoryLabel = '🏡 家庭/生活關懷';
      reason = '留言反映家庭日常衝突、家人不適或想家';
      aiSuggestedAction = '學生反映家庭日常生活困擾或思念家人，建議班主任留意其情緒起伏，適時給予關懷支援。';
    } else if (!isStressNegated(comment) && stressRegex.test(comment)) {
      category = 'STRESS';
      categoryLabel = '💛 學業/身心壓力';
      if (/(生病|感冒|不適|喉嚨|頭痛|頭暈|肚痛|胃痛|嘔|發燒|腳扭傷|拉傷|傷口|手|早餐|外套)/.test(comment)) {
        reason = '留言反映身體不適、輕微受傷或生活照顧需求 (身心關注)';
        aiSuggestedAction = '學生反映身體不適或生活照護需求，請班主任留意其身體狀況，必要時通知家長或校務處支援。';
      } else if (/(默書|dict|dictation|呈分試|溫書|考試|功課|工課|補習|補課|托管)/i.test(comment)) {
        reason = '留言反映默書、測考或課後補習日程繁重';
        aiSuggestedAction = '學生反映面臨默書或課業負擔，建議班主任適時予以肯定鼓勵，引導 4Rs 放鬆身心。';
      } else {
        reason = '留言反映學業、睡眠不足或身心受壓';
        aiSuggestedAction = '學生反映身心疲累或壓力，建議班主任關懷其作息與情緒，給予溫暖支持。';
      }
    } else if (score <= 4 && comment.length > 0) {
      // Dual-signal low mood (<= 4分) auto-escalation for ambiguous or cryptic comments
      // Strip quick tags so purely preset tags do not escalate
      const nonCannedText = comment
        .replace(/(🌈\s*)?今天學到新知識/g, '')
        .replace(/(⚽\s*)?操場玩得好開心/g, '')
        .replace(/(🍱\s*)?午餐美味大滿足/g, '')
        .replace(/(🎨\s*)?視藝手作好有成就/g, '')
        .replace(/(😴\s*)?今天感覺有些疲倦(\s*😴)?/g, '')
        .replace(/[，,。.\s~！!]/g, '')
        .trim();

      if (nonCannedText.length > 0) {
        category = 'STRESS';
        categoryLabel = '💛 學業/身心壓力';
        reason = `自評低落 (${score}分) 伴隨留言，反映潛在情緒低落或生活困擾`;
        aiSuggestedAction = `學生自評僅 ${score} 分並留言抒發，建議班主任在今日第一節小息主動給予關懷，探詢是否遇到困難。`;
      }
    }

    if (category) {
      seenAttentionKeys.add(key);
      const roster = findStudentByClassAndNumber(cls, sNo);
      const chineseName = roster?.chineseName || r.chineseName || r.studentName || `${sNo}號同學`;
      const englishName = roster?.englishName || r.englishName || '';
      const studentId = roster?.studentId || r.studentId || '';

      attentionCases.push({
        class: cls,
        studentNo: sNo,
        chineseName,
        englishName,
        studentId,
        currentMood: score > 0 ? score : 3,
        category,
        categoryLabel,
        reason,
        comment,
        aiSuggestedAction
      });
    }
  });

  // Sort Attention Cases: TALK_TO_TEACHER first, then STRESS, FRIENDSHIP, FAMILY, then by mood asc
  const categoryPriority: Record<AttentionCategory, number> = {
    TALK_TO_TEACHER: 1,
    STRESS: 2,
    FRIENDSHIP: 3,
    FAMILY: 4
  };
  attentionCases.sort((a, b) => {
    const prioA = categoryPriority[a.category] || 99;
    const prioB = categoryPriority[b.category] || 99;
    if (prioA !== prioB) return prioA - prioB;
    return a.currentMood - b.currentMood;
  });

  // Unified priorityStudents list for backward compatibility
  const priorityStudents: StudentCarePriority[] = [];
  const addedPriorityKeys = new Set<string>();

  seriousCases.forEach(sc => {
    const key = `${sc.class}_${sc.studentNo}`;
    if (!addedPriorityKeys.has(key)) {
      addedPriorityKeys.add(key);
      priorityStudents.push({
        class: sc.class,
        studentNo: sc.studentNo,
        chineseName: sc.chineseName,
        englishName: sc.englishName,
        studentId: sc.studentId,
        currentMood: sc.currentMood,
        reason: sc.reason,
        urgency: sc.urgency,
        recentScores: [sc.currentMood],
        studentComment: sc.comment,
        aiSuggestedAction: sc.aiSuggestedAction
      });
    }
  });

  attentionCases.forEach(ac => {
    const key = `${ac.class}_${ac.studentNo}`;
    if (!addedPriorityKeys.has(key)) {
      addedPriorityKeys.add(key);
      priorityStudents.push({
        class: ac.class,
        studentNo: ac.studentNo,
        chineseName: ac.chineseName,
        englishName: ac.englishName,
        studentId: ac.studentId,
        currentMood: ac.currentMood,
        reason: ac.reason,
        urgency: 'ATTENTION',
        recentScores: [ac.currentMood],
        studentComment: ac.comment,
        aiSuggestedAction: ac.aiSuggestedAction || ''
      });
    }
  });

  consecutiveLowStudents.forEach(cl => {
    const key = `${cl.class}_${cl.studentNo}`;
    if (!addedPriorityKeys.has(key)) {
      addedPriorityKeys.add(key);
      priorityStudents.push({
        class: cl.class,
        studentNo: cl.studentNo,
        chineseName: cl.chineseName,
        englishName: cl.englishName,
        studentId: cl.studentId,
        currentMood: cl.scores[cl.scores.length - 1] || 2,
        reason: cl.reason,
        urgency: cl.urgency,
        recentScores: cl.scores,
        studentComment: cl.comments[cl.comments.length - 1] || '',
        aiSuggestedAction: cl.aiSuggestedAction
      });
    }
  });

  // 5. Prompt Gemini Spark for Executive Briefing
  const systemPrompt = `你是天主教善導小學 (Good Counsel Catholic Primary School) 專屬的學生身心靈健康與 4Rs AI 首席輔導總監『Gemini Spark』。
學校理念融合天主教核心價值（真理、義德、愛德、生命、家庭）及教育局 4Rs 全人身心靈健康框架（Rest, Relaxation, Relationship, Resilience）。
你的任務是針對全校每日晨間學生情緒數據，為校長、副校長、輔導主任與社工撰寫一份高規格、專業、溫暖且具前瞻性的「校園心靈健康每日晨報」。

請以嚴格的合法 JSON 格式回傳（勿包含 Markdown 語法或任何外部文字）：
{
  "executiveSummary": "120-180 字的全校晨間心理健康氣候總結，剖析學生整體心態與值得注意的結構性趨勢",
  "keyObservations": [
    "觀察點 1：年級或群體心理動向",
    "觀察點 2：同儕人際或抗逆力表徵",
    "觀察點 3：學業測考或身心休息負荷"
  ],
  "priorityInterventions": [
    "行動指引 1：針對高危同學的第一時間實體介入建議",
    "行動指引 2：針對關注個案（壓力/同儕/家庭/想找老師傾訴）的班主任協同溫暖關懷",
    "行動指引 3：全校性正向防護網之部署"
  ]
}`;

  const userStatsPrompt = `報告日期：${dateStr}
全校今日填報總人次：${todayReports.length} 人次
全校平均心靈健康指數：${overallSchoolAvgMood > 0 ? `${overallSchoolAvgMood} / 10.0` : '尚未有學生填報'}
全校 ${STANDARD_SCHOOL_CLASSES.length} 班級提交狀況：已提交 ${STANDARD_SCHOOL_CLASSES.length - unsubmittedClasses.length} 班，尚未提交 ${unsubmittedClasses.length} 班 (${unsubmittedClasses.join(', ') || '無'})
當日緊急高危個案人數：${seriousCases.length} 人
今日需要關注/溫馨關懷名冊人數：${attentionCases.length} 人 (涵蓋學業與身心壓力、朋友人際、家庭生活、想找班主任傾訴)
連續 3 個上課日自評 ≤ 3 分關注人數：${consecutiveLowStudents.length} 人

各班級提交與得分概況：
${classStats.map(c => `- ${c.class}班: ${c.totalSubmissions} 人登記, 平均分 ${c.totalSubmissions > 0 ? c.avgMood : '未提交'}, 連續三天低落人數(<3分) ${c.lowMoodCount}`).join('\n')}

當日緊急高危個案列表：
${seriousCases.slice(0, 8).map(s => `[${s.class}班 ${s.studentNo}號 ${s.chineseName}] 心情:${s.currentMood}/10 | 危機:${s.reason} | 留言:「${s.comment}」`).join('\n')}

今日需要關注/溫馨關懷名冊列表 (學業壓力/朋友人際/家庭心事/想找班主任傾訴)：
${attentionCases.slice(0, 10).map(s => `[${s.class}班 ${s.studentNo}號 ${s.chineseName}] 心情:${s.currentMood}/10 | 類別:${s.categoryLabel} | 留言:「${s.comment}」`).join('\n')}

連續 3 上課日 ≤ 3 分個案：
${consecutiveLowStudents.slice(0, 5).map(s => `[${s.class}班 ${s.studentNo}號 ${s.chineseName}] 連續${s.streakCount}天≤3分 | 走向:${s.scores.join('->')} | 最新留言:「${s.comments[s.comments.length - 1] || ''}」`).join('\n')}
`;

  const isAfternoon = slot === '13:00';
  const reportTitle = isAfternoon
    ? '☀️ 全校學生心靈健康與 4Rs 每日午後追蹤報告 (13:00 全校數據匯總)'
    : '🌅 全校學生心靈健康與 4Rs 每日晨間情報 (09:00 全校數據匯總)';

  let executiveSummary = isAfternoon
    ? `今日全校心靈健康截至午後整體指數維持在 ${overallSchoolAvgMood} 分的良好水準。低年級學生展現高度活力，部分中高年級學生經半日作息後出現零星疲態或情緒起伏，建議把握午後小息及午膳時段予以持續關懷。`
    : `今日全校心靈健康整體指數維持在 ${overallSchoolAvgMood} 分的良好水準。低年級學生展現高度活力，部分中高年級學生因課業及日常挑戰出現零星低分情緒，需持續藉由 4Rs 活動予以舒緩。`;
  let keyObservations = [
    `全校共 ${STANDARD_SCHOOL_CLASSES.length} 個班級中，今日已有 ${STANDARD_SCHOOL_CLASSES.length - unsubmittedClasses.length} 班完成簽到${unsubmittedClasses.length > 0 ? `，尚有 ${unsubmittedClasses.join(', ')} 班待完成` : '，達成 100% 班級提交'}。`,
    `今日共標記出 ${seriousCases.length} 位當日嚴重高危個案、${attentionCases.length} 位需要關注/溫馨身心關懷同學（涵蓋學業壓力、同儕相處、家庭困擾或主動想找班主任傾訴）及 ${consecutiveLowStudents.length} 位連續 3 上課日 ≤ 3 分同學，已啟動分級關顧行動。`,
    '建議加強宣導 Rest (充足睡眠) 與 Relaxation (放鬆減壓)，協助學生排解日常緊張。'
  ];
  let priorityInterventions = [
    '請嚴重高危個案之班主任與駐校社工於今日小息前展開即時 1 對 1 關懷面談。',
    '針對需要關注名冊同學（壓力、朋友、家庭、想同班主任傾訴），請班主任抽空給予溫暖關切或非正式傾談。',
    '輔導組協同檢視連續低分學生名冊，評估是否需要家庭連繫或心理支援。'
  ];

  try {
    const rawAiOutput = await callGeminiSpark(userStatsPrompt, systemPrompt);
    const cleanJson = rawAiOutput.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    if (parsed.executiveSummary) executiveSummary = parsed.executiveSummary;
    if (Array.isArray(parsed.keyObservations) && parsed.keyObservations.length > 0) keyObservations = parsed.keyObservations;
    if (Array.isArray(parsed.priorityInterventions) && parsed.priorityInterventions.length > 0) priorityInterventions = parsed.priorityInterventions;
  } catch (aiErr) {
    console.warn('Gemini Daily Report generation used template fallback:', aiErr);
  }

  return {
    reportId: `daily_report_${dateStr}_${slot.replace(':', '')}_${Date.now()}`,
    reportDate: dateStr,
    reportSlot: slot,
    reportTitle,
    generatedAt: new Date().toISOString(),
    totalSubmissions: todayReports.length > 0 ? todayReports.length : activePool.length,
    overallSchoolAvgMood,
    highRiskCount: seriousCases.length,
    consecutiveLowCount: consecutiveLowStudents.length,
    attentionCount: attentionCases.length,
    gradeStats,
    classStats,
    unsubmittedClasses,
    consecutiveLowStudents,
    seriousCases,
    attentionCases,
    priorityStudents,
    executiveSummary,
    keyObservations,
    priorityInterventions,
    status: 'generated'
  };
}

/**
 * Render publication-grade responsive HTML email for Daily Morning Report
 * Includes:
 * 1. Score of each class (全校各班級評分與登記狀況)
 * 2. Classes that haven't submitted (今日尚未完成提交之班級)
 * 3. Students that have inserted <= 3 for three consecutive school days (連續 3 個上課日評分 ≤ 3 分學生)
 * 4. Serious cases for the day (當日嚴重/高危個案)
 */
export function buildDailyMorningReportHtml(report: DailyMorningReport, customTitle?: string): string {
  const unsubmittedClasses = report.unsubmittedClasses || [];
  const classStats = report.classStats || [];
  const seriousCases = report.seriousCases || [];
  const attentionCases = report.attentionCases || [];
  const consecutiveLowStudents = report.consecutiveLowStudents || [];

  const isAfternoon = report.reportSlot === '13:00' || (report.reportTitle && report.reportTitle.includes('午後'));
  const title = customTitle || report.reportTitle || (isAfternoon ? '☀️ 全校學生心靈健康與 4Rs 每日午後追蹤報告 (13:00 全校數據匯總)' : '🌅 全校學生心靈健康與 4Rs 每日晨間情報 (09:00 全校數據匯總)');
  const periodBadge = isAfternoon ? '午後數據追蹤 (13:00)' : '晨間數據匯總 (09:00)';
  const bannerGradient = isAfternoon 
    ? 'linear-gradient(135deg, #0F766E 0%, #115E59 50%, #134E4A 100%)' 
    : 'linear-gradient(135deg, #1E1B4B 0%, #312E81 50%, #4338CA 100%)';

  // Helper for score color
  const getScoreColor = (score: number) => {
    if (score >= 7.5) return '#059669'; // Green
    if (score >= 6.0) return '#D97706'; // Amber
    if (score > 0) return '#DC2626';    // Red
    return '#64748B';                   // Grey
  };

  const getScoreBg = (score: number) => {
    if (score >= 7.5) return '#ECFDF5';
    if (score >= 6.0) return '#FFFBEB';
    if (score > 0) return '#FEF2F2';
    return '#F1F5F9';
  };

  // Helper for attention category styling
  const getCategoryBadgeStyle = (category: AttentionCategory) => {
    switch (category) {
      case 'TALK_TO_TEACHER':
        return { bg: '#ECFDF5', border: '#A7F3D0', color: '#065F46', text: '💬 想找班主任傾訴' };
      case 'STRESS':
        return { bg: '#FFFBEB', border: '#FDE68A', color: '#92400E', text: '💛 學業/身心壓力' };
      case 'FRIENDSHIP':
        return { bg: '#F0F9FF', border: '#BAE6FD', color: '#0369A1', text: '🤝 朋友/同儕相處' };
      case 'FAMILY':
        return { bg: '#F5F3FF', border: '#DDD6FE', color: '#5B21B6', text: '🏡 家庭/生活關懷' };
      default:
        return { bg: '#F1F5F9', border: '#CBD5E1', color: '#334155', text: '💛 溫馨身心關懷' };
    }
  };

  // 1. SECTION: Unsubmitted Classes HTML
  const unsubmittedHtml = unsubmittedClasses.length > 0 ? `
    <div style="background-color: #FEF2F2; border-left: 5px solid #EF4444; border: 1px solid #FECACA; border-radius: 12px; padding: 16px 20px; margin-bottom: 24px;">
      <div style="display: flex; align-items: center; justify-content: space-between;">
        <h3 style="margin: 0; font-size: 14px; font-weight: 800; color: #991B1B;">
          ⚠️ 今日尚未完成提交之班級 (共 ${unsubmittedClasses.length} 班)
        </h3>
        <span style="font-size: 11px; background-color: #FEE2E2; color: #991B1B; padding: 3px 8px; border-radius: 6px; font-weight: bold;">
          全校完成率 ${(((STANDARD_SCHOOL_CLASSES.length - unsubmittedClasses.length) / STANDARD_SCHOOL_CLASSES.length) * 100).toFixed(0)}% (${STANDARD_SCHOOL_CLASSES.length - unsubmittedClasses.length}/${STANDARD_SCHOOL_CLASSES.length} 班已完成)
        </span>
      </div>
      <div style="margin-top: 10px;">
        ${unsubmittedClasses.map(c => `
          <span style="display: inline-block; padding: 5px 12px; background: #FFFFFF; border: 1px solid #F87171; border-radius: 6px; font-size: 13px; font-weight: 800; color: #B91C1C; margin: 3px 6px 3px 0;">
            ${c} 班
          </span>
        `).join('')}
      </div>
      <div style="margin-top: 10px; font-size: 12px; color: #7F1D1D; line-height: 1.4;">
        💡 <strong>溫馨提示：</strong>請相關班主任於今早早讀、早會或第一節班主任課，提醒學生登入花園完成心靈簽到。
      </div>
    </div>
  ` : `
    <div style="background-color: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 12px; padding: 14px 18px; margin-bottom: 24px; text-align: center;">
      <span style="font-size: 13px; font-weight: 800; color: #065F46;">
        🎉 太棒了！全校 ${STANDARD_SCHOOL_CLASSES.length} 班已 100% 全部完成今日晨間心情提交！
      </span>
    </div>
  `;

  // 2. SECTION: Serious Cases of the Day HTML
  const seriousRows = seriousCases.length === 0
    ? '<tr><td colspan="4" style="padding: 16px; text-align: center; color: #059669; font-weight: bold; background: #ECFDF5;">🛡️ 今日全校無重大緊急高危個案，校園心靈防護安全穩健！</td></tr>'
    : seriousCases.map((st, idx) => `
      <tr style="border-bottom: 1px solid #F1F5F9; ${idx % 2 === 1 ? 'background-color: #FFF1F2;' : 'background-color: #FFFFFF;'}">
        <td style="padding: 10px 12px; font-size: 12px; font-weight: 900; color: #991B1B; white-space: nowrap;">
          ${st.class} 班 (${st.studentNo}號)
        </td>
        <td style="padding: 10px 12px; font-size: 12px; font-weight: 800; color: #0F172A; white-space: nowrap;">
          ${st.chineseName}
          ${st.englishName ? `<span style="display: block; font-size: 10px; color: #64748B; font-weight: normal;">${st.englishName}</span>` : ''}
          ${st.studentId ? `<span style="display: block; font-size: 9.5px; color: #94A3B8; font-weight: normal;">學號: ${st.studentId}</span>` : ''}
        </td>
        <td style="padding: 10px 12px; font-size: 13px; font-weight: 900; color: #DC2626; white-space: nowrap; text-align: center;">
          ${st.currentMood} <span style="font-size: 10px; color: #94A3B8;">/ 10</span>
          <div style="font-size: 16px;">${st.currentMood <= 2 ? '😭' : '⚠️'}</div>
        </td>
        <td style="padding: 10px 12px; font-size: 11.5px; color: #334155; line-height: 1.4;">
          <div style="font-weight: 800; color: #B91C1C;">${st.reason}</div>
          <div style="margin-top: 5px; padding: 7px 10px; background: #FFF5F5; border: 1px dashed #FECACA; border-radius: 6px; color: #7F1D1D; font-weight: 600; font-size: 12px;">
            💭 「${st.comment}」
          </div>
        </td>
      </tr>
    `).join('');

  // 2b. SECTION: Attention Cases of the Day HTML (Stress, Friendship, Family, Talk to Teacher)
  const attentionRows = attentionCases.length === 0
    ? '<tr><td colspan="4" style="padding: 16px; text-align: center; color: #059669; font-weight: bold; background: #ECFDF5;">🌱 今日全校未有學生留言反映壓力、人際困擾或求助傾訴，校園氛圍溫馨和睦！</td></tr>'
    : attentionCases.map((st, idx) => {
        const badge = getCategoryBadgeStyle(st.category);
        return `
          <tr style="border-bottom: 1px solid #FEF3C7; ${idx % 2 === 1 ? 'background-color: #FFFDF5;' : 'background-color: #FFFFFF;'}">
            <td style="padding: 10px 12px; font-size: 12px; font-weight: 900; color: #92400E; white-space: nowrap;">
              ${st.class} 班 (${st.studentNo}號)
            </td>
            <td style="padding: 10px 12px; font-size: 12px; font-weight: 800; color: #0F172A; white-space: nowrap;">
              ${st.chineseName}
              ${st.englishName ? `<span style="display: block; font-size: 10px; color: #64748B; font-weight: normal;">${st.englishName}</span>` : ''}
              ${st.studentId ? `<span style="display: block; font-size: 9.5px; color: #94A3B8; font-weight: normal;">學號: ${st.studentId}</span>` : ''}
            </td>
            <td style="padding: 10px 12px; font-size: 13px; font-weight: 900; color: ${getScoreColor(st.currentMood)}; white-space: nowrap; text-align: center;">
              ${st.currentMood} <span style="font-size: 10px; color: #94A3B8;">/ 10</span>
              <div style="font-size: 14px;">${st.currentMood <= 3 ? '😔' : (st.currentMood <= 6 ? '😐' : '🙂')}</div>
            </td>
            <td style="padding: 10px 12px; font-size: 11.5px; color: #334155; line-height: 1.4;">
              <div style="margin-bottom: 5px;">
                <span style="display: inline-block; padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 900; background-color: ${badge.bg}; border: 1px solid ${badge.border}; color: ${badge.color}; margin-right: 6px;">
                  ${badge.text}
                </span>
                <span style="font-size: 11px; color: #64748B; font-weight: bold;">${st.reason}</span>
              </div>
              <div style="padding: 7px 10px; background: #FFFBEB; border: 1px dashed #FDE68A; border-radius: 6px; color: #78350F; font-weight: 600; font-size: 12px;">
                💭 「${st.comment}」
              </div>
              ${st.aiSuggestedAction ? `<div style="margin-top: 4px; font-size: 10.5px; color: #059669; font-weight: 600;">💡 建議：${st.aiSuggestedAction}</div>` : ''}
            </td>
          </tr>
        `;
      }).join('');

  // 3. SECTION: Students with <= 3 for 3 Consecutive School Days HTML
  const consecutiveRows = consecutiveLowStudents.length === 0
    ? '<tr><td colspan="4" style="padding: 16px; text-align: center; color: #059669; font-weight: bold; background: #ECFDF5;">🎉 讚！今日全校無學生出現連續 3 個上課日評分低於或等於 3 分 (≤ 3分) 之情況。</td></tr>'
    : consecutiveLowStudents.map((st, idx) => `
      <tr style="border-bottom: 1px solid #FED7AA; ${idx % 2 === 1 ? 'background-color: #FFFBEB;' : 'background-color: #FFFFFF;'}">
        <td style="padding: 10px 12px; font-size: 12px; font-weight: 900; color: #C2410C; white-space: nowrap;">
          ${st.class} 班 (${st.studentNo}號)
        </td>
        <td style="padding: 10px 12px; font-size: 12px; font-weight: 800; color: #0F172A; white-space: nowrap;">
          ${st.chineseName}
          ${st.englishName ? `<span style="display: block; font-size: 10px; color: #64748B; font-weight: normal;">${st.englishName}</span>` : ''}
        </td>
        <td style="padding: 10px 12px; font-size: 12px; text-align: center; white-space: nowrap;">
          <span style="background: #FDBA74; color: #7C2D12; padding: 4px 8px; border-radius: 6px; font-weight: 900; font-size: 11px;">
            連續 ${st.streakCount} 上課日
          </span>
          <div style="font-size: 10.5px; color: #C2410C; font-weight: bold; margin-top: 4px;">
            ${st.scores.map(s => `${s}分`).join(' → ')}
          </div>
          ${st.dates && st.dates.length > 0 ? `<div style="font-size: 9.5px; color: #94A3B8; margin-top: 2px;">${st.dates.slice(0, 3).join(', ')}</div>` : ''}
        </td>
        <td style="padding: 10px 12px; font-size: 11.5px; color: #431407; line-height: 1.4;">
          ${st.comments && st.comments.filter(Boolean).length > 0
            ? `<div style="padding: 6px 10px; background: #FEF3C7; border: 1px dashed #FDE68A; border-radius: 6px; font-style: italic; color: #78350F;">「${st.comments[st.comments.length - 1]}」</div>`
            : '<div style="color: #94A3B8; font-size: 10px;">(近 3 個上課日均自評低分，未填寫文字留言)</div>'}
        </td>
      </tr>
    `).join('');

  // 4. SECTION: Score of Each Class (24 classes table)
  const classRows = classStats.map((cs, idx) => {
    const isUnsubmitted = cs.totalSubmissions === 0;
    const scoreColor = getScoreColor(cs.avgMood);
    const scoreBg = getScoreBg(cs.avgMood);

    return `
      <tr style="border-bottom: 1px solid #E2E8F0; ${isUnsubmitted ? 'background-color: #FEF2F2;' : (idx % 2 === 1 ? 'background-color: #F8FAFC;' : '')}">
        <td style="padding: 9px 12px; font-size: 12px; font-weight: 900; color: #1E293B;">
          ${cs.class} 班
        </td>
        <td style="padding: 9px 12px; font-size: 12px; text-align: center; font-weight: 700; color: ${isUnsubmitted ? '#DC2626' : '#0F172A'};">
          ${isUnsubmitted ? '<span style="color: #DC2626; font-weight: 900;">0 人 (未交)</span>' : `${cs.totalSubmissions} 人`}
        </td>
        <td style="padding: 9px 12px; font-size: 12px; text-align: center;">
          ${isUnsubmitted 
            ? '<span style="color: #94A3B8; font-weight: bold;">-</span>' 
            : `<span style="display: inline-block; padding: 3px 10px; border-radius: 6px; font-weight: 900; background-color: ${scoreBg}; color: ${scoreColor}; font-size: 13px;">${cs.avgMood.toFixed(1)} <span style="font-size: 9.5px; opacity: 0.8;">/ 10</span></span>`
          }
        </td>
        <td style="padding: 9px 12px; font-size: 12px; text-align: center;">
          ${cs.lowMoodCount > 0 
            ? `<span style="background-color: #FEE2E2; color: #991B1B; padding: 2px 8px; border-radius: 6px; font-weight: 800; font-size: 11px;">⚠️ ${cs.lowMoodCount} 人</span>` 
            : '<span style="color: #10B981; font-weight: bold; font-size: 11px;">0 人</span>'}
        </td>
        <td style="padding: 9px 12px; font-size: 11px; text-align: center;">
          ${cs.status === 'NOT_SUBMITTED' 
            ? '<span style="color: #DC2626; font-weight: 800;">❌ 尚未提交</span>' 
            : (cs.status === 'SUBMITTED' 
              ? '<span style="color: #059669; font-weight: 800;">✅ 已完成</span>' 
              : '<span style="color: #D97706; font-weight: 800;">⏳ 部分提交</span>')}
        </td>
      </tr>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>天主教善導小學 — ${title}</title>
</head>
<body style="margin: 0; padding: 20px; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans TC', sans-serif;">

<div style="max-width: 760px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.08); border: 1px solid #CBD5E1;">
  
  <!-- Header Banner -->
  <div style="background: ${bannerGradient}; padding: 24px; color: #FFFFFF;">
    <div style="font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; color: #A5B4FC; font-weight: 800;">Good Counsel Catholic Primary School 天主教善導小學</div>
    <h1 style="margin: 8px 0 4px 0; font-size: 21px; font-weight: 900; color: #FFFFFF;">${title}</h1>
    <div style="font-size: 12px; color: #C7D2FE;">
      報告日期：<strong>${report.reportDate}</strong> &nbsp;|&nbsp; 報告時段：<strong>${periodBadge}</strong> &nbsp;|&nbsp; 智能生成引擎：<strong>Gemini 2.5 Flash Spark</strong>
    </div>
  </div>

  <!-- Key Metrics Row (Out of 10.0 scale) -->
  <div style="padding: 16px 20px; background: #EEF2FF; border-bottom: 1px solid #E0E7FF; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px;">
    <div style="text-align: center; padding: 6px 10px; background: #FFFFFF; border-radius: 8px; border: 1px solid #C7D2FE; min-width: 100px; flex: 1;">
      <div style="font-size: 9.5px; font-weight: bold; color: #4338CA; text-transform: uppercase;">全校平均幸福感</div>
      <div style="font-size: 20px; font-weight: 900; color: ${getScoreColor(report.overallSchoolAvgMood)}; margin-top: 2px;">
        ${report.overallSchoolAvgMood.toFixed(1)} <span style="font-size: 10px; color: #64748B;">/ 10.0</span>
      </div>
    </div>
    <div style="text-align: center; padding: 6px 10px; background: #FFFFFF; border-radius: 8px; border: 1px solid #C7D2FE; min-width: 100px; flex: 1;">
      <div style="font-size: 9.5px; font-weight: bold; color: #4338CA; text-transform: uppercase;">今日填報總數</div>
      <div style="font-size: 20px; font-weight: 900; color: #1E1B4B; margin-top: 2px;">
        ${report.totalSubmissions} <span style="font-size: 10px; color: #64748B;">人次</span>
      </div>
    </div>
    <div style="text-align: center; padding: 6px 10px; background: #FFFFFF; border-radius: 8px; border: 1px solid #C7D2FE; min-width: 100px; flex: 1;">
      <div style="font-size: 9.5px; font-weight: bold; color: ${unsubmittedClasses.length > 0 ? '#B91C1C' : '#059669'}; text-transform: uppercase;">未提交班級</div>
      <div style="font-size: 20px; font-weight: 900; color: ${unsubmittedClasses.length > 0 ? '#DC2626' : '#059669'}; margin-top: 2px;">
        ${unsubmittedClasses.length} <span style="font-size: 10px; color: #64748B;">/ ${STANDARD_SCHOOL_CLASSES.length} 班</span>
      </div>
    </div>
    <div style="text-align: center; padding: 6px 10px; background: #FFFFFF; border-radius: 8px; border: 1px solid #FECACA; min-width: 100px; flex: 1;">
      <div style="font-size: 9.5px; font-weight: bold; color: #DC2626; text-transform: uppercase;">🚨 當日嚴重個案</div>
      <div style="font-size: 20px; font-weight: 900; color: #DC2626; margin-top: 2px;">
        ${seriousCases.length} <span style="font-size: 10px; color: #F87171;">人</span>
      </div>
    </div>
    <div style="text-align: center; padding: 6px 10px; background: #FFFFFF; border-radius: 8px; border: 1px solid #FDE68A; min-width: 100px; flex: 1;">
      <div style="font-size: 9.5px; font-weight: bold; color: #D97706; text-transform: uppercase;">💛 溫馨身心關懷</div>
      <div style="font-size: 20px; font-weight: 900; color: #D97706; margin-top: 2px;">
        ${attentionCases.length} <span style="font-size: 10px; color: #F59E0B;">人</span>
      </div>
    </div>
    <div style="text-align: center; padding: 6px 10px; background: #FFFFFF; border-radius: 8px; border: 1px solid #FED7AA; min-width: 100px; flex: 1;">
      <div style="font-size: 9.5px; font-weight: bold; color: #C2410C; text-transform: uppercase;">⚠️ 連續 3 日 ≤ 3分</div>
      <div style="font-size: 20px; font-weight: 900; color: #C2410C; margin-top: 2px;">
        ${consecutiveLowStudents.length} <span style="font-size: 10px; color: #F97316;">人</span>
      </div>
    </div>
  </div>

  <div style="padding: 24px;">

    <!-- 1. REQUIREMENT: 尚未提交之班級 (Classes that haven't submitted) -->
    ${unsubmittedHtml}

    <!-- 2. REQUIREMENT: 當日嚴重/高危個案 (Serious cases for the day) -->
    <div style="margin-bottom: 26px; border: 1px solid #FECACA; border-radius: 14px; overflow: hidden; background: #FFFFFF;">
      <div style="background: linear-gradient(135deg, #DC2626 0%, #B91C1C 100%); color: #FFFFFF; padding: 12px 18px; display: flex; justify-content: space-between; align-items: center;">
        <h3 style="margin: 0; font-size: 14px; font-weight: 900;">
          🚨 第一部分：今日當日嚴重 / 緊急高危個案名冊 (${seriousCases.length} 位同學)
        </h3>
        <span style="font-size: 11px; background: rgba(255,255,255,0.25); padding: 2px 8px; border-radius: 6px; font-weight: bold;">
          晨讀 / 第一小息實體關懷
        </span>
      </div>
      <div style="overflow-x: auto;">
        <table style="width: 100%; border-collapse: collapse; text-align: left;">
          <thead>
            <tr style="background: #FEF2F2; color: #991B1B; font-size: 10.5px; text-transform: uppercase;">
              <th style="padding: 9px 12px; width: 18%;">班級 / 座號</th>
              <th style="padding: 9px 12px; width: 22%;">學生姓名</th>
              <th style="padding: 9px 12px; width: 14%; text-align: center;">今日心情</th>
              <th style="padding: 9px 12px; width: 46%;">觸發危險言論與留言原文</th>
            </tr>
          </thead>
          <tbody>
            ${seriousRows}
          </tbody>
        </table>
      </div>
    </div>

    <!-- 2b. REQUIREMENT: 今日需要關注/溫馨身心與人際關懷名冊 (Students Requiring Attention) -->
    <div style="margin-bottom: 26px; border: 1px solid #FDE68A; border-radius: 14px; overflow: hidden; background: #FFFFFF;">
      <div style="background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%); color: #FFFFFF; padding: 12px 18px; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <h3 style="margin: 0; font-size: 14px; font-weight: 900;">
            💛 第二部分：今日需要關注／溫馨身心與人際關懷名冊 (${attentionCases.length} 位同學)
          </h3>
          <div style="font-size: 10.5px; color: #FEF3C7; margin-top: 2px;">
            涵蓋學業壓力 (Stress)、同儕朋友 (Friendship)、家庭生活 (Family)、想找班主任傾訴 (Want to talk to teacher)
          </div>
        </div>
        <span style="font-size: 11px; background: rgba(255,255,255,0.25); padding: 2px 8px; border-radius: 6px; font-weight: bold; white-space: nowrap;">
          小息溫暖傾聽
        </span>
      </div>
      <div style="overflow-x: auto;">
        <table style="width: 100%; border-collapse: collapse; text-align: left;">
          <thead>
            <tr style="background: #FFFDF5; color: #92400E; font-size: 10.5px; text-transform: uppercase;">
              <th style="padding: 9px 12px; width: 16%;">班級 / 座號</th>
              <th style="padding: 9px 12px; width: 20%;">學生姓名</th>
              <th style="padding: 9px 12px; width: 14%; text-align: center;">今日心情</th>
              <th style="padding: 9px 12px; width: 50%;">關注類別與留言原文</th>
            </tr>
          </thead>
          <tbody>
            ${attentionRows}
          </tbody>
        </table>
      </div>
    </div>

    <!-- 3. REQUIREMENT: 連續 3 個上課日評分 <= 3 分 (Students with <= 3 for 3 consecutive school days) -->
    <div style="margin-bottom: 26px; border: 1px solid #FED7AA; border-radius: 14px; overflow: hidden; background: #FFFFFF;">
      <div style="background: linear-gradient(135deg, #EA580C 0%, #C2410C 100%); color: #FFFFFF; padding: 12px 18px; display: flex; justify-content: space-between; align-items: center;">
        <h3 style="margin: 0; font-size: 14px; font-weight: 900;">
          📉 第三部分：連續 3 個上課日自評 &le; 3 分學生追蹤 (${consecutiveLowStudents.length} 位同學)
        </h3>
        <span style="font-size: 11px; background: rgba(255,255,255,0.25); padding: 2px 8px; border-radius: 6px; font-weight: bold;">
          僅計上課日 (週一至五)
        </span>
      </div>
      <div style="overflow-x: auto;">
        <table style="width: 100%; border-collapse: collapse; text-align: left;">
          <thead>
            <tr style="background: #FFFBEB; color: #92400E; font-size: 10.5px; text-transform: uppercase;">
              <th style="padding: 9px 12px; width: 18%;">班級 / 座號</th>
              <th style="padding: 9px 12px; width: 22%;">學生姓名</th>
              <th style="padding: 9px 12px; width: 22%; text-align: center;">連續歷程走向</th>
              <th style="padding: 9px 12px; width: 38%;">填報紀錄與最新留言原文</th>
            </tr>
          </thead>
          <tbody>
            ${consecutiveRows}
          </tbody>
        </table>
      </div>
    </div>

    <!-- 4. REQUIREMENT: 全校各班級評分與登記完整狀況 (Score of each class) -->
    <div style="margin-bottom: 26px; border: 1px solid #CBD5E1; border-radius: 14px; overflow: hidden; background: #FFFFFF;">
      <div style="background: linear-gradient(135deg, #0F766E 0%, #047857 100%); color: #FFFFFF; padding: 12px 18px; display: flex; justify-content: space-between; align-items: center;">
        <h3 style="margin: 0; font-size: 14px; font-weight: 900;">
          📊 第四部分：全校各班級評分與填報狀態 (共 ${STANDARD_SCHOOL_CLASSES.length} 班)
        </h3>
        <span style="font-size: 11px; background: rgba(255,255,255,0.25); padding: 2px 8px; border-radius: 6px; font-weight: bold;">
          1A 至 6D 完整名冊 (本年度一年級為 1A, 1B, 1C)
        </span>
      </div>
      <div style="overflow-x: auto;">
        <table style="width: 100%; border-collapse: collapse; text-align: left;">
          <thead>
            <tr style="background: #F1F5F9; color: #475569; font-size: 10.5px; text-transform: uppercase;">
              <th style="padding: 8px 12px; width: 16%;">班級</th>
              <th style="padding: 8px 12px; width: 18%; text-align: center;">今日填報人數</th>
              <th style="padding: 8px 12px; width: 22%; text-align: center;">班級平均心靈指數</th>
              <th style="padding: 8px 12px; width: 26%; text-align: center;">連續三天低落人數 (&lt;3分)</th>
              <th style="padding: 8px 12px; width: 18%; text-align: center;">登記狀態</th>
            </tr>
          </thead>
          <tbody>
            ${classRows}
          </tbody>
        </table>
      </div>
    </div>

    <!-- 5. Executive Summary & Gemini Insights -->
    <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 14px; padding: 18px 20px; margin-bottom: 24px;">
      <h3 style="margin: 0 0 10px 0; font-size: 14px; font-weight: 900; color: #1E293B;">
        🤖 Gemini Spark 晨間校園心靈宏觀總評
      </h3>
      <div style="border-left: 4px solid #4F46E5; padding-left: 14px; font-size: 12.5px; line-height: 1.6; color: #334155; margin-bottom: 14px;">
        ${report.executiveSummary}
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
        <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px 14px;">
          <h4 style="margin: 0 0 6px 0; font-size: 11.5px; font-weight: 800; color: #0284C7;">📌 重點觀察指標 (Key Insights)</h4>
          <ul style="margin: 0; padding-left: 16px; font-size: 11px; color: #475569; line-height: 1.5;">
            ${report.keyObservations.map(o => `<li>${o}</li>`).join('')}
          </ul>
        </div>
        <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px 14px;">
          <h4 style="margin: 0 0 6px 0; font-size: 11.5px; font-weight: 800; color: #16A34A;">🛡️ 今日輔導處置指引 (Action Items)</h4>
          <ul style="margin: 0; padding-left: 16px; font-size: 11px; color: #475569; line-height: 1.5;">
            ${report.priorityInterventions.map(i => `<li>${i}</li>`).join('')}
          </ul>
        </div>
      </div>
    </div>

  </div>

  <!-- Footer -->
  <div style="padding: 16px 24px; background: #F8FAFC; text-align: center; color: #94A3B8; font-size: 11px; border-top: 1px solid #E2E8F0;">
    天主教善導小學 Good Counsel Catholic Primary School • 學生身心靈健康全方位守護系統<br>
    此晨報由 Gemini Spark 智能系統每日清晨自動彙整發送。若有任何急迫狀況，請逕洽學校輔導組及社工室。
  </div>

</div>

</body>
</html>`;
}
