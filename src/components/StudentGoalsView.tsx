import { useState } from 'react';
import { ArrowRight, Clock, Sparkles } from 'lucide-react';
import { MicroGoalsPanel } from './MicroGoalsPanel';
import type { MicroGoalStatus, StudentPublicState } from '../types';

interface StudentGoalsViewProps {
  studentState: StudentPublicState | null;
  onAddMicroGoal: (title: string, durationMinutes: number) => Promise<void>;
  onAddMicroGoalsBatch: (
    items: Array<{ title: string; durationMinutes: number }>
  ) => Promise<void>;
  onToggleMicroGoal: (goalId: string) => Promise<void>;
  onSetMicroGoalStatus: (goalId: string, status: MicroGoalStatus) => Promise<void>;
  onClearFinishedMicroGoals: () => Promise<void>;
  onDeleteMicroGoal: (goalId: string) => Promise<void>;
  onOpenFocusTimer: () => void;
  onReturnToChat: () => void;
}

export function StudentGoalsView({
  studentState,
  onAddMicroGoal,
  onAddMicroGoalsBatch,
  onToggleMicroGoal,
  onSetMicroGoalStatus,
  onClearFinishedMicroGoals,
  onDeleteMicroGoal,
  onOpenFocusTimer,
  onReturnToChat,
}: StudentGoalsViewProps) {
  const [deskImgFailed, setDeskImgFailed] = useState(false);

  if (!studentState) {
    return (
      <div className="max-w-[1060px] mx-auto px-6 py-8">
        <div className="h-[460px] glass-surface rounded-3xl animate-pulse" />
      </div>
    );
  }

  const activeCount = studentState.microGoals.filter(
    (g) => (g.status ?? (g.completed ? 'completed' : 'active')) === 'active'
  ).length;
  const completedCount = studentState.microGoals.filter(
    (g) => (g.status ?? (g.completed ? 'completed' : 'active')) !== 'active'
  ).length;

  return (
    <div className="max-w-[1060px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Mikro-Hedefler
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {studentState.name} · {activeCount} aktif adım · {completedCount} bitirildi
          </p>
        </div>
        <button
          type="button"
          onClick={onReturnToChat}
          className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span>Sohbete Dön</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        <MicroGoalsPanel
          microGoals={studentState.microGoals}
          onAddMicroGoal={onAddMicroGoal}
          onAddMicroGoalsBatch={onAddMicroGoalsBatch}
          onToggleMicroGoal={onToggleMicroGoal}
          onSetMicroGoalStatus={onSetMicroGoalStatus}
          onClearFinishedMicroGoals={onClearFinishedMicroGoals}
          onDeleteMicroGoal={onDeleteMicroGoal}
        />

        <aside className="space-y-4">
          <div className="relative overflow-hidden rounded-3xl border border-white/90 shadow-sm bg-slate-800 aspect-[16/9]">
            {!deskImgFailed ? (
              <img
                src="/src/assets/images/calm_study_desk_1795861742719.jpg"
                alt="Güneş ışığı alan sakin bir çalışma masası"
                referrerPolicy="no-referrer"
                onError={() => setDeskImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-black" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent flex flex-col justify-end p-5">
              <p className="text-sm font-semibold text-white">
                5 Dakika Kuralı
              </p>
              <p className="text-xs text-slate-200 mt-1">
                Koca listeler yerine tek bir 5–15 dakikalık adım seç. Başlamak işin yarısıdır.
              </p>
            </div>
          </div>

          <div className="glass-surface rounded-3xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <Sparkles className="w-4 h-4 text-rose-600" />
              <span>Odak Desteği</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Her hedefin yanındaki başlat simgesiyle sayacı doğrudan açabilir veya tam ekran nefes ve mola alanına geçebilirsin.
            </p>
            <button
              type="button"
              onClick={onOpenFocusTimer}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-white/85 border border-slate-200/80 rounded-xl hover:bg-rose-50/70 hover:border-rose-200 hover:text-rose-700 transition-colors cursor-pointer"
            >
              <Clock className="w-4 h-4 text-rose-600" />
              <span>Nefes & Odak Alanını Aç</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
