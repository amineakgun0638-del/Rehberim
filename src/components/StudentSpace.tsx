import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Award,
  Check,
  CheckCheck,
  Clock,
  Feather,
  Flame,
  Footprints,
  NotebookPen,
  Pause,
  Play,
  RotateCcw,
  Wind,
  X,
} from 'lucide-react';
import { BreathingPacer } from './BreathingPacer';
import { OzbenMascot, type MascotMood } from './OzbenMascot';
import { detectCasualChatIntent } from '../utils/chatTopicDetector';
import type {
  ChatMode,
  MoodKey,
  SelfSoothingTool,
  StudentPublicState,
  StudentSummaryOption,
} from '../types';

interface StudentSpaceProps {
  studentState: StudentPublicState | null;
  studentOptions: StudentSummaryOption[];
  selectedStudentId: string;
  onSelectStudent: (studentId: string) => void;
  onMoodChange: (mood: MoodKey) => Promise<void>;
  onSendMessage: (message: string, chatMode?: ChatMode) => Promise<boolean>;
  onAddMicroGoal: (title: string, durationMinutes: number) => Promise<void>;
  onOpenGoalsTab: () => void;
  onOpenExamsTab: () => void;
  onOpenBreathingTool: (mode: 'breathing' | 'walk' | 'brain_dump') => void;
  isSending: boolean;
  errorMessage: string | null;
}

const MOOD_OPTIONS: Array<{ key: MoodKey; label: string }> = [
  { key: 'yorgun', label: 'Yorgun' },
  { key: 'kaygili', label: 'Kaygılı' },
  { key: 'dalgin', label: 'Dalgın' },
  { key: 'sakin', label: 'Sakin' },
  { key: 'enerjik', label: 'Enerjik' },
];

const AUTO_QUICK_PROMPTS = [
  { label: 'Naber?', message: 'Naber, bugün nasıl gidiyor?' },
  { label: 'Gündelik sohbet', message: 'Bugün okulda acayip sıkıldım, biraz havadan sudan konuşalım' },
  { label: 'Sınav takibi', message: 'Yaklaşan sınavlarıma kaç gün kaldı, süreyi nasıl bölelim?' },
  { label: 'Çok gerildim', message: 'Sınav öncesi çok panik oldum, elim ayağım titriyor' },
];

const CASUAL_QUICK_PROMPTS = [
  { label: 'Hobiler & Oyun', message: 'Son zamanlarda sarıp oynadığın ya da takip ettiğin oyun, hobi ne var?' },
  { label: 'Dizi / Popüler Kültür', message: 'Bu ara herkesin konuştuğu dizi, film veya müziklerden ne dinliyorsun?' },
  { label: 'Gündelik Gündem', message: 'Bugün gündemde veya sosyal medyada karşına çıkan ilginç bir şey oldu mu?' },
  { label: 'Kafa Dağıtma', message: 'Ders falan konuşmayalım, bugün okul dışında nelerle uğraşıyorsun?' },
];

const MASCOT_MOOD_OPTIONS: Array<{
  key: MascotMood;
  label: string;
  headline: string;
  subline: string;
}> = [
  {
    key: 'happy',
    label: 'Mutlu',
    headline: 'Keyfin yerindeyse ne güzel.',
    subline: 'İstersen havadan sudan konuşalım, istersen günü birlikte planlayalım.',
  },
  {
    key: 'thoughtful',
    label: 'Düşünceli',
    headline: 'Acelen yok, yanındayım.',
    subline: 'Kafanı kurcalayanları tek tek konuşup hafifletebiliriz.',
  },
  {
    key: 'motivating',
    label: 'Motive',
    headline: 'Bugünlük küçük adımlar yeter.',
    subline: '5 dakika başlamak, hiç başlamamaktan her zaman büyüktür.',
  },
];

export function StudentSpace({
  studentState,
  studentOptions,
  selectedStudentId,
  onSelectStudent,
  onMoodChange,
  onSendMessage,
  onAddMicroGoal,
  onOpenGoalsTab,
  onOpenExamsTab,
  onOpenBreathingTool,
  isSending,
  errorMessage,
}: StudentSpaceProps) {
  const [chatInput, setChatInput] = useState('');
  const [chatMode, setChatMode] = useState<ChatMode>('auto');
  const [manualMascotMood, setManualMascotMood] = useState<MascotMood | null>(null);
  const [failedMessage, setFailedMessage] = useState<{ text: string; mode: ChatMode } | null>(null);
  const [addedSuggestions, setAddedSuggestions] = useState<Record<string, boolean>>({});

  const [activeInlineWidget, setActiveInlineWidget] = useState<
    'breathing' | 'pomodoro' | 'journal' | null
  >(null);

  const [localReflections, setLocalReflections] = useState<
    Array<{ id: string; text: string; timestamp: string }>
  >([]);

  // Inline 15:00 Mikro Odak (Pomodoro) Timer
  const [pomoDurationMins, setPomoDurationMins] = useState<5 | 10 | 15>(15);
  const [pomoSeconds, setPomoSeconds] = useState(15 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);

  // Inline Ephemeral Burn Journal ("İç Dök" - never persisted)
  const [journalText, setJournalText] = useState('');

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setLocalReflections([]);
    setFailedMessage(null);
    setManualMascotMood(null);
  }, [selectedStudentId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [studentState?.chatHistory.length, localReflections.length, isSending]);

  useEffect(() => {
    if (!pomoRunning) return;
    const timer = window.setInterval(() => {
      setPomoSeconds((prev) => {
        if (prev <= 1) {
          setPomoRunning(false);
          const nowLabel = new Date().toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
          });
          setLocalReflections((r) => [
            ...r,
            {
              id: `pomo-done-${Date.now()}`,
              text: `${pomoDurationMins} dakikalık odak süreni tamamladın! Zor günlerde bile adım atabildiğin için harika iş çıkardın, şimdi kısa bir nefes molası ver.`,
              timestamp: nowLabel,
            },
          ]);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pomoRunning, pomoDurationMins]);

  const toggleInlineWidget = (widget: 'breathing' | 'pomodoro' | 'journal') => {
    setManualMascotMood(null);
    setActiveInlineWidget((prev) => (prev === widget ? null : widget));
  };

  const handleChangePomoPreset = (mins: 5 | 10 | 15) => {
    setPomoRunning(false);
    setPomoDurationMins(mins);
    setPomoSeconds(mins * 60);
  };

  const handleResetPomo = () => {
    setPomoRunning(false);
    setPomoSeconds(pomoDurationMins * 60);
  };

  const handleBurnJournal = () => {
    if (!journalText.trim()) return;
    setJournalText('');
    setActiveInlineWidget(null);
    const nowLabel = new Date().toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setLocalReflections((r) => [
      ...r,
      {
        id: `burn-${Date.now()}`,
        text: 'Zihnindekileri kağıda döküp sildin. Biraz daha hafiflemiş hissediyor musun?',
        timestamp: nowLabel,
      },
    ]);
  };

  const resolveEffectiveMode = (messageText: string): ChatMode => {
    if (chatMode === 'casual_chat') return 'casual_chat';
    return detectCasualChatIntent(messageText).isCasual ? 'casual_chat' : 'auto';
  };

  const dispatchChatMessage = async (text: string, modeOverride?: ChatMode, restoreInputOnFail = false) => {
    setManualMascotMood(null);
    const targetMode = modeOverride ?? resolveEffectiveMode(text);
    const ok = await onSendMessage(text, targetMode);
    if (ok) {
      setFailedMessage(null);
    } else {
      setFailedMessage({ text, mode: targetMode });
      if (restoreInputOnFail) {
        setChatInput((prev) => (prev ? prev : text));
      }
    }
    return ok;
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || isSending) return;
    setChatInput('');
    await dispatchChatMessage(text, resolveEffectiveMode(text), true);
  };

  const handleAcceptSuggestedGoal = async (msgId: string, goalText: string) => {
    if (addedSuggestions[msgId]) return;
    await onAddMicroGoal(goalText, 15);
    setAddedSuggestions((prev) => ({ ...prev, [msgId]: true }));
  };

  const renderToolHelper = (
    msgId: string,
    tool?: SelfSoothingTool,
    suggestedGoal?: string,
    isCrisisMode?: boolean
  ) => {
    if (isCrisisMode) {
      return (
        <div className="mt-2.5 bg-teal-50/85 border border-teal-200/80 rounded-2xl p-3 space-y-2">
          <div className="text-xs text-teal-950 leading-relaxed">
            <span className="font-semibold text-teal-800">Sakinleşme Modu:</span>{' '}
            Değerin hiçbir sınav notuyla ölçülmez. Şu an sadece omuzlarını indirip 3 tur nefes alalım.
          </div>
          <button
            type="button"
            onClick={() => setActiveInlineWidget('breathing')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-teal-900 bg-white border border-teal-200 rounded-xl hover:bg-teal-100/60 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Wind className="w-3.5 h-3.5 text-teal-700" />
            <span>4-7-8 Nefesle Sakinleş</span>
          </button>
        </div>
      );
    }

    if (!tool || tool === 'none') return null;

    if (tool === 'micro_goal' && suggestedGoal) {
      const alreadyAdded = Boolean(addedSuggestions[msgId]);
      return (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 bg-rose-50/70 border border-rose-200/80 rounded-xl px-3.5 py-2.5">
          <div className="text-xs text-slate-800">
            <span className="font-semibold text-rose-700">Küçük Adım Önerisi:</span>{' '}
            <span>{suggestedGoal}</span>
          </div>
          <button
            type="button"
            disabled={alreadyAdded}
            onClick={() => handleAcceptSuggestedGoal(msgId, suggestedGoal)}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg bg-gradient-to-tr from-[#E30613] to-rose-500 text-white hover:opacity-95 disabled:opacity-50 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{alreadyAdded ? 'Listene Eklendi' : 'Mikro-Hedefe Ekle'}</span>
          </button>
        </div>
      );
    }

    if (tool === 'breathing_478') {
      return (
        <div className="mt-2.5">
          <button
            type="button"
            onClick={() => setActiveInlineWidget('breathing')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Wind className="w-3.5 h-3.5" />
            <span>4-7-8 Nefes Egzersizini Aç</span>
          </button>
        </div>
      );
    }

    if (tool === 'screen_free_walk') {
      return (
        <div className="mt-2.5">
          <button
            type="button"
            onClick={() => onOpenBreathingTool('walk')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Footprints className="w-3.5 h-3.5" />
            <span>10 Dk Ekransız Mola Sayacı</span>
          </button>
        </div>
      );
    }

    if (tool === 'brain_dump') {
      return (
        <div className="mt-2.5">
          <button
            type="button"
            onClick={() => setActiveInlineWidget('journal')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Feather className="w-3.5 h-3.5" />
            <span>İç Dök Alanını Aç</span>
          </button>
        </div>
      );
    }

    return null;
  };

  if (!studentState) {
    return (
      <div className="max-w-[1200px] mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6">
          <div className="h-[560px] glass-surface rounded-3xl animate-pulse" />
          <div className="h-[560px] glass-surface rounded-3xl animate-pulse" />
        </div>
      </div>
    );
  }

  const pomoMins = String(Math.floor(pomoSeconds / 60)).padStart(2, '0');
  const pomoSecs = String(pomoSeconds % 60).padStart(2, '0');
  const activeGoalsCount = studentState.microGoals.filter(
    (g) => (g.status ?? (g.completed ? 'completed' : 'active')) === 'active'
  ).length;
  const gradesList = studentState.examGrades ?? [];
  const gradesAverage =
    gradesList.length > 0
      ? (gradesList.reduce((acc, g) => acc + g.score, 0) / gradesList.length).toFixed(1)
      : null;

  const lastAssistantMsg = [...studentState.chatHistory]
    .reverse()
    .find((m) => m.role === 'assistant');

  const derivedMascotMood: MascotMood = (() => {
    if (isSending || activeInlineWidget === 'journal' || activeInlineWidget === 'breathing') {
      return 'thoughtful';
    }
    if (studentState.encouragementBanner || activeInlineWidget === 'pomodoro') {
      return 'motivating';
    }
    if (lastAssistantMsg?.isCrisisMode) {
      return 'thoughtful';
    }
    if (lastAssistantMsg?.recommendedTool === 'micro_goal') {
      return 'motivating';
    }
    if (chatMode === 'casual_chat') {
      return 'happy';
    }
    if (studentState.currentMood === 'enerjik') {
      return 'motivating';
    }
    if (studentState.currentMood === 'sakin') {
      return 'happy';
    }
    return 'thoughtful';
  })();

  const activeMascotMood: MascotMood = manualMascotMood ?? derivedMascotMood;
  const activeMascotCopy =
    MASCOT_MOOD_OPTIONS.find((item) => item.key === activeMascotMood) ??
    MASCOT_MOOD_OPTIONS[2];

  const handleCycleMascotMood = () => {
    const order: MascotMood[] = ['happy', 'thoughtful', 'motivating'];
    const nextIdx = (order.indexOf(activeMascotMood) + 1) % order.length;
    setManualMascotMood(order[nextIdx]);
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-6 items-start">
        {/* Main Column: Flexible Chat Viewport that never clips or hides composer */}
        <section
          aria-label="ÖZBEN Sohbet Alanı"
          className="flex flex-col lg:h-[calc(100vh-112px)] lg:min-h-[580px] space-y-3"
        >
          {/* Minimal Status Header & 3 Interactive Inline Tools */}
          <div className="glass-surface rounded-3xl p-4 space-y-3 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <OzbenMascot
                  variant="avatar"
                  mood={activeMascotMood}
                  sizeClass="w-11 h-11"
                  className="rounded-2xl"
                  alt="ÖZBEN maskotu"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-slate-900 text-base tracking-tight">
                      ÖZBEN
                    </h2>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <label htmlFor="student-switcher" className="sr-only">
                      Öğrenci Seçimi
                    </label>
                    <select
                      id="student-switcher"
                      value={selectedStudentId}
                      onChange={(e) => onSelectStudent(e.target.value)}
                      className="text-xs font-medium text-slate-700 bg-white/80 border border-slate-200/80 rounded-lg px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-rose-500 cursor-pointer"
                    >
                      {studentOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name} · {opt.gradeLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Senin alanın · Yargı yok ·{' '}
                    <span className="font-semibold text-rose-600 font-mono tabular-nums">
                      {studentState.streakDays}. Gün
                    </span>
                  </p>
                </div>
              </div>

              {/* 3 Interactive Tools: Nefes | Odak | İç Dök */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleInlineWidget('breathing')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeInlineWidget === 'breathing'
                      ? 'bg-rose-100 border-rose-200 text-rose-700'
                      : 'bg-rose-50/80 border-rose-100 text-rose-600 hover:bg-rose-100'
                  }`}
                >
                  <Wind className="w-3.5 h-3.5" />
                  <span>Nefes</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleInlineWidget('pomodoro')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeInlineWidget === 'pomodoro'
                      ? 'bg-indigo-100 border-indigo-200 text-indigo-700'
                      : 'bg-indigo-50/80 border-indigo-100 text-indigo-600 hover:bg-indigo-100'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Odak</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleInlineWidget('journal')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeInlineWidget === 'journal'
                      ? 'bg-emerald-100 border-emerald-200 text-emerald-800'
                      : 'bg-emerald-50/80 border-emerald-100 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  <Feather className="w-3.5 h-3.5" />
                  <span>İç Dök</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2 overflow-x-auto">
                <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                  Bugün nasıl hissediyorsun:
                </span>
                <div
                  role="group"
                  aria-label="Günlük ruh hali seçimi"
                  className="inline-flex items-center gap-0.5 p-1 bg-slate-100/80 rounded-xl border border-slate-200/60 shrink-0"
                >
                  {MOOD_OPTIONS.map((m) => {
                    const active = studentState.currentMood === m.key;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => {
                          setManualMascotMood(null);
                          void onMoodChange(m.key);
                        }}
                        className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white text-rose-600 shadow-sm'
                            : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs text-slate-500 whitespace-nowrap">Mod:</span>
                <div
                  role="group"
                  aria-label="Sohbet modu seçimi"
                  className="inline-flex items-center gap-0.5 p-1 bg-slate-100/80 rounded-xl border border-slate-200/60 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => setChatMode('auto')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      chatMode === 'auto'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Doğal Akış
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatMode('casual_chat')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      chatMode === 'casual_chat'
                        ? 'bg-white text-rose-600 shadow-sm'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Gündelik Sohbet
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* TOOL 1: Smooth 60fps 4-7-8 Breathing Pacer */}
          {activeInlineWidget === 'breathing' && (
            <div className="shrink-0">
              <BreathingPacer
                compact
                autoStart
                onClose={() => setActiveInlineWidget(null)}
              />
            </div>
          )}

          {/* TOOL 2: Mikro Odak Modu (5 / 10 / 15 dk Pomodoro) */}
          {activeInlineWidget === 'pomodoro' && (
            <div className="glass-strong rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 msg-enter shrink-0">
              <div className="flex items-center gap-4">
                <div className="text-3xl font-bold font-mono tabular-nums text-slate-800">
                  {pomoMins}:{pomoSecs}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-indigo-600">
                      Mikro Odak Modu
                    </span>
                    <div className="inline-flex items-center gap-1">
                      {([5, 10, 15] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => handleChangePomoPreset(m)}
                          className={`px-2 py-0.5 text-[11px] font-mono tabular-nums rounded-md transition-colors cursor-pointer ${
                            pomoDurationMins === m
                              ? 'bg-indigo-100 text-indigo-700 font-semibold'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {m}dk
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Sadece seçtiğin süreye odaklan, gerisini düşünme.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPomoRunning((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  {pomoRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Duraklat</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>{pomoSeconds < pomoDurationMins * 60 ? 'Devam Et' : 'Başlat'}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleResetPomo}
                  aria-label="Odak sayacını sıfırla"
                  className="p-2 text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveInlineWidget(null)}
                  aria-label="Odak sayacını kapat"
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* TOOL 3: Zihin Boşaltma Alanı (İç Dök — Kaydedilmez) */}
          {activeInlineWidget === 'journal' && (
            <div className="glass-strong rounded-3xl p-4 sm:p-5 space-y-2.5 msg-enter shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold text-emerald-700">
                    Zihin Boşaltma Alanı
                  </span>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Kafanı kurcalayan her şeyi buraya yaz. Kaydedilmez, kimse görmez.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveInlineWidget(null)}
                  aria-label="Zihin defterini kapat"
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <textarea
                rows={2}
                value={journalText}
                onChange={(e) => setJournalText(e.target.value)}
                placeholder="İçinden geçenleri sansürsüzce dök..."
                className="w-full bg-white/90 border border-slate-200 rounded-2xl p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
              />

              <button
                type="button"
                disabled={!journalText.trim()}
                onClick={handleBurnJournal}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white text-xs font-semibold py-2.5 rounded-xl transition-colors cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Yazdıklarımı Yak ve Zihnimi Hafiflet</span>
              </button>
            </div>
          )}

          {/* Process-Focused Encouragement Banner */}
          {studentState.encouragementBanner && (
            <div className="glass-strong rounded-2xl px-4 py-3 border-emerald-200/80 text-sm text-emerald-900 msg-enter shrink-0">
              <span className="font-semibold text-emerald-700">ÖZBEN:</span>{' '}
              <span>{studentState.encouragementBanner}</span>
            </div>
          )}

          {/* Chat Message Stream (never collapses below 240px) */}
          <div className="flex-1 min-h-[240px] glass-surface rounded-3xl p-5 overflow-y-auto space-y-4">
            {studentState.chatHistory.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const isLatestMsg = idx === studentState.chatHistory.length - 1;
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2.5 msg-enter ${
                    isUser ? 'flex-row-reverse' : ''
                  }`}
                >
                  {isUser ? (
                    <div className="w-7 h-7 rounded-xl bg-slate-800 text-white flex items-center justify-center text-xs font-bold shrink-0">
                      {studentState.name.charAt(0)}
                    </div>
                  ) : (
                    <OzbenMascot
                      variant="avatar"
                      mood={isLatestMsg ? activeMascotMood : 'happy'}
                      sizeClass="w-8 h-8"
                      className="rounded-xl"
                      alt="ÖZBEN"
                    />
                  )}

                  <div
                    className={`max-w-[82%] sm:max-w-[76%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                      isUser
                        ? 'bg-gradient-to-tr from-[#E30613] to-rose-500 text-white rounded-br-sm shadow-rose-200/70'
                        : 'bg-white/95 border border-slate-100 text-slate-700 rounded-bl-sm'
                    }`}
                  >
                    <p>{msg.text}</p>
                    <div
                      className={`mt-1.5 text-[10px] tabular-nums ${
                        isUser ? 'text-rose-100 text-right' : 'text-slate-400'
                      }`}
                    >
                      {msg.timestamp}
                    </div>
                    {!isUser &&
                      renderToolHelper(
                        msg.id,
                        msg.recommendedTool,
                        msg.suggestedMicroGoal,
                        msg.isCrisisMode
                      )}
                  </div>
                </div>
              );
            })}

            {localReflections.map((refMsg) => (
              <div key={refMsg.id} className="flex items-end gap-2.5 msg-enter">
                <OzbenMascot
                  variant="avatar"
                  mood="motivating"
                  sizeClass="w-8 h-8"
                  className="rounded-xl"
                  alt="ÖZBEN"
                />
                <div className="max-w-[82%] sm:max-w-[76%] rounded-2xl rounded-bl-sm px-4 py-3 text-sm leading-relaxed shadow-sm bg-white/95 border border-slate-100 text-slate-700">
                  <p>{refMsg.text}</p>
                  <div className="mt-1.5 text-[10px] tabular-nums text-slate-400">
                    {refMsg.timestamp}
                  </div>
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex items-end gap-2.5 msg-enter" aria-label="ÖZBEN yazıyor">
                <OzbenMascot
                  variant="avatar"
                  mood="thoughtful"
                  sizeClass="w-8 h-8"
                  className="rounded-xl"
                  alt="ÖZBEN düşünüyor"
                />
                <div className="bg-white/95 border border-slate-100 px-4 py-3.5 rounded-2xl rounded-bl-sm shadow-sm flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-rose-400 rounded-full typing-dot" />
                  <span className="w-1.5 h-1.5 bg-rose-400 rounded-full typing-dot" />
                  <span className="w-1.5 h-1.5 bg-rose-400 rounded-full typing-dot" />
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Quick Prompts + Floating Input Bar */}
          <div className="space-y-2.5 shrink-0">
            {errorMessage && (
              <div
                role="alert"
                className="px-4 py-2.5 text-xs text-red-800 bg-red-50/90 border border-red-200 rounded-2xl flex flex-wrap items-center justify-between gap-2"
              >
                <span>{errorMessage}</span>
                {failedMessage && (
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => {
                      const pending = failedMessage;
                      setChatInput((prev) => (prev === pending.text ? '' : prev));
                      void dispatchChatMessage(pending.text, pending.mode, true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-red-200 text-red-700 font-semibold hover:bg-red-100/70 transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Tekrar Dene</span>
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 px-1">
              {(chatMode === 'casual_chat' ? CASUAL_QUICK_PROMPTS : AUTO_QUICK_PROMPTS).map((qp) => (
                <button
                  key={qp.label}
                  type="button"
                  disabled={isSending}
                  onClick={() => void dispatchChatMessage(qp.message, resolveEffectiveMode(qp.message))}
                  className="glass-surface hover:bg-white text-slate-600 hover:text-rose-600 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {qp.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleChatSubmit}
              className="glass-strong rounded-2xl p-1.5 pl-4 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={
                  chatMode === 'casual_chat'
                    ? 'Hobiler, gündem veya popüler kültürden konuş...'
                    : "ÖZBEN'e bir şeyler yaz..."
                }
                disabled={isSending}
                className="flex-1 min-w-0 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none py-2"
              />
              <button
                type="submit"
                disabled={isSending || !chatInput.trim()}
                aria-label="Mesaj gönder"
                className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#E30613] to-rose-500 hover:opacity-95 disabled:opacity-40 text-white transition-opacity shadow-sm shadow-rose-200 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            </form>
          </div>
        </section>

        {/* Right Sidebar: ÖZBEN Mascot Card + Other Tabs + Soothing Shortcuts */}
        <aside className="space-y-5">
          <div className="glass-surface rounded-3xl p-4 space-y-3">
            <div className="flex items-center gap-3.5">
              <OzbenMascot
                variant="portrait"
                mood={activeMascotMood}
                sizeClass="w-24 h-24"
                className="rounded-2xl"
                onClick={handleCycleMascotMood}
                alt="ÖZBEN yol arkadaşın"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 leading-snug">
                  {activeMascotCopy.headline}
                </p>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {activeMascotCopy.subline}
                </p>
              </div>
            </div>

            <div
              role="group"
              aria-label="ÖZBEN maskot ifadesi"
              className="grid grid-cols-3 gap-1 p-1 bg-slate-100/80 rounded-xl border border-slate-200/60"
            >
              {MASCOT_MOOD_OPTIONS.map((opt) => {
                const selected = activeMascotMood === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setManualMascotMood(opt.key)}
                    className={`py-1.5 px-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      selected
                        ? 'bg-white text-rose-600 shadow-sm font-semibold'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="glass-surface rounded-3xl p-4 space-y-2.5">
            <h2 className="text-sm font-bold text-slate-800 px-1">
              Diğer Alanlar
            </h2>

            <button
              type="button"
              onClick={onOpenGoalsTab}
              className="w-full flex items-center justify-between gap-3 p-3 text-left bg-white/80 border border-slate-200/70 rounded-2xl hover:bg-rose-50/70 hover:border-rose-200 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <CheckCheck className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800">
                    Mikro-Hedefler
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                    {activeGoalsCount} aktif hedef
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-rose-600 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onOpenExamsTab}
              className="w-full flex items-center justify-between gap-3 p-3 text-left bg-white/80 border border-slate-200/70 rounded-2xl hover:bg-rose-50/70 hover:border-rose-200 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800">
                    Sınav & Notlar
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                    {gradesAverage !== null ? `Ort. ${gradesAverage}` : 'Not yok'} ·{' '}
                    {(studentState.upcomingExams ?? []).length} sınav
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-rose-600 shrink-0" />
            </button>
          </div>

          <div className="glass-surface rounded-3xl p-4">
            <h2 className="text-sm font-bold text-slate-800 mb-2 px-1">
              Sakinleşme Araçları
            </h2>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onOpenBreathingTool('breathing')}
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium text-slate-800 bg-white/80 border border-slate-200/70 rounded-xl hover:bg-rose-50/70 hover:border-rose-200 hover:text-rose-700 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Wind className="w-4 h-4 text-rose-600" />
                  <span>4-7-8 Nefes Egzersizi</span>
                </span>
                <span className="text-slate-400">Başlat</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenBreathingTool('walk')}
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium text-slate-800 bg-white/80 border border-slate-200/70 rounded-xl hover:bg-rose-50/70 hover:border-rose-200 hover:text-rose-700 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Footprints className="w-4 h-4 text-rose-600" />
                  <span>10 Dk Ekransız Mola</span>
                </span>
                <span className="text-slate-400">Sayacı Aç</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenBreathingTool('brain_dump')}
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium text-slate-800 bg-white/80 border border-slate-200/70 rounded-xl hover:bg-rose-50/70 hover:border-rose-200 hover:text-rose-700 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <NotebookPen className="w-4 h-4 text-rose-600" />
                  <span>Kafa Boşaltma Defteri</span>
                </span>
                <span className="text-slate-400">Yaz</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
