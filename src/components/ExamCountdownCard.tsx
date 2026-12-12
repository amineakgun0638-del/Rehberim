import { useEffect, useState } from 'react';
import { CalendarDays, Plus, Trash2, X } from 'lucide-react';
import type { ExamCategory, UpcomingExam } from '../types';

interface ExamCountdownCardProps {
  exams: UpcomingExam[];
  defaultCategory?: ExamCategory;
  activeFilterLabel?: string;
  onResetFilter?: () => void;
  onAddExam: (title: string, date: string, category: ExamCategory) => Promise<void>;
  onDeleteExam: (examId: string) => Promise<void>;
  onAskExamPlan: (examTitle: string, daysLeft: number) => void;
}

const EXAM_CATEGORIES: ExamCategory[] = ['Okul Sınavı', 'YKS', 'LGS'];

function getDaysRemaining(dateIso: string): number {
  const today = new Date();
  const todayIso = today.toISOString().slice(0, 10);
  const start = new Date(`${todayIso}T00:00:00Z`).getTime();
  const target = new Date(`${dateIso}T00:00:00Z`).getTime();
  return Math.round((target - start) / (1000 * 60 * 60 * 24));
}

function getCalmPhaseHint(daysLeft: number): string {
  if (daysLeft < 0) return 'Tamamlandı';
  if (daysLeft === 0) return 'Bugün · Sakin ol, elinden geleni yap';
  if (daysLeft <= 3) return 'Son tekrar ve dinlenme';
  if (daysLeft <= 10) return 'Soru pratiği aşaması';
  return 'Temel konu oturtma aşaması';
}

export function ExamCountdownCard({
  exams,
  defaultCategory = 'Okul Sınavı',
  activeFilterLabel,
  onResetFilter,
  onAddExam,
  onDeleteExam,
  onAskExamPlan,
}: ExamCountdownCardProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 10);
    return d.toISOString().slice(0, 10);
  });
  const [category, setCategory] = useState<ExamCategory>(defaultCategory);

  useEffect(() => {
    setCategory(defaultCategory);
  }, [defaultCategory]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    const examTitle = title.trim();
    setTitle('');
    setIsAdding(false);
    await onAddExam(examTitle, date, category);
  };

  return (
    <div className="glass-surface rounded-3xl p-5">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h2 className="text-base font-bold text-slate-800">Sınav Takibi</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Sakin geri sayım · Aşamalı planlama
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsAdding((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 bg-white/80 border border-slate-200/80 rounded-xl hover:text-slate-900 hover:bg-white transition-colors shrink-0 cursor-pointer"
        >
          {isAdding ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{isAdding ? 'Vazgeç' : 'Sınav Ekle'}</span>
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit} className="space-y-2 mb-3.5 p-3 rounded-2xl bg-white/80 border border-slate-200/70">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Örn: Kimya 2. Yazılı"
            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
          <div className="flex gap-2">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-mono tabular-nums"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExamCategory)}
              aria-label="Sınav türü"
              className="px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 cursor-pointer"
            >
              {EXAM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={!title.trim() || !date}
            className="w-full py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
          >
            Takibe Al
          </button>
        </form>
      )}

      {exams.length === 0 ? (
        <div className="py-5 px-4 text-center border border-dashed border-slate-200 rounded-2xl space-y-2">
          <p className="text-xs text-slate-500">
            {activeFilterLabel
              ? `${activeFilterLabel} kategorisinde yaklaşan sınav bulunmuyor.`
              : 'Kayıtlı sınav yok. Sınava kaç gün kaldığını buradan takip edebilirsin.'}
          </p>
          {activeFilterLabel && onResetFilter && (
            <button
              type="button"
              onClick={onResetFilter}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
            >
              Tüm sınavları göster
            </button>
          )}
        </div>
      ) : (
        <ul className="space-y-2">
          {exams.map((exam) => {
            const daysLeft = getDaysRemaining(exam.date);
            const daysLabel =
              daysLeft === 0
                ? 'Bugün'
                : daysLeft > 0
                ? `${daysLeft} gün`
                : 'Geçti';

            return (
              <li
                key={exam.id}
                className="flex items-start justify-between gap-2.5 p-3 rounded-2xl bg-white/75 border border-slate-200/70"
              >
                <button
                  type="button"
                  onClick={() => onAskExamPlan(exam.title, daysLeft)}
                  className="flex items-start gap-2.5 text-left flex-1 min-w-0 cursor-pointer group"
                >
                  <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-800 flex flex-col items-center justify-center shrink-0 group-hover:bg-rose-50 group-hover:text-rose-700 transition-colors">
                    <CalendarDays className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xs font-semibold text-slate-800 truncate">
                        {exam.title}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums font-semibold text-rose-600 shrink-0">
                        · {daysLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {exam.category} · {getCalmPhaseHint(daysLeft)}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteExam(exam.id)}
                  aria-label="Sınavı kaldır"
                  className="p-1 text-slate-300 hover:text-slate-600 shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
