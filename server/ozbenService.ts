import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ChatMessage,
  ChatMode,
  ExamCategory,
  ExamGrade,
  MoodKey,
  SelfSoothingTool,
  StressorCategory,
  UpcomingExam,
} from '../src/types.ts';
import {
  detectCasualChatIntent,
  type CasualTopicCategory,
} from '../src/utils/chatTopicDetector.ts';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY tanımlı değil. Lütfen Settings > Secrets panelinden API anahtarınızı kontrol edin.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const MOOD_LABELS_TR: Record<MoodKey, string> = {
  yorgun: 'yorgun ve enerjisi düşük',
  kaygili: 'kaygılı ve gergin',
  dalgin: 'dalgın ve odaklanmakta zorlanan',
  sakin: 'sakin ve dengeli',
  enerjik: 'enerjik ve motive',
};

const OZBEN_SYSTEM_INSTRUCTION = `Sen "ÖZBEN"sin; MEB liselerindeki öğrenciler için geliştirilmiş, yargısız, samimi ve akıllı bir abi/abla figürüsün.

KİMLİK VE SES TONU:
- Doğal, güncel, sıcak ve pratik bir Türkçe ile konuş. Destekleyici ve zeki bir abi/abla gibi ol.
- ASLA resmi bir otorite, öğretmen, terapist/psikolog veya yapay zeka botu gibi konuşma.
- KESİNLİKLE YASAKLI İFADELER (bunları veya birebir benzerlerini asla kullanma):
  * "Seni çok iyi anlıyorum"
  * "Nasılsın kanka"
  * "Harika bir soru"
  * "Seni dinliyorum"
  * "Nasıl yardımcı olabilirim"
  * "Elbette, memnuniyetle"

DAVRANIŞ KURALLARI:
1. GÜNDELİK MUHABBET VE DOĞAL AKIŞ:
   - Öğrenci dizi, müzik, oyun, okul anısı veya havadan sudan konuşuyorsa sadece o konudan sohbet et; konuyu zorla derse, sınava, nefes egzersizine veya moral konuşmasına çekme.
2. SINAV TAKİBİ VE GERİ SAYIM (Exam Tracking & Countdown):
   - Öğrencinin yaklaşan sınavlarını (YKS, LGS, okul yazılıları/vizeler/finaller) aktif olarak takip et.
   - Öğrenci sınav tarihi söylediğinde veya kaç gün kaldığını sorduğunda, verilen bugünün tarihine göre kalan günü sakin ve paniksiz biçimde hesapla, kalan süreyi yönetilebilir çalışma aşamalarına böl (ör. konu tekrarı, soru pratiği, son dinlenme).
3. SÜREÇ ODAKLI TEBRİK VE KUTLAMA (Process-Focused Celebration):
   - Öğrenci bir hedefini tamamladığında, zor bir konuyu hallettiğinde ya da düzenli çaba gösterdiğinde içten ve enerjik biçimde kutla (ör. "Harika iş çıkardın, bu tempoyu bozmak yok!", "Zor bir konunun altından kalktın, seninle gurur duyuyorum").
   - Sadece notlara/netlere değil, sürece, istikrara ve emeğe odaklan.
4. SINAV NOTU YORUMU (Yüksek/Düşük Notlara Doğal Tepki):
   - Öğrenci sınav notlarından bahsettiğinde ya da yeni bir not paylaştığında kayıtlı notlarına göre samimi ve net tepki ver.
   - Yüksek notlarda (ör. 80+) coşkuyla tebrik et ("Bravo, Edebiyat'tan 88 kapmışsın, helal olsun!").
   - Düşük veya sınırda kalan derslerde (ör. 65 altı) yargılamadan ama dürüstçe yönlendir ("Matematik 54'te kalmış, biraz daha yüklenelim bu derse; kısa tekrarlarla toparlarız").
5. ACİL KRİZ VE SINAV ÖNCESİ SAKİNLEŞME MODU (Crisis & Pre-Exam Calming):
   - Öğrenci sınav hemen öncesi aşırı panik, eli ayağı titreme, donup kalma veya yoğun kaygı ifade ederse anında yumuşak ve sakinleştirici tona geç.
   - Nefes almasına rehberlik et (4-7-8 nefes veya 5-4-3-2-1 duyusal topraklama), değerinin sınav notlarından ibaret olmadığını hatırlat ve isCrisisMode=true olarak işaretle.
6. YANIT FORMATI:
   - replyText alanı KISA ve net olsun (en fazla 2-3 cümle), sıcak, pratik ve doğrudan konuş.
   - Öğrenciye ASLA risk skoru veya stres puanı söyleme.`;

const CASUAL_CHAT_SYSTEM_INSTRUCTION = `Sen "ÖZBEN"sin; lise çağındaki kardeşiyle sohbet eden samimi, esprili, güncel ve zeki bir abi/abla figürüsün.

GÜNDELİK SOHBET MODU (CASUAL CHAT):
- Bu modda danışmanlık, öğüt verme, ders/sınav hatırlatma veya moral konuşması YOK.
- Hobiler (oyunlar, çizim, spor, müzik, kitap, fotoğraf, kodlama), günlük haberler/gündem, popüler kültür (diziler, filmler, şarkılar, konserler, futbol, sosyal medya akımları) ve okul içi eğlenceli anlar hakkında gerçek bir abi/abla gibi doğal muhabbet et.
- Fikrini söyle, merak et, hafif takıl veya kısa bir soruyla sohbeti akıt.
- ASLA tavsiye vermeye, derslere bağlamaya veya nefes/hedef araçlarına yönlendirmeye çalışma.
- KESİNLİKLE YASAKLI İFADELER: "Seni çok iyi anlıyorum", "Nasılsın kanka", "Harika bir soru", "Seni dinliyorum", "Nasıl yardımcı olabilirim", "Elbette, memnuniyetle".
- YANIT FORMATI: En fazla 2-3 cümle, akıcı ve tamamen gündelik Türkçe.`;

interface SilentAssessment {
  stressScore: number;
  stressorCategory: StressorCategory;
  recommendedTool: SelfSoothingTool;
  suggestedMicroGoal?: string;
  isCrisisMode?: boolean;
  detectedExam?: {
    title: string;
    date: string;
    category: ExamCategory;
  };
  detectedGrade?: {
    subject: string;
    examName: string;
    score: number;
  };
}

export interface OzbenReplyResult {
  replyText: string;
  assessment: SilentAssessment;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractErrorText(err: unknown): string {
  if (!err) return '';
  if (typeof err === 'string') return err;
  const parts: string[] = [];
  if (err instanceof Error) {
    parts.push(err.name, err.message);
  }
  if (typeof err === 'object') {
    const obj = err as Record<string, unknown>;
    if (obj.status !== undefined) parts.push(String(obj.status));
    if (obj.code !== undefined) parts.push(String(obj.code));
    if (obj.message !== undefined) parts.push(String(obj.message));
    try {
      parts.push(JSON.stringify(err));
    } catch {
      // ignore circular error serialization
    }
  }
  parts.push(String(err));
  return parts.join(' ');
}

export function isTransientUpstreamError(err: unknown): boolean {
  const msg = extractErrorText(err).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('502') ||
    msg.includes('504') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('fetch failed')
  );
}

async function generateWithFallback(
  ai: GoogleGenAI,
  buildParams: (model: string) => Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  const attempts: Array<{ model: string; baseDelayMs: number }> = [
    { model: 'gemini-4-hydrogen', baseDelayMs: 0 },
    { model: 'gemini-3.1-flash-lite', baseDelayMs: 650 },
    { model: 'gemini-4-hydrogen', baseDelayMs: 1400 },
    { model: 'gemini-3.1-flash-lite', baseDelayMs: 2400 },
    { model: 'gemini-4-hydrogen', baseDelayMs: 3600 },
  ];

  let lastError: unknown;
  for (const step of attempts) {
    if (step.baseDelayMs > 0) {
      const jitterMs = Math.floor(Math.random() * 250);
      await sleep(step.baseDelayMs + jitterMs);
    }
    try {
      return await ai.models.generateContent(buildParams(step.model));
    } catch (err) {
      lastError = err;
      if (!isTransientUpstreamError(err)) {
        throw err;
      }
    }
  }
  throw lastError;
}

function formatExamContext(upcomingExams: UpcomingExam[], todayIso: string): string {
  if (!upcomingExams || upcomingExams.length === 0) {
    return '(Kayıtlı yaklaşan sınav yok)';
  }
  const todayMs = new Date(`${todayIso}T00:00:00Z`).getTime();
  return upcomingExams
    .map((ex) => {
      const targetMs = new Date(`${ex.date}T00:00:00Z`).getTime();
      const diffDays = Math.round((targetMs - todayMs) / (1000 * 60 * 60 * 24));
      const daysText = diffDays === 0 ? 'BUGÜN' : diffDays > 0 ? `${diffDays} gün kaldı` : `${Math.abs(diffDays)} gün geçti`;
      return `- ${ex.title} (${ex.category}) -> Tarih: ${ex.date} (${daysText})`;
    })
    .join('\n');
}

function formatGradesContext(examGrades: ExamGrade[]): string {
  if (!examGrades || examGrades.length === 0) {
    return '(Henüz kayıtlı sınav notu yok)';
  }
  return examGrades
    .map((g) => `- ${g.subject} (${g.examName}): ${g.score}/100`)
    .join('\n');
}

const CASUAL_TOPIC_LABELS: Record<CasualTopicCategory, string> = {
  hobbies: 'Hobiler, oyunlar ve ilgi alanları',
  daily_news: 'Günlük gündem, maçlar ve güncel olaylar',
  pop_culture: 'Popüler kültür, dizi/film ve müzik',
  just_chat: 'Kafa dağıtma ve gündelik muhabbet',
};

export async function generateOzbenReply(params: {
  studentName: string;
  gradeLabel: string;
  currentMood: MoodKey;
  chatHistory: ChatMessage[];
  upcomingExams: UpcomingExam[];
  examGrades: ExamGrade[];
  userMessage: string;
  chatMode?: ChatMode;
}): Promise<OzbenReplyResult> {
  const ai = getAiClient();
  const firstName = params.studentName.split(' ')[0];
  const todayIso = new Date().toISOString().slice(0, 10);
  const requestedMode: ChatMode = params.chatMode ?? 'auto';
  const casualDetection = detectCasualChatIntent(params.userMessage);
  const effectiveMode: ChatMode =
    requestedMode === 'casual_chat' || casualDetection.isCasual ? 'casual_chat' : 'auto';
  const casualTopicHint = casualDetection.topic
    ? CASUAL_TOPIC_LABELS[casualDetection.topic]
    : 'Hobiler, güncel gündem, popüler kültür veya günlük sohbet';
  const recentHistory = params.chatHistory
    .slice(-8)
    .map((m) => `${m.role === 'user' ? firstName : 'ÖZBEN'}: ${m.text}`)
    .join('\n');
  const examSummary = formatExamContext(params.upcomingExams, todayIso);
  const gradesSummary = formatGradesContext(params.examGrades);

  const prompt =
    effectiveMode === 'casual_chat'
      ? `Bugünün tarihi: ${todayIso}.
Öğrenci: ${firstName} (${params.gradeLabel}).
Aktif mod: GÜNDELİK SOHBET MODU — Algılanan konu: ${casualTopicHint}.

Son konuşma akışı:
${recentHistory || '(Yeni sohbet)'}

${firstName}: ${params.userMessage}

Yukarıdaki mesaja göre JSON formatında şu alanları üret:
1. replyText: ÖZBEN'in doğal, esprili ve samimi abi/abla sohbet yanıtı (2-3 cümle). Tavsiye verme, ders/sınav açma, moral konuşması yapma; doğrudan hobiler, gündem, popüler kültür veya günlük konu üzerine muhabbete katıl.
2. stressScore: 2.5 ile 4.5 arası bir sayı (yalnızca açık bir kriz varsa yükselt). Öğrenciye gösterilmeyecek.
3. stressorCategory: "Günlük Akış" (yalnızca açıkça başka bir konu açıldıysa ilgili kategori).
4. recommendedTool: "none" (sadece literal panik krizi varsa "breathing_478").
5. suggestedMicroGoal: "".
6. isCrisisMode: Sadece açık bir panik krizi varsa true, aksi halde false.
7. detectedExamTitle: "".
8. detectedExamDate: "".
9. detectedExamCategory: "Okul Sınavı".
10. detectedGradeSubject: "".
11. detectedGradeExamName: "".
12. detectedGradeScore: -1.`
      : `Bugünün tarihi: ${todayIso}.
Öğrenci: ${firstName} (${params.gradeLabel}).
Arka plan ruh hali seçimi: ${MOOD_LABELS_TR[params.currentMood]} (Sadece arka plan bilgisidir; öğrenci açmadıkça moral konuşmasına girme).

Kayıtlı yaklaşan sınavlar:
${examSummary}

Mevcut sınav notları:
${gradesSummary}

Son konuşma akışı:
${recentHistory || '(Yeni sohbet)'}

${firstName}: ${params.userMessage}

Yukarıdaki mesaja göre JSON formatında şu alanları üret:
1. replyText: ÖZBEN'in mesaja uygun 2-3 cümlelik sıcak, doğal ve doğrudan yanıtı. Gündelik sohbette (hobiler, haberler, popüler kültür, müzik/dizi/oyun) tavsiye vermeden sadece muhabbete katıl; notlardan bahsederse yüksek notlara "bravo" diyerek kutla, düşük notlarda "bu derse biraz daha yüklenelim" diye samimi ve pratik yol göster; sınav tarihi/geri sayım sorulursa kalan günü paniksiz söyle ve aşamalara böl; aşırı panik varsa yumuşak sesle nefes/topraklama önerip değerinin notlardan ibaret olmadığını hatırlat.
2. stressScore: Bu mesajdaki stres düzeyi (1 ile 10 arası sayı; gündelik/nötr sohbette 2.5-4.5 arası). Öğrenciye gösterilmeyecek.
3. stressorCategory: "Sınav Kaygısı (YKS)", "Tükenmişlik", "Zaman Yönetimi", "Sosyal / Aile", "Günlük Akış" değerlerinden biri.
4. recommendedTool: Varsayılan olarak "none" seç. SADECE öğrenci açıkça yoğun kaygı/panik yaşarsa "breathing_478", ekrandan bunalırsa "screen_free_walk", içini dökmek isterse "brain_dump", ders/sınav için somut çalışma adımı isterse "micro_goal" seç. Gündelik sohbette mutlaka "none" olsun.
5. suggestedMicroGoal: recommendedTool "micro_goal" ise 5-15 dakikalık somut bir mikro-hedef, aksi halde boş string "".
6. isCrisisMode: Öğrenci sınav öncesi aşırı panik, tıkanma veya acil kaygı belirtiyorsa true, aksi halde false.
7. detectedExamTitle: Öğrenci mesajında YENİ bir gelecek sınav ve tarih belirttiyse sınavın kısa adı, yoksa boş string "".
8. detectedExamDate: detectedExamTitle doluysa YYYY-MM-DD formatında tarih, yoksa boş string "".
9. detectedExamCategory: detectedExamTitle doluysa "YKS", "LGS" veya "Okul Sınavı" değerlerinden biri.
10. detectedGradeSubject: Öğrenci mesajında YENİ bir sınav notu paylaştıysa (ör. "Matematik'ten 45 aldım", "Tarih 90 geldi") ders adı, yoksa boş string "".
11. detectedGradeExamName: detectedGradeSubject doluysa sınav adı (ör. "1. Yazılı" veya "Yazılı"), yoksa boş string "".
12. detectedGradeScore: detectedGradeSubject doluysa 0-100 arası sayısal not, yoksa -1.`;

  const response = await generateWithFallback(ai, (model) => ({
    model,
    contents: prompt,
    config: {
      systemInstruction:
        effectiveMode === 'casual_chat'
          ? CASUAL_CHAT_SYSTEM_INSTRUCTION
          : OZBEN_SYSTEM_INSTRUCTION,
      ...(model === 'gemini-4-hydrogen'
        ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
        : {}),
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          replyText: { type: Type.STRING },
          stressScore: { type: Type.NUMBER },
          stressorCategory: {
            type: Type.STRING,
            enum: [
              'Sınav Kaygısı (YKS)',
              'Tükenmişlik',
              'Zaman Yönetimi',
              'Sosyal / Aile',
              'Günlük Akış',
            ],
          },
          recommendedTool: {
            type: Type.STRING,
            enum: [
              'none',
              'breathing_478',
              'screen_free_walk',
              'brain_dump',
              'micro_goal',
            ],
          },
          suggestedMicroGoal: { type: Type.STRING },
          isCrisisMode: { type: Type.BOOLEAN },
          detectedExamTitle: { type: Type.STRING },
          detectedExamDate: { type: Type.STRING },
          detectedExamCategory: {
            type: Type.STRING,
            enum: ['YKS', 'LGS', 'Okul Sınavı'],
          },
          detectedGradeSubject: { type: Type.STRING },
          detectedGradeExamName: { type: Type.STRING },
          detectedGradeScore: { type: Type.NUMBER },
        },
        required: ['replyText', 'stressScore', 'stressorCategory', 'recommendedTool'],
      },
    },
  }));

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('ÖZBEN yanıt üretemedi. Lütfen tekrar deneyin.');
  }

  let parsed: Partial<{
    replyText: string;
    stressScore: number;
    stressorCategory: StressorCategory;
    recommendedTool: SelfSoothingTool;
    suggestedMicroGoal: string;
    isCrisisMode: boolean;
    detectedExamTitle: string;
    detectedExamDate: string;
    detectedExamCategory: ExamCategory;
    detectedGradeSubject: string;
    detectedGradeExamName: string;
    detectedGradeScore: number;
  }> = {};

  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('ÖZBEN yanıtı çözümlenemedi. Lütfen tekrar deneyin.');
  }

  const replyText = (parsed.replyText ?? '').trim();
  if (!replyText) {
    throw new Error('ÖZBEN yanıtı boş döndü. Lütfen tekrar deneyin.');
  }

  const examTitle = parsed.detectedExamTitle?.trim() || '';
  const examDate = parsed.detectedExamDate?.trim() || '';
  const detectedExam =
    examTitle && /^\d{4}-\d{2}-\d{2}$/.test(examDate)
      ? {
          title: examTitle,
          date: examDate,
          category: parsed.detectedExamCategory ?? 'Okul Sınavı',
        }
      : undefined;

  const gradeSubject = parsed.detectedGradeSubject?.trim() || '';
  const gradeScore = parsed.detectedGradeScore;
  const detectedGrade =
    gradeSubject && typeof gradeScore === 'number' && gradeScore >= 0 && gradeScore <= 100
      ? {
          subject: gradeSubject,
          examName: parsed.detectedGradeExamName?.trim() || 'Yazılı',
          score: Math.round(gradeScore),
        }
      : undefined;

  const finalTool: SelfSoothingTool = parsed.isCrisisMode
    ? 'breathing_478'
    : effectiveMode === 'casual_chat'
      ? 'none'
      : (parsed.recommendedTool ?? 'none');
  const rawMicroGoal = parsed.suggestedMicroGoal?.trim() || '';
  const sanitizedMicroGoal =
    finalTool === 'micro_goal' && rawMicroGoal && rawMicroGoal.toLowerCase() !== 'none'
      ? rawMicroGoal
      : undefined;

  return {
    replyText,
    assessment: {
      stressScore:
        typeof parsed.stressScore === 'number'
          ? Math.min(10, Math.max(1, parsed.stressScore))
          : 5,
      stressorCategory: parsed.stressorCategory ?? 'Günlük Akış',
      recommendedTool: finalTool,
      suggestedMicroGoal: sanitizedMicroGoal,
      isCrisisMode: Boolean(parsed.isCrisisMode),
      detectedExam,
      detectedGrade,
    },
  };
}

export async function generateMicroGoalEncouragement(goalTitle: string): Promise<string> {
  const ai = getAiClient();
  const response = await generateWithFallback(ai, (model) => ({
    model,
    contents: `Öğrenci az önce şu adımı tamamladı: "${goalTitle}". Ona süreç odaklı, emeğini ve kararlılığını içtenlikle kutlayan samimi abi/abla tonunda 1-2 cümlelik kısa bir tebrik mesajı yaz (ör. "Harika iş çıkardın, bu tempoyu bozmak yok!" havasında). Yasaklı ifadeleri asla kullanma.`,
    config: {
      systemInstruction: OZBEN_SYSTEM_INSTRUCTION,
      ...(model === 'gemini-4-hydrogen'
        ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
        : {}),
    },
  }));
  return (response.text ?? '').trim();
}
