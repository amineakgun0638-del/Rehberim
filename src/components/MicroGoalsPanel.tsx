import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CheckCheck,
  ListPlus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { MicroGoal, MicroGoalStatus } from '../types';

interface MicroGoalsPanelProps {
  microGoals: MicroGoal[];
  onAddMicroGoal: (title: string, durationMinutes: number) => Promise<void>;
  onAddMicroGoalsBatch: (
    items: Array<{ title: string; durationMinutes: number }>
  ) => Promise<void>;
  onToggleMicroGoal: (goalId: string) => Promise<void>;
  onSetMicroGoalStatus: (goalId: string, status: MicroGoalStatus) => Promise<void>;
  onClearFinishedMicroGoals: () => Promise<void>;
  onDeleteMicroGoal: (goalId: string) => Promise<void>;
}

const DURATION_OPTIONS = [5, 10, 15, 20] as const;

const QUICK_GOAL_PRESETS: Array<{ label: string; title: string; minutes: number }> = [
  { label: '+ 15 dk Paragraf', title: '15 dk tek bir paragraf testi çöz', minutes: 15 },
  { label: '+ 10 dk Konu Tekrarı', title: '10 dk bugünkü notları gözden geçir', minutes: 10 },
  { label: '+ 5 dk Su & Mola', title: '5 dk ayağa kalk, su iç ve nefes al', minutes: 5 },
  { label: '+ 15 dk 10 Soru', title: '15 dk sadece 10 soru çöz', minutes: 15 },
];

function getGoalStatus(goal: MicroGoal): MicroGoalStatus {
  if (goal.status) return goal.status;
  return goal.completed ? 'completed' : 'active';
}

export function MicroGoalsPanel({
  microGoals,
  onAddMicroGoal,
  onAddMicroGoalsBatch,
  onToggleMicroGoal,
  onSetMicroGoalStatus,
  onClearFinishedMicroGoals,
  onDeleteMicroGoal,
}: MicroGoalsPanelProps) {
  const [composerMode, setComposerMode] = useState<'single' | 'multi'>('single');
  const [singleInput, setSingleInput] = useState('');
  const [multiInput, setMultiInput] = useState('');
  const [selectedMinutes, setSelectedMinutes] = useState<number>(10);
  const [listFilter, setListFilter] = useState<'all' | 'active' | 'completed'>('all');

  // Active inline focus timer for one goal at a time
  const [runningGoalId, setRunningGoalId] = useState<string | null>(null);
  const [isTimerPaused, setIsTimerPaused] = useState(false);
  const [remainingSecondsByGoal, setRemainingSecondsByGoal] = useState<Record<string, number>>({});

  // Brief non-blocking undo prompt when a goal is removed from list
  const [lastRemovedNotice, setLastRemovedNotice] = useState<string | null>(null);

  const singleInputRef = useRef<HTMLInputElement | null>(null);
  const noticeTimeoutRef = useRef<number | null>(null);

  const activeGoals = useMemo(
    () => microGoals.filter((g) => getGoalStatus(g) === 'active'),
    [microGoals]
  );
  const completedGoals = useMemo(
    () => microGoals.filter((g) => getGoalStatus(g) !== 'active'),
    [microGoals]
  );

  // Stop timer if the running goal is no longer active
  useEffect(() => {
    if (!runningGoalId) return;
    const stillActive = activeGoals.some((g) => g.id === runningGoalId);
    if (!stillActive) {
      setRunningGoalId(null);
      setIsTimerPaused(false);
    }
  }, [activeGoals, runningGoalId]);

  // Smooth 1s countdown for the active goal timer
  useEffect(() => {
    if (!runningGoalId || isTimerPaused) return;
    const interval = window.setInterval(() => {
      setRemainingSecondsByGoal((prev) => {
        const current = prev[runningGoalId];
        if (current === undefined) return prev;
        if (current <= 1) {
          window.clearInterval(interval);
          const finishedId = runningGoalId;
          setRunningGoalId(null);
          setIsTimerPaused(false);
          void onSetMicroGoalStatus(finishedId, 'completed');
          const next = { ...prev };
          delete next[finishedId];
          return next;
        }
        return { ...prev, [runningGoalId]: current - 1 };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [runningGoalId, isTimerPaused, onSetMicroGoalStatus]);

  useEffect(() => {
    return () => {
      if (noticeTimeoutRef.current) window.clearTimeout(noticeTimeoutRef.current);
    };
  }, []);

  const parsedMultiLines = useMemo(
    () =>
      multiInput
        .split(/\r?\n/)
        .map((line) => line.replace(/^[-•*]\s*/, '').trim())
        .filter((line) => line.length > 0),
    [multiInput]
  );

  const showNotice = (msg: string) => {
    setLastRemovedNotice(msg);
    if (noticeTimeoutRef.current) window.clearTimeout(noticeTimeoutRef.current);
    noticeTimeoutRef.current = window.setTimeout(() => {
      setLastRemovedNotice(null);
    }, 3200);
  };

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = singleInput.trim();
    if (!trimmed) return;
    setSingleInput('');
    if (listFilter === 'completed') setListFilter('all');
    singleInputRef.current?.focus();
    await onAddMicroGoal(trimmed, selectedMinutes);
  };

  const handleMultiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedMultiLines.length === 0) return;
    const items = parsedMultiLines.map((title) => ({
      title,
      durationMinutes: selectedMinutes,
    }));
    setMultiInput('');
    if (listFilter === 'completed') setListFilter('all');
    await onAddMicroGoalsBatch(items);
  };

  const handleQuickPreset = async (title: string, minutes: number) => {
    if (listFilter === 'completed') setListFilter('all');
    await onAddMicroGoal(title, minutes);
  };

  const handleToggleGoalTimer = (goal: MicroGoal) => {
    if (runningGoalId === goal.id) {
      setIsTimerPaused((prev) => !prev);
      return;
    }
    setRemainingSecondsByGoal((prev) => ({
      ...prev,
      [goal.id]: prev[goal.id] ?? goal.durationMinutes * 60,
    }));
    setRunningGoalId(goal.id);
    setIsTimerPaused(false);
  };

  const handleMarkCompleted = async (goal: MicroGoal) => {
    if (runningGoalId === goal.id) {
      setRunningGoalId(null);
      setIsTimerPaused(false);
    }
    setRemainingSecondsByGoal((prev) => {
      if (!(goal.id in prev)) return prev;
      const next = { ...prev };
      delete next[goal.id];
      return next;
    });
    await onSetMicroGoalStatus(goal.id, 'completed');
  };

  const handleRemoveFromList = async (goal: MicroGoal) => {
    if (runningGoalId === goal.id) {
      setRunningGoalId(null);
      setIsTimerPaused(false);
    }
    showNotice(`"${goal.title}" listeden kaldırıldı`);
    await onDeleteMicroGoal(goal.id);
  };

  const handleClearCompleted = async () => {
    showNotice('Bitirilen hedefler listeden kaldırıldı');
    await onClearFinishedMicroGoals();
  };

  const visibleGoals = useMemo(() => {
    if (listFilter === 'active') return activeGoals;
    if (listFilter === 'completed') return completedGoals;
    // Keep active goals smoothly at the top and completed ('bitirildi') below
    return [...activeGoals, ...completedGoals];
  }, [listFilter, activeGoals, completedGoals]);

  return (
    <div className="glass-surface rounded-3xl p-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3.5">
        <div>
          <h2 className="text-base font-bold text-slate-800">Mikro-Hedefler</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Birden fazla hedef ekle, bitirildi işaretle veya listeden kaldır
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-600 shrink-0 pt-0.5">
          {completedGoals.length}/{microGoals.length} bitirildi
        </span>
      </div>

      {/* Mode Switch + Duration Picker */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div
          role="group"
          aria-label="Hedef ekleme modu"
          className="inline-flex items-center p-0.5 bg-slate-100/90 border border-slate-200/70 rounded-xl"
        >
          <button
            type="button"
            onClick={() => setComposerMode('single')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors cursor-pointer ${
              composerMode === 'single'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Tekli
          </button>
          <button
            type="button"
            onClick={() => setComposerMode('multi')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors cursor-pointer ${
              composerMode === 'multi'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <ListPlus className="w-3 h-3" />
            <span>Çoklu</span>
          </button>
        </div>

        <div
          role="group"
          aria-label="Varsayılan hedef süresi"
          className="inline-flex items-center gap-1"
        >
          {DURATION_OPTIONS.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => setSelectedMinutes(mins)}
              className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded-lg transition-colors cursor-pointer ${
                selectedMinutes === mins
                  ? 'bg-rose-50 text-rose-700 font-semibold border border-rose-200'
                  : 'text-slate-500 hover:text-slate-800 border border-transparent'
              }`}
            >
              {mins}dk
            </button>
          ))}
        </div>
      </div>

      {/* Fluid Single or Multi Composer */}
      {composerMode === 'single' ? (
        <form onSubmit={handleSingleSubmit} className="flex gap-2 mb-2.5">
          <input
            ref={singleInputRef}
            type="text"
            value={singleInput}
            onChange={(e) => setSingleInput(e.target.value)}
            placeholder="Hedef yaz, Enter'la seri ekle..."
            className="flex-1 min-w-0 px-3 py-2 text-xs bg-white/85 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white transition-colors"
          />
          <button
            type="submit"
            disabled={!singleInput.trim()}
            aria-label="Hedef ekle"
            className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 disabled:opacity-40 transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ekle</span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleMultiSubmit} className="space-y-2 mb-2.5">
          <textarea
            rows={3}
            value={multiInput}
            onChange={(e) => setMultiInput(e.target.value)}
            placeholder={'Her satıra bir mikro-hedef yaz:\n15 dk paragraf çöz\n10 dk kimya notu oku\n5 dk su iç ve mola ver'}
            className="w-full px-3 py-2 text-xs bg-white/85 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white resize-none leading-relaxed"
          />
          <button
            type="submit"
            disabled={parsedMultiLines.length === 0}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
          >
            <ListPlus className="w-3.5 h-3.5" />
            <span>
              {parsedMultiLines.length > 0
                ? `${parsedMultiLines.length} Hedefi Birden Ekle`
                : 'Çoklu Hedef Ekle'}
            </span>
          </button>
        </form>
      )}

      {/* 1-Tap Preset Stackers */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 mb-3">
        {QUICK_GOAL_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => handleQuickPreset(preset.title, preset.minutes)}
            className="px-2.5 py-1 text-[11px] font-medium text-slate-600 bg-white/80 border border-slate-200/70 rounded-lg hover:bg-rose-50/80 hover:border-rose-200 hover:text-rose-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Subtle removal confirmation */}
      <AnimatePresence>
        {lastRemovedNotice && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="mb-3 px-3 py-2 rounded-xl bg-slate-100/90 border border-slate-200/80 text-xs text-slate-600 truncate"
          >
            {lastRemovedNotice}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Tabs + One-Click Remove Completed */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 pb-2 mb-2.5">
        <div className="flex items-center gap-4 text-xs font-medium">
          <button
            type="button"
            onClick={() => setListFilter('all')}
            className={`pb-1 border-b-2 transition-colors cursor-pointer ${
              listFilter === 'all'
                ? 'border-[#E30613] text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Tümü ({microGoals.length})
          </button>
          <button
            type="button"
            onClick={() => setListFilter('active')}
            className={`pb-1 border-b-2 transition-colors cursor-pointer ${
              listFilter === 'active'
                ? 'border-[#E30613] text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Aktif ({activeGoals.length})
          </button>
          <button
            type="button"
            onClick={() => setListFilter('completed')}
            className={`pb-1 border-b-2 transition-colors cursor-pointer ${
              listFilter === 'completed'
                ? 'border-[#E30613] text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Bitirildi ({completedGoals.length})
          </button>
        </div>

        {completedGoals.length > 0 && (
          <button
            type="button"
            onClick={handleClearCompleted}
            className="text-[11px] font-medium text-rose-600 hover:text-rose-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Bitirilenleri Kaldır
          </button>
        )}
      </div>

      {/* Animated Fluid Goal List */}
      {visibleGoals.length === 0 ? (
        <p className="text-xs text-slate-500 py-5 text-center border border-dashed border-slate-200 rounded-2xl">
          {listFilter === 'completed'
            ? 'Henüz bitirildi olarak işaretlenen hedef yok.'
            : 'Henüz mikro-hedef yok. Yukarıdan yazabilir veya hızlı adımlardan ekleyebilirsin.'}
        </p>
      ) : (
        <ul className="space-y-2 max-h-[360px] overflow-y-auto pr-0.5">
          <AnimatePresence initial={false} mode="popLayout">
            {visibleGoals.map((goal) => {
              const status = getGoalStatus(goal);
              const isFinished = status !== 'active';
              const isRunning = runningGoalId === goal.id;
              const totalSecs = goal.durationMinutes * 60;
              const secsLeft = remainingSecondsByGoal[goal.id] ?? totalSecs;
              const progressPct =
                totalSecs > 0
                  ? Math.min(100, Math.max(0, ((totalSecs - secsLeft) / totalSecs) * 100))
                  : 0;
              const mm = String(Math.floor(secsLeft / 60)).padStart(2, '0');
              const ss = String(secsLeft % 60).padStart(2, '0');

              return (
                <motion.li
                  key={goal.id}
                  layout
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 18, scale: 0.96, transition: { duration: 0.18 } }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className={`relative overflow-hidden rounded-2xl border p-3 transition-colors ${
                    isRunning
                      ? 'bg-rose-50/70 border-rose-200'
                      : !isFinished
                      ? 'bg-white/85 border-slate-200/75 hover:bg-white'
                      : 'bg-emerald-50/45 border-emerald-200/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleMicroGoal(goal.id)}
                      className="flex items-start gap-2.5 text-left flex-1 min-w-0 cursor-pointer group"
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          isFinished
                            ? 'bg-emerald-600 border-transparent text-white'
                            : 'border-slate-300 bg-white group-hover:border-rose-500'
                        }`}
                      >
                        {isFinished && <Check className="w-3 h-3" />}
                      </span>
                      <span className="min-w-0">
                        <span
                          className={`block text-xs leading-snug ${
                            isFinished
                              ? 'line-through text-slate-400'
                              : 'text-slate-800 font-medium'
                          }`}
                        >
                          {goal.title}
                        </span>
                        <span className="block text-[11px] text-slate-400 mt-0.5 font-mono tabular-nums">
                          {isRunning ? (
                            <span className="text-rose-600 font-semibold">
                              {mm}:{ss} {isTimerPaused ? '· Duraklatıldı' : '· Odaklanıyor'}
                            </span>
                          ) : !isFinished ? (
                            `${goal.durationMinutes} dk · ${goal.createdAt}`
                          ) : (
                            <span className="text-emerald-700 font-medium">
                              {goal.durationMinutes} dk · Bitirildi
                              {goal.endedAt ? ` · ${goal.endedAt}` : ''}
                            </span>
                          )}
                        </span>
                      </span>
                    </button>

                    {/* Fluid Per-Goal Action Controls */}
                    <div className="flex items-center gap-1 shrink-0">
                      {!isFinished ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleGoalTimer(goal)}
                            title={
                              isRunning && !isTimerPaused
                                ? 'Sayacı duraklat'
                                : 'Bu hedef için sayacı başlat'
                            }
                            aria-label={
                              isRunning && !isTimerPaused
                                ? 'Sayacı duraklat'
                                : 'Sayacı başlat'
                            }
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isRunning
                                ? 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                                : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'
                            }`}
                          >
                            {isRunning && !isTimerPaused ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleMarkCompleted(goal)}
                            title="Bitirildi olarak işaretle"
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50/80 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer"
                          >
                            <CheckCheck className="w-3 h-3" />
                            <span>Bitirildi</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveFromList(goal)}
                            title="Listeden kaldır"
                            aria-label="Hedefi listeden kaldır"
                            className="p-1.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onSetMicroGoalStatus(goal.id, 'active')}
                            title="Yeniden aktif et"
                            aria-label="Hedefi yeniden başlat"
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveFromList(goal)}
                            title="Listeden kaldır"
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                            <span>Listeden Kaldır</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Subtle progress bar when a goal timer is active or paused */}
                  {(isRunning || goal.id in remainingSecondsByGoal) && !isFinished && (
                    <div className="mt-2 h-1 w-full bg-rose-100/80 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#E30613] to-rose-400 transition-[width] duration-700 ease-out"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  )}
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
