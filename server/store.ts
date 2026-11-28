import fs from 'fs';
import path from 'path';
import type {
  ChatMessage,
  DailyStressPoint,
  ExamCategory,
  ExamGrade,
  FollowUpState,
  MicroGoal,
  MicroGoalStatus,
  MoodKey,
  PdrNote,
  PdrStatus,
  StressorCategory,
  StudentPublicState,
  StudentSummaryOption,
  TeacherDashboardPayload,
  TeacherStudentRecord,
  UpcomingExam,
} from '../src/types.ts';

interface InternalStudentRecord {
  id: string;
  kvkkCode: string;
  name: string;
  gradeLevel: '9' | '10' | '11' | '12';
  gradeLabel: string;
  streakDays: number;
  currentMood: MoodKey;
  primaryStressor: StressorCategory;
  lastActiveLabel: string;
  followUpState: FollowUpState;
  chatHistory: ChatMessage[];
  microGoals: MicroGoal[];
  upcomingExams?: UpcomingExam[];
  examGrades?: ExamGrade[];
  rawDailySeries: Array<{
    date: string;
    label: string;
    rawStress: number;
    mood: MoodKey;
  }>;
  stressorCounts: Record<StressorCategory, number>;
  notes: PdrNote[];
}

interface StoreData {
  schoolName: string;
  counselorName: string;
  counselorTitle: string;
  alertThreshold: number;
  students: InternalStudentRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'ozben-store.json');

const TR_MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

function formatShortDateLabel(isoDate: string): string {
  const [, monthStr, dayStr] = isoDate.split('-');
  const m = Number(monthStr) - 1;
  const d = Number(dayStr);
  return `${d} ${TR_MONTHS[m] ?? ''}`;
}

function buildDateWindow(days: number): Array<{ date: string; label: string }> {
  const base = new Date('2026-11-28T10:00:00Z');
  const result: Array<{ date: string; label: string }> = [];
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(base);
    dt.setUTCDate(base.getUTCDate() - i);
    const iso = dt.toISOString().slice(0, 10);
    result.push({ date: iso, label: formatShortDateLabel(iso) });
  }
  return result;
}

function addDaysToTodayIso(daysAhead: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysAhead);
  return dt.toISOString().slice(0, 10);
}

function getDefaultExamsForGrade(gradeLevel: '9' | '10' | '11' | '12'): UpcomingExam[] {
  if (gradeLevel === '12' || gradeLevel === '11') {
    return [
      {
        id: `ex-default-${gradeLevel}-1`,
        title: 'Matematik 2. Yazılı',
        date: addDaysToTodayIso(9),
        category: 'Okul Sınavı',
      },
      {
        id: `ex-default-${gradeLevel}-2`,
        title: 'TYT Genel Deneme',
        date: addDaysToTodayIso(16),
        category: 'YKS',
      },
    ];
  }
  return [
    {
      id: `ex-default-${gradeLevel}-1`,
      title: 'Türk Dili ve Edebiyatı Yazılısı',
      date: addDaysToTodayIso(7),
      category: 'Okul Sınavı',
    },
    {
      id: `ex-default-${gradeLevel}-2`,
      title: 'Fizik Ortak Sınav',
      date: addDaysToTodayIso(14),
      category: 'Okul Sınavı',
    },
  ];
}

function ensureStudentExams(student: InternalStudentRecord): UpcomingExam[] {
  if (!student.upcomingExams) {
    student.upcomingExams = getDefaultExamsForGrade(student.gradeLevel);
  }
  return [...student.upcomingExams].sort((a, b) => a.date.localeCompare(b.date));
}

function getDefaultGradesForStudent(student: InternalStudentRecord): ExamGrade[] {
  const presets: Record<string, ExamGrade[]> = {
    'stu-elif': [
      { id: 'gr-elif-1', subject: 'Matematik', examName: '1. Yazılı', score: 54, dateLabel: '14 Kas' },
      { id: 'gr-elif-2', subject: 'Edebiyat', examName: '1. Yazılı', score: 88, dateLabel: '18 Kas' },
      { id: 'gr-elif-3', subject: 'Fizik', examName: '1. Yazılı', score: 62, dateLabel: '21 Kas' },
      { id: 'gr-elif-4', subject: 'İngilizce', examName: '1. Yazılı', score: 92, dateLabel: '24 Kas' },
    ],
    'stu-kerem': [
      { id: 'gr-kerem-1', subject: 'Kimya', examName: '1. Yazılı', score: 49, dateLabel: '16 Kas' },
      { id: 'gr-kerem-2', subject: 'Tarih', examName: '1. Yazılı', score: 82, dateLabel: '20 Kas' },
      { id: 'gr-kerem-3', subject: 'Matematik', examName: '1. Yazılı', score: 68, dateLabel: '23 Kas' },
    ],
  };

  if (presets[student.id]) return presets[student.id];

  return [
    { id: `gr-${student.id}-1`, subject: 'Matematik', examName: '1. Yazılı', score: 74, dateLabel: '15 Kas' },
    { id: `gr-${student.id}-2`, subject: 'Edebiyat', examName: '1. Yazılı', score: 86, dateLabel: '19 Kas' },
    { id: `gr-${student.id}-3`, subject: 'Fizik', examName: '1. Yazılı', score: 58, dateLabel: '22 Kas' },
  ];
}

function ensureStudentGrades(student: InternalStudentRecord): ExamGrade[] {
  if (!student.examGrades) {
    student.examGrades = getDefaultGradesForStudent(student);
  }
  return student.examGrades;
}

export function computeMovingAverageSeries(
  series: Array<{ date: string; label: string; rawStress: number; mood: MoodKey }>
): DailyStressPoint[] {
  const alpha = 0.35;
  let prevEma = series[0]?.rawStress ?? 5;

  return series.map((item, idx) => {
    const start4 = Math.max(0, idx - 3);
    const slice4 = series.slice(start4, idx + 1);
    const sma4 = slice4.reduce((acc, cur) => acc + cur.rawStress, 0) / Math.max(1, slice4.length);

    const start7 = Math.max(0, idx - 6);
    const slice7 = series.slice(start7, idx + 1);
    const sma7 = slice7.reduce((acc, cur) => acc + cur.rawStress, 0) / Math.max(1, slice7.length);

    const ema = idx === 0 ? item.rawStress : alpha * item.rawStress + (1 - alpha) * prevEma;
    prevEma = ema;

    return {
      date: item.date,
      label: item.label,
      rawStress: Number(item.rawStress.toFixed(1)),
      sma4: Number(sma4.toFixed(2)),
      sma7: Number(sma7.toFixed(2)),
      ema: Number(ema.toFixed(2)),
      mood: item.mood,
    };
  });
}

function deriveStatus(movingAvg: number, trendDelta: number, threshold: number): PdrStatus {
  if (movingAvg >= threshold) return 'Öncelikli Destek';
  if (movingAvg >= 5.2 || (trendDelta >= 0.7 && movingAvg >= 4.8)) return 'Takip';
  return 'Stabil';
}

function moodForStress(s: number): MoodKey {
  if (s >= 7.5) return 'kaygili';
  if (s >= 6.0) return 'yorgun';
  if (s >= 4.5) return 'dalgin';
  if (s >= 3.0) return 'sakin';
  return 'enerjik';
}

function expandToThirtyDayScores(studentId: string, tail14: number[]): number[] {
  const seed = studentId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const anchor = tail14[0] ?? 5.0;
  const earlier16: number[] = [];
  for (let i = 0; i < 16; i++) {
    const wave = Math.sin((i + (seed % 7)) * 0.65) * 0.7 + Math.cos((i * 0.4) + seed) * 0.35;
    const drift = ((i - 8) / 16) * 0.5;
    const val = Math.min(8.6, Math.max(2.6, anchor - 0.4 + wave + drift));
    earlier16.push(Number(val.toFixed(1)));
  }
  return [...earlier16, ...tail14];
}

function ensureThirtyDaySeries(student: InternalStudentRecord): boolean {
  if (student.rawDailySeries.length >= 30) {
    return false;
  }
  const fullWindow = buildDateWindow(30);
  const existingByDate = new Map(student.rawDailySeries.map((pt) => [pt.date, pt]));
  const earliestScore = student.rawDailySeries[0]?.rawStress ?? 5.0;
  const paddedScores = expandToThirtyDayScores(student.id, [earliestScore]);

  student.rawDailySeries = fullWindow.map((day, idx) => {
    const existing = existingByDate.get(day.date);
    if (existing) {
      return existing;
    }
    const rawStress = paddedScores[idx] ?? earliestScore;
    return {
      date: day.date,
      label: day.label,
      rawStress,
      mood: moodForStress(rawStress),
    };
  });
  return true;
}

function createInitialStore(): StoreData {
  const dates = buildDateWindow(30);
  const moodsForSeries = (scores: number[]): MoodKey[] => scores.map(moodForStress);

  const makeSeries = (studentId: string, scores14: number[]) => {
    const scores = expandToThirtyDayScores(studentId, scores14);
    const moods = moodsForSeries(scores);
    return dates.map((d, idx) => ({
      date: d.date,
      label: d.label,
      rawStress: scores[idx] ?? 5,
      mood: moods[idx] ?? 'sakin',
    }));
  };

  const students: InternalStudentRecord[] = [
    {
      id: 'stu-elif',
      kvkkCode: 'Öğrenci #8492',
      name: 'Elif Yılmaz',
      gradeLevel: '11',
      gradeLabel: '11-B Sınıfı',
      streakDays: 4,
      currentMood: 'kaygili',
      primaryStressor: 'Sınav Kaygısı (YKS)',
      lastActiveLabel: 'Bugün, 10:15',
      followUpState: 'planned_checkin',
      chatHistory: [
        {
          id: 'msg-elif-1',
          role: 'assistant',
          text: 'Selam Elif! Bugün günün nasıl geçiyor? İstersen havadan sudan konuşalım, istersen aklındakilerden bahset.',
          timestamp: '10:12',
        },
      ],
      microGoals: [
        {
          id: 'mg-elif-1',
          title: 'Sadece 15 dk tek bir paragraf testi çöz',
          durationMinutes: 15,
          completed: true,
          createdAt: 'Bugün',
        },
        {
          id: 'mg-elif-2',
          title: '5 dakika masayı toparla ve su iç',
          durationMinutes: 5,
          completed: false,
          createdAt: 'Bugün',
        },
      ],
      rawDailySeries: makeSeries('stu-elif', [5.4, 5.8, 6.1, 6.4, 6.9, 6.2, 7.1, 7.3, 6.8, 7.5, 7.4, 7.8, 7.1, 7.6]),
      stressorCounts: {
        'Sınav Kaygısı (YKS)': 11,
        'Tükenmişlik': 4,
        'Zaman Yönetimi': 3,
        'Sosyal / Aile': 1,
        'Günlük Akış': 1,
      },
      notes: [
        {
          id: 'note-1',
          createdAt: '25 Kas 2026',
          author: 'Uzm. Psk. Dan. Selin Kaya',
          note: 'Son deneme haftası sonrası 4 gün üst üste yüksek stres sinyali verdi. Çalışma yükünü 15 dakikalık mikro hedeflere bölme konusunda destekleniyor.',
          actionType: 'planned_checkin',
        },
      ],
    },
    {
      id: 'stu-kerem',
      kvkkCode: 'Öğrenci #3104',
      name: 'Kerem Demir',
      gradeLevel: '10',
      gradeLabel: '10-A Sınıfı',
      streakDays: 6,
      currentMood: 'yorgun',
      primaryStressor: 'Tükenmişlik',
      lastActiveLabel: 'Dün, 21:40',
      followUpState: 'planned_checkin',
      chatHistory: [
        {
          id: 'msg-kerem-1',
          role: 'assistant',
          text: 'İyi akşamlar Kerem, bugün bayağı koşturmaca olmuş gibi. Enerjin ne durumda?',
          timestamp: '21:35',
        },
      ],
      microGoals: [
        {
          id: 'mg-kerem-1',
          title: '10 dk ekransız balkon veya oda molası',
          durationMinutes: 10,
          completed: false,
          createdAt: 'Dün',
        },
      ],
      rawDailySeries: makeSeries('stu-kerem', [4.9, 5.2, 5.9, 6.5, 6.8, 7.2, 7.0, 7.4, 7.6, 7.1, 7.7, 7.5, 7.9, 7.4]),
      stressorCounts: {
        'Sınav Kaygısı (YKS)': 6,
        'Tükenmişlik': 10,
        'Zaman Yönetimi': 4,
        'Sosyal / Aile': 2,
        'Günlük Akış': 1,
      },
      notes: [
        {
          id: 'note-2',
          createdAt: '26 Kas 2026',
          author: 'Uzm. Psk. Dan. Selin Kaya',
          note: 'Akademik tükenmişlik ve uyku düzensizliği teması 5 gündür yüksek seyrediyor. Tenefüste kısa bir bireysel sohbet planlandı.',
          actionType: 'planned_checkin',
        },
      ],
    },
    {
      id: 'stu-zeynep',
      kvkkCode: 'Öğrenci #5219',
      name: 'Zeynep Kaya',
      gradeLevel: '12',
      gradeLabel: '12-A (Sayısal)',
      streakDays: 9,
      currentMood: 'dalgin',
      primaryStressor: 'Zaman Yönetimi',
      lastActiveLabel: 'Bugün, 09:05',
      followUpState: 'monitoring',
      chatHistory: [
        {
          id: 'msg-zeynep-1',
          role: 'assistant',
          text: 'Günaydın Zeynep! Haftaya nasıl başladın, okul temposu nasıl gidiyor?',
          timestamp: '09:02',
        },
      ],
      microGoals: [
        {
          id: 'mg-zeynep-1',
          title: 'Tarih özetinden sadece ilk 2 sayfayı oku',
          durationMinutes: 12,
          completed: true,
          createdAt: 'Bugün',
        },
        {
          id: 'mg-zeynep-2',
          title: '15 dk paragraf hız testi',
          durationMinutes: 15,
          completed: true,
          createdAt: 'Bugün',
        },
      ],
      rawDailySeries: makeSeries('stu-zeynep', [4.6, 5.1, 4.9, 5.4, 5.8, 5.3, 5.6, 6.0, 5.7, 5.9, 5.4, 5.8, 5.5, 7.5]),
      stressorCounts: {
        'Sınav Kaygısı (YKS)': 4,
        'Tükenmişlik': 2,
        'Zaman Yönetimi': 9,
        'Sosyal / Aile': 2,
        'Günlük Akış': 3,
      },
      notes: [],
    },
    {
      id: 'stu-defne',
      kvkkCode: 'Öğrenci #6741',
      name: 'Defne Arslan',
      gradeLevel: '12',
      gradeLabel: '12-B (EA)',
      streakDays: 5,
      currentMood: 'kaygili',
      primaryStressor: 'Sınav Kaygısı (YKS)',
      lastActiveLabel: 'Dün, 18:20',
      followUpState: 'monitoring',
      chatHistory: [
        {
          id: 'msg-defne-1',
          role: 'assistant',
          text: 'Selam Defne, deneme sonrası kafan biraz karışık mı? İstersen tek bir yerden başlayalım.',
          timestamp: '18:18',
        },
      ],
      microGoals: [
        {
          id: 'mg-defne-1',
          title: '4-7-8 nefes egzersizi (3 tur)',
          durationMinutes: 3,
          completed: true,
          createdAt: 'Dün',
        },
      ],
      rawDailySeries: makeSeries('stu-defne', [4.2, 4.4, 4.8, 5.0, 5.5, 5.9, 6.1, 6.4, 6.2, 6.7, 6.9, 6.5, 7.1, 7.0]),
      stressorCounts: {
        'Sınav Kaygısı (YKS)': 8,
        'Tükenmişlik': 3,
        'Zaman Yönetimi': 3,
        'Sosyal / Aile': 2,
        'Günlük Akış': 1,
      },
      notes: [],
    },
    {
      id: 'stu-arda',
      kvkkCode: 'Öğrenci #2088',
      name: 'Arda Şahin',
      gradeLevel: '10',
      gradeLabel: '10-C Sınıfı',
      streakDays: 3,
      currentMood: 'sakin',
      primaryStressor: 'Sosyal / Aile',
      lastActiveLabel: '2 gün önce',
      followUpState: 'none',
      chatHistory: [
        {
          id: 'msg-arda-1',
          role: 'assistant',
          text: 'Selam Arda! Bugün keyfin nasıl, okul sonrası ne planlıyorsun?',
          timestamp: '16:40',
        },
      ],
      microGoals: [
        {
          id: 'mg-arda-1',
          title: 'Fizik notlarını 10 dk gözden geçir',
          durationMinutes: 10,
          completed: true,
          createdAt: '2 gün önce',
        },
      ],
      rawDailySeries: makeSeries('stu-arda', [4.1, 4.0, 4.5, 4.3, 4.8, 5.2, 4.6, 4.4, 4.2, 4.0, 4.5, 4.1, 3.9, 4.0]),
      stressorCounts: {
        'Sınav Kaygısı (YKS)': 1,
        'Tükenmişlik': 1,
        'Zaman Yönetimi': 3,
        'Sosyal / Aile': 5,
        'Günlük Akış': 6,
      },
      notes: [],
    },
    {
      id: 'stu-mert',
      kvkkCode: 'Öğrenci #1935',
      name: 'Mert Çelik',
      gradeLevel: '9',
      gradeLabel: '9-B Sınıfı',
      streakDays: 7,
      currentMood: 'enerjik',
      primaryStressor: 'Günlük Akış',
      lastActiveLabel: 'Bugün, 08:30',
      followUpState: 'none',
      chatHistory: [
        {
          id: 'msg-mert-1',
          role: 'assistant',
          text: 'Günaydın Mert! Liseye alışma temposu nasıl gidiyor bugün?',
          timestamp: '08:28',
        },
      ],
      microGoals: [
        {
          id: 'mg-mert-1',
          title: 'Matematik ödevinin ilk 4 sorusunu bitir',
          durationMinutes: 15,
          completed: true,
          createdAt: 'Bugün',
        },
      ],
      rawDailySeries: makeSeries('stu-mert', [5.2, 4.8, 4.5, 4.3, 4.1, 3.9, 3.8, 3.5, 3.7, 3.4, 3.6, 3.2, 3.5, 3.3]),
      stressorCounts: {
        'Sınav Kaygısı (YKS)': 0,
        'Tükenmişlik': 1,
        'Zaman Yönetimi': 3,
        'Sosyal / Aile': 3,
        'Günlük Akış': 8,
      },
      notes: [],
    },
    {
      id: 'stu-beren',
      kvkkCode: 'Öğrenci #4417',
      name: 'Beren Aydın',
      gradeLevel: '11',
      gradeLabel: '11-A (Sayısal)',
      streakDays: 4,
      currentMood: 'yorgun',
      primaryStressor: 'Zaman Yönetimi',
      lastActiveLabel: 'Dün, 19:50',
      followUpState: 'monitoring',
      chatHistory: [
        {
          id: 'msg-beren-1',
          role: 'assistant',
          text: 'Selam Beren, günün yoğun geçmiş gibi. Biraz nefeslenmek ister misin?',
          timestamp: '19:45',
        },
      ],
      microGoals: [
        {
          id: 'mg-beren-1',
          title: 'Kimya formüllerini tek kağıda çıkar',
          durationMinutes: 15,
          completed: true,
          createdAt: 'Dün',
        },
        {
          id: 'mg-beren-2',
          title: 'Yarınki çantayı 5 dk içinde hazırla',
          durationMinutes: 5,
          completed: false,
          createdAt: 'Dün',
        },
      ],
      rawDailySeries: makeSeries('stu-beren', [4.7, 5.0, 5.3, 5.1, 5.6, 6.0, 5.8, 5.5, 5.9, 5.7, 6.2, 5.8, 5.6, 7.3]),
      stressorCounts: {
        'Sınav Kaygısı (YKS)': 5,
        'Tükenmişlik': 4,
        'Zaman Yönetimi': 7,
        'Sosyal / Aile': 1,
        'Günlük Akış': 2,
      },
      notes: [],
    },
    {
      id: 'stu-ege',
      kvkkCode: 'Öğrenci #7620',
      name: 'Ege Yıldız',
      gradeLevel: '10',
      gradeLabel: '10-B Sınıfı',
      streakDays: 8,
      currentMood: 'sakin',
      primaryStressor: 'Günlük Akış',
      lastActiveLabel: 'Bugün, 11:00',
      followUpState: 'resolved',
      chatHistory: [
        {
          id: 'msg-ege-1',
          role: 'assistant',
          text: 'İyidir Ege, senin gün nasıl akıyor? Dersler arasında mola verebildin mi?',
          timestamp: '10:55',
        },
      ],
      microGoals: [
        {
          id: 'mg-ege-1',
          title: 'İngilizce kelime kartlarından 10 tanesine bak',
          durationMinutes: 10,
          completed: true,
          createdAt: 'Bugün',
        },
      ],
      rawDailySeries: makeSeries('stu-ege', [6.4, 6.1, 5.8, 5.5, 5.1, 4.9, 4.7, 4.5, 4.3, 4.1, 4.2, 4.0, 3.8, 3.9]),
      stressorCounts: {
        'Sınav Kaygısı (YKS)': 2,
        'Tükenmişlik': 2,
        'Zaman Yönetimi': 3,
        'Sosyal / Aile': 2,
        'Günlük Akış': 6,
      },
      notes: [
        {
          id: 'note-3',
          createdAt: '22 Kas 2026',
          author: 'Uzm. Psk. Dan. Selin Kaya',
          note: 'Ekim sonundaki sınav kaygısı dalgası sonrası uyku ve mola rutini oturdu. Hareketli ortalama stabil banda döndü.',
          actionType: 'resolved',
        },
      ],
    },
  ];

  return {
    schoolName: 'T.C. Millî Eğitim Bakanlığı · Rehberim PDR Ekosistemi',
    counselorName: 'Uzm. Psk. Dan. Selin Kaya',
    counselorTitle: 'Okul Psikolojik Danışmanı',
    alertThreshold: 6.8,
    students,
  };
}

let cachedStore: StoreData | null = null;

function loadStore(): StoreData {
  if (cachedStore) return cachedStore;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as StoreData;
      // Migrate older seed records missing kvkkCode/streakDays or <30 day trend cleanly
      if (parsed.students?.[0]?.kvkkCode) {
        let migrated = false;
        for (const stu of parsed.students) {
          if (ensureThirtyDaySeries(stu)) {
            migrated = true;
          }
        }
        cachedStore = parsed;
        if (migrated) {
          saveStore(cachedStore);
        }
        return cachedStore;
      }
    }
  } catch (err) {
    console.warn('Store read fallback to initial seed:', err);
  }
  cachedStore = createInitialStore();
  saveStore(cachedStore);
  return cachedStore;
}

function saveStore(data: StoreData): void {
  cachedStore = data;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not persist store to disk:', err);
  }
}

export function listStudentSummaries(): StudentSummaryOption[] {
  const store = loadStore();
  return store.students.map((s) => ({
    id: s.id,
    name: s.name,
    gradeLabel: s.gradeLabel,
  }));
}

export function getStudentPublicState(studentId: string): StudentPublicState {
  const store = loadStore();
  const student = store.students.find((s) => s.id === studentId) ?? store.students[0];
  ensureThirtyDaySeries(student);
  return {
    id: student.id,
    name: student.name,
    gradeLabel: student.gradeLabel,
    streakDays: student.streakDays ?? 4,
    currentMood: student.currentMood,
    chatHistory: student.chatHistory,
    microGoals: student.microGoals,
    upcomingExams: ensureStudentExams(student),
    examGrades: ensureStudentGrades(student),
  };
}

export function getStudentChatContext(studentId: string): {
  studentName: string;
  gradeLabel: string;
  currentMood: MoodKey;
  chatHistory: ChatMessage[];
  upcomingExams: UpcomingExam[];
  examGrades: ExamGrade[];
} {
  const store = loadStore();
  const student = store.students.find((s) => s.id === studentId) ?? store.students[0];
  return {
    studentName: student.name,
    gradeLabel: student.gradeLabel,
    currentMood: student.currentMood,
    chatHistory: student.chatHistory,
    upcomingExams: ensureStudentExams(student),
    examGrades: ensureStudentGrades(student),
  };
}

export function updateStudentMood(studentId: string, mood: MoodKey): StudentPublicState {
  const store = loadStore();
  const student = store.students.find((s) => s.id === studentId) ?? store.students[0];
  student.currentMood = mood;
  const moodStressOffset: Record<MoodKey, number> = {
    kaygili: 7.4,
    yorgun: 6.4,
    dalgin: 5.5,
    sakin: 3.8,
    enerjik: 3.2,
  };
  const lastIdx = student.rawDailySeries.length - 1;
  if (lastIdx >= 0) {
    const prevScore = student.rawDailySeries[lastIdx].rawStress;
    student.rawDailySeries[lastIdx].mood = mood;
    student.rawDailySeries[lastIdx].rawStress = Number(
      ((prevScore * 0.55) + (moodStressOffset[mood] * 0.45)).toFixed(1)
    );
  }
  student.lastActiveLabel = 'Az önce';
  saveStore(store);
  return getStudentPublicState(student.id);
}

export function appendChatInteraction(params: {
  studentId: string;
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
  silentStressScore: number;
  stressorCategory: StressorCategory;
  detectedExam?: { title: string; date: string; category: ExamCategory };
  detectedGrade?: { subject: string; examName: string; score: number };
}): StudentPublicState {
  const store = loadStore();
  const student = store.students.find((s) => s.id === params.studentId) ?? store.students[0];
  student.chatHistory.push(params.userMessage, params.assistantMessage);

  if (params.detectedExam && /^\d{4}-\d{2}-\d{2}$/.test(params.detectedExam.date)) {
    const exams = ensureStudentExams(student);
    const exists = exams.some(
      (ex) =>
        ex.date === params.detectedExam!.date &&
        ex.title.toLowerCase() === params.detectedExam!.title.toLowerCase()
    );
    if (!exists) {
      student.upcomingExams = [
        ...exams,
        {
          id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: params.detectedExam.title.trim(),
          date: params.detectedExam.date,
          category: params.detectedExam.category,
        },
      ].sort((a, b) => a.date.localeCompare(b.date));
    }
  }

  if (
    params.detectedGrade &&
    params.detectedGrade.subject.trim() &&
    Number.isFinite(params.detectedGrade.score)
  ) {
    const grades = ensureStudentGrades(student);
    const clampedScore = Math.max(0, Math.min(100, Math.round(params.detectedGrade.score)));
    const todayShort = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
    student.examGrades = [
      {
        id: `gr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        subject: params.detectedGrade.subject.trim(),
        examName: params.detectedGrade.examName.trim() || 'Yazılı',
        score: clampedScore,
        dateLabel: todayShort,
      },
      ...grades,
    ];
  }

  const lastIdx = student.rawDailySeries.length - 1;
  if (lastIdx >= 0) {
    const currentRaw = student.rawDailySeries[lastIdx].rawStress;
    const clamped = Math.min(10, Math.max(1, params.silentStressScore));
    student.rawDailySeries[lastIdx].rawStress = Number(((currentRaw * 0.4) + (clamped * 0.6)).toFixed(1));
  }
  student.stressorCounts[params.stressorCategory] =
    (student.stressorCounts[params.stressorCategory] ?? 0) + 1;

  const sortedCategories = (Object.entries(student.stressorCounts) as Array<[StressorCategory, number]>)
    .sort((a, b) => b[1] - a[1]);
  if (sortedCategories[0]) {
    student.primaryStressor = sortedCategories[0][0];
  }

  student.lastActiveLabel = 'Az önce';
  saveStore(store);
  return getStudentPublicState(student.id);
}

export function addStudentGrade(params: {
  studentId: string;
  subject: string;
  examName: string;
  score: number;
}): StudentPublicState {
  const store = loadStore();
  const student = store.students.find((s) => s.id === params.studentId) ?? store.students[0];
  const grades = ensureStudentGrades(student);
  const clampedScore = Math.max(0, Math.min(100, Math.round(params.score)));
  const dateLabel = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  student.examGrades = [
    {
      id: `gr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      subject: params.subject.trim(),
      examName: params.examName.trim() || 'Yazılı',
      score: clampedScore,
      dateLabel,
    },
    ...grades,
  ];
  saveStore(store);
  return getStudentPublicState(student.id);
}

export function removeStudentGrade(studentId: string, gradeId: string): StudentPublicState {
  const store = loadStore();
  const student = store.students.find((s) => s.id === studentId) ?? store.students[0];
  const grades = ensureStudentGrades(student);
  student.examGrades = grades.filter((g) => g.id !== gradeId);
  saveStore(store);
  return getStudentPublicState(student.id);
}

export function addStudentExam(params: {
  studentId: string;
  title: string;
  date: string;
  category: ExamCategory;
}): StudentPublicState {
  const store = loadStore();
  const student = store.students.find((s) => s.id === params.studentId) ?? store.students[0];
  const current = ensureStudentExams(student);
  student.upcomingExams = [
    ...current,
    {
      id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: params.title.trim(),
      date: params.date,
      category: params.category,
    },
  ].sort((a, b) => a.date.localeCompare(b.date));
  saveStore(store);
  return getStudentPublicState(student.id);
}

export function removeStudentExam(studentId: string, examId: string): StudentPublicState {
  const store = loadStore();
  const student = store.students.find((s) => s.id === studentId) ?? store.students[0];
  const current = ensureStudentExams(student);
  student.upcomingExams = current.filter((ex) => ex.id !== examId);
  saveStore(store);
  return getStudentPublicState(student.id);
}

export function resetStudentChat(studentId: string): StudentPublicState {
  const store = loadStore();
  const student = store.students.find((s) => s.id === studentId) ?? store.students[0];
  const firstName = student.name.split(' ')[0];
  const nowLabel = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  student.chatHistory = [
    {
      id: `msg-reset-${Date.now()}`,
      role: 'assistant',
      text: `Selam ${firstName}, yeni bir sayfa açtık! Nasılsın, bugün neler yapıyorsun?`,
      timestamp: nowLabel,
    },
  ];
  saveStore(store);
  return getStudentPublicState(student.id);
}

export function addStudentMicroGoal(
  studentId: string,
  title: string,
  durationMinutes: number
): StudentPublicState {
  const store = loadStore();
  const student = store.students.find((s) => s.id === studentId) ?? store.students[0];
  student.microGoals.unshift({
    id: `mg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: title.trim(),
    durationMinutes: Math.max(3, Math.min(45, durationMinutes || 10)),
    completed: false,
    status: 'active',
    createdAt: 'Bugün',
  });
  saveStore(store);
  return getStudentPublicState(student.id);
}

export function addStudentMicroGoalsBatch(
  studentId: string,
  items: Array<{ title: string; durationMinutes?: number }>
): StudentPublicState {
  const store = loadStore();
  const student = store.students.find((s) => s.id === studentId) ?? store.students[0];
  const validItems = items
    .map((item) => ({
      title: (item.title ?? '').trim(),
      durationMinutes: Math.max(3, Math.min(45, item.durationMinutes || 10)),
    }))
    .filter((item) => item.title.length > 0);

  const now = Date.now();
  const newGoals: MicroGoal[] = validItems.map((item, idx) => ({
    id: `mg-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    title: item.title,
    durationMinutes: item.durationMinutes,
    completed: false,
    status: 'active',
    createdAt: 'Bugün',
  }));

  student.microGoals = [...newGoals, ...student.microGoals];
  saveStore(store);
  return getStudentPublicState(student.id);
}

export function toggleStudentMicroGoal(studentId: string, goalId: string): {
  state: StudentPublicState;
  justCompleted: boolean;
} {
  const store = loadStore();
  const student = store.students.find((s) => s.id === studentId) ?? store.students[0];
  const goal = student.microGoals.find((g) => g.id === goalId);
  let justCompleted = false;
  if (goal) {
    goal.completed = !goal.completed;
    goal.status = goal.completed ? 'completed' : 'active';
    goal.endedAt = goal.completed
      ? new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
      : undefined;
    justCompleted = goal.completed;
    if (justCompleted && student.rawDailySeries.length > 0) {
      const last = student.rawDailySeries[student.rawDailySeries.length - 1];
      last.rawStress = Number(Math.max(1.5, last.rawStress - 0.3).toFixed(1));
    }
  }
  saveStore(store);
  return {
    state: getStudentPublicState(student.id),
    justCompleted,
  };
}

export function setStudentMicroGoalStatus(
  studentId: string,
  goalId: string,
  status: MicroGoalStatus
): { state: StudentPublicState; justCompleted: boolean } {
  const store = loadStore();
  const student = store.students.find((s) => s.id === studentId) ?? store.students[0];
  const goal = student.microGoals.find((g) => g.id === goalId);
  let justCompleted = false;

  if (goal) {
    const wasCompleted = goal.completed;
    goal.status = status;
    goal.completed = status === 'completed';
    if (status === 'active') {
      goal.endedAt = undefined;
    } else {
      goal.endedAt = new Date().toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
      });
    }

    if (!wasCompleted && status === 'completed') {
      justCompleted = true;
      if (student.rawDailySeries.length > 0) {
        const last = student.rawDailySeries[student.rawDailySeries.length - 1];
        last.rawStress = Number(Math.max(1.5, last.rawStress - 0.3).toFixed(1));
      }
    }
  }

  saveStore(store);
  return {
    state: getStudentPublicState(student.id),
    justCompleted,
  };
}

export function clearFinishedStudentMicroGoals(studentId: string): StudentPublicState {
  const store = loadStore();
  const student = store.students.find((s) => s.id === studentId) ?? store.students[0];
  student.microGoals = student.microGoals.filter(
    (g) => (g.status ?? (g.completed ? 'completed' : 'active')) === 'active'
  );
  saveStore(store);
  return getStudentPublicState(student.id);
}

export function removeStudentMicroGoal(studentId: string, goalId: string): StudentPublicState {
  const store = loadStore();
  const student = store.students.find((s) => s.id === studentId) ?? store.students[0];
  student.microGoals = student.microGoals.filter((g) => g.id !== goalId);
  saveStore(store);
  return getStudentPublicState(student.id);
}

export function addTeacherNote(params: {
  studentId: string;
  note: string;
  actionType: FollowUpState;
  windowDays?: 4 | 7;
}): TeacherDashboardPayload {
  const store = loadStore();
  const student = store.students.find((s) => s.id === params.studentId);
  if (student) {
    student.followUpState = params.actionType;
    if (params.note.trim()) {
      student.notes.unshift({
        id: `note-${Date.now()}`,
        createdAt: new Date().toLocaleDateString('tr-TR', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
        author: store.counselorName,
        note: params.note.trim(),
        actionType: params.actionType,
      });
    }
    saveStore(store);
  }
  return getTeacherDashboardPayload(params.windowDays ?? 4);
}

export function getTeacherDashboardPayload(observationWindow: 4 | 7 = 4): TeacherDashboardPayload {
  const store = loadStore();
  const students: TeacherStudentRecord[] = store.students.map((s) => {
    const history = computeMovingAverageSeries(s.rawDailySeries);
    const latest = history[history.length - 1];
    const compareIdx = Math.max(0, history.length - 1 - observationWindow);
    const prevPoint = history[compareIdx];

    const sma4 = latest?.sma4 ?? 5;
    const sma7 = latest?.sma7 ?? 5;
    const activeMovingAvg = observationWindow === 4 ? sma4 : sma7;
    const previousMovingAvg =
      observationWindow === 4 ? prevPoint?.sma4 ?? sma4 : prevPoint?.sma7 ?? sma7;
    const trendDelta = Number((activeMovingAvg - previousMovingAvg).toFixed(2));
    const status = deriveStatus(activeMovingAvg, trendDelta, store.alertThreshold);

    let consecutiveHighDays = 0;
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].rawStress >= store.alertThreshold) {
        consecutiveHighDays++;
      } else {
        break;
      }
    }

    const latestRawStress = latest?.rawStress ?? 5;
    const isTransientSpike =
      latestRawStress >= store.alertThreshold && activeMovingAvg < store.alertThreshold;

    const relevantGoals = s.microGoals.filter((g) => g.status !== 'ended');
    const completedGoalsCount = relevantGoals.filter((g) => g.completed).length;
    const totalGoalsCount = relevantGoals.length;
    const microGoalCompletionRate =
      totalGoalsCount === 0 ? 0 : Math.round((completedGoalsCount / totalGoalsCount) * 100);

    const totalStressorCount = Object.values(s.stressorCounts).reduce((a, b) => a + b, 0) || 1;
    const stressorBreakdown = (Object.entries(s.stressorCounts) as Array<[StressorCategory, number]>)
      .map(([category, count]) => ({
        category,
        share: Math.round((count / totalStressorCount) * 100),
      }))
      .sort((a, b) => b.share - a.share);

    return {
      id: s.id,
      kvkkCode: s.kvkkCode ?? `Öğrenci #${s.id.slice(-4)}`,
      name: s.name,
      gradeLevel: s.gradeLevel,
      gradeLabel: s.gradeLabel,
      currentMood: s.currentMood,
      latestRawStress,
      activeMovingAvg,
      sma4,
      sma7,
      ema: latest?.ema ?? activeMovingAvg,
      previousMovingAvg,
      trendDelta,
      consecutiveHighDays,
      isTransientSpike,
      status,
      primaryStressor: s.primaryStressor,
      microGoalCompletionRate,
      completedGoalsCount,
      totalGoalsCount,
      lastActiveLabel: s.lastActiveLabel,
      followUpState: s.followUpState,
      history,
      notes: s.notes,
      stressorBreakdown,
    };
  });

  const priorityOrder: Record<PdrStatus, number> = {
    'Öncelikli Destek': 0,
    Takip: 1,
    Stabil: 2,
  };
  students.sort((a, b) => {
    if (priorityOrder[a.status] !== priorityOrder[b.status]) {
      return priorityOrder[a.status] - priorityOrder[b.status];
    }
    return b.activeMovingAvg - a.activeMovingAvg;
  });

  const dayCount = students[0]?.history.length ?? 0;
  const schoolHistory: DailyStressPoint[] = [];
  for (let i = 0; i < dayCount; i++) {
    const sample = students[0].history[i];
    const avgRaw =
      students.reduce((sum, stu) => sum + (stu.history[i]?.rawStress ?? 5), 0) /
      Math.max(1, students.length);
    const avgSma4 =
      students.reduce((sum, stu) => sum + (stu.history[i]?.sma4 ?? 5), 0) /
      Math.max(1, students.length);
    const avgSma7 =
      students.reduce((sum, stu) => sum + (stu.history[i]?.sma7 ?? 5), 0) /
      Math.max(1, students.length);
    const avgEma =
      students.reduce((sum, stu) => sum + (stu.history[i]?.ema ?? 5), 0) /
      Math.max(1, students.length);
    schoolHistory.push({
      date: sample.date,
      label: sample.label,
      rawStress: Number(avgRaw.toFixed(2)),
      sma4: Number(avgSma4.toFixed(2)),
      sma7: Number(avgSma7.toFixed(2)),
      ema: Number(avgEma.toFixed(2)),
      mood: 'sakin',
    });
  }

  const latestSchool = schoolHistory[schoolHistory.length - 1];
  const prevSchool = schoolHistory[Math.max(0, schoolHistory.length - 1 - observationWindow)];
  const schoolAverageMoving =
    observationWindow === 4 ? latestSchool?.sma4 ?? 5.4 : latestSchool?.sma7 ?? 5.4;
  const schoolPreviousMoving =
    observationWindow === 4 ? prevSchool?.sma4 ?? 5.4 : prevSchool?.sma7 ?? 5.4;

  const prioritySupportCount = students.filter((s) => s.status === 'Öncelikli Destek').length;
  const monitoringCount = students.filter((s) => s.status === 'Takip').length;
  const stableCount = students.filter((s) => s.status === 'Stabil').length;
  const filteredTransientCount = students.filter((s) => s.isTransientSpike).length;

  const totalCompleted = students.reduce((acc, s) => acc + s.completedGoalsCount, 0);
  const totalGoals = students.reduce((acc, s) => acc + s.totalGoalsCount, 0);
  const overallMicroGoalRate = totalGoals === 0 ? 0 : Math.round((totalCompleted / totalGoals) * 100);
  const plannedCheckinsCount = students.filter((s) => s.followUpState === 'planned_checkin').length;

  const stressorTotals: Record<StressorCategory, number> = {
    'Sınav Kaygısı (YKS)': 0,
    'Tükenmişlik': 0,
    'Zaman Yönetimi': 0,
    'Sosyal / Aile': 0,
    'Günlük Akış': 0,
  };
  for (const stu of store.students) {
    for (const [cat, cnt] of Object.entries(stu.stressorCounts) as Array<[StressorCategory, number]>) {
      stressorTotals[cat] = (stressorTotals[cat] ?? 0) + cnt;
    }
  }
  const grandTotal = Object.values(stressorTotals).reduce((a, b) => a + b, 0) || 1;
  const stressorDistribution = (Object.entries(stressorTotals) as Array<[StressorCategory, number]>)
    .map(([category, count]) => ({
      category,
      count,
      percentage: Math.round((count / grandTotal) * 100),
    }))
    .sort((a, b) => b.count - a.count);

  return {
    schoolName: store.schoolName,
    counselorName: store.counselorName,
    counselorTitle: store.counselorTitle,
    observationWindow,
    alertThreshold: store.alertThreshold,
    activeTrackedCount: 428,
    dailyEngagementRate: 89.4,
    filteredTransientCount,
    schoolAverageMoving,
    schoolPreviousMoving,
    prioritySupportCount,
    monitoringCount,
    stableCount,
    overallMicroGoalRate,
    plannedCheckinsCount,
    schoolHistory,
    stressorDistribution,
    students,
  };
}
