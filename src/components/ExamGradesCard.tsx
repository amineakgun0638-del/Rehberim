import { useMemo, useState } from 'react';
import { Award, Plus, Trash2, TrendingUp, X } from 'lucide-react';
import type { ExamGrade } from '../types';

interface ExamGradesCardProps {
  grades: ExamGrade[];
  onAddGrade: (subject: string, examName: string, score: number) => Promise<void>;
  onDeleteGrade: (gradeId: string) => Promise<void>;
  onDiscussGrade: (grade: ExamGrade) => void;
}

function getGradeFeedback(score: number): {
  text: string;
  toneClass: string;
  scoreClass: string;
} {
  if (score >= 85) {
    return {
      text: 'Bravo, harika bir sonuç!',
      toneClass: 'text-emerald-700',
      scoreClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    };
  }
  if (score >= 70) {
    return {
      text: 'Gayet iyi gidiyor, aynen devam.',
      toneClass: 'text-slate-600',
      scoreClass: 'text-slate-800 bg-slate-100 border-slate-200',
    };
  }
  if (score >= 55) {
    return {
      text: 'Biraz daha tekrarla daha iyisi gelir.',
      toneClass: 'text-amber-700',
      scoreClass: 'text-amber-800 bg-amber-50 border-amber-200',
    };
  }
  return {
    text: 'Bu derse biraz daha yüklenelim!',
    toneClass: 'text-rose-700',
    scoreClass: 'text-rose-700 bg-rose-50 border-rose-200',
  };
}

function buildOverallSummary(grades: ExamGrade[]): string {
  if (grades.length === 0) {
    return 'Notlarını eklediğinde durumunu birlikte değerlendirelim.';
  }
  const sorted = [...grades].sort((a, b) => b.score - a.score);
  const best = sorted[0];
  const lowest = sorted[sorted.length - 1];

  if (best.score >= 80 && lowest.score < 65) {
    return `Bravo, ${best.subject} (${best.score}) çok iyi! ${lowest.subject} (${lowest.score}) dersine biraz daha yüklenelim.`;
  }
  if (lowest.score >= 80) {
    return `Bravo! Tüm derslerin (${best.subject} ${best.score} dahil) çok sağlam gidiyor, tempoyu bozma.`;
  }
  if (best.score < 65) {
    return `Şu ara ${lowest.subject} (${lowest.score}) başta olmak üzere biraz daha yüklenmemiz gerekiyor, küçük hedeflerle toparlarız.`;
  }
  if (lowest.score < 65) {
    return `${lowest.subject} (${lowest.score}) biraz düşük kalmış, bu derse biraz daha yüklenelim; geri kalanı iyi gidiyor.`;
  }
  return `Genel gidişatın dengeli; ${best.subject} (${best.score}) öne çıkıyor, diğerlerini de ufak dokunuşlarla yukarı çekebiliriz.`;
}

export function ExamGradesCard({
  grades,
  onAddGrade,
  onDeleteGrade,
  onDiscussGrade,
}: ExamGradesCardProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [subject, setSubject] = useState('');
  const [examName, setExamName] = useState('2. Yazılı');
  const [scoreInput, setScoreInput] = useState('');
  const [recentReaction, setRecentReaction] = useState<string | null>(null);

  const average = useMemo(() => {
    if (grades.length === 0) return null;
    const sum = grades.reduce((acc, g) => acc + g.score, 0);
    return (sum / grades.length).toFixed(1);
  }, [grades]);

  const summaryMessage = useMemo(() => buildOverallSummary(grades), [grades]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(scoreInput);
    if (!subject.trim() || Number.isNaN(numeric) || numeric < 0 || numeric > 100) return;

    const cleanSubject = subject.trim();
    const cleanExam = examName.trim() || 'Yazılı';
    const clamped = Math.round(numeric);

    setSubject('');
    setScoreInput('');
    setIsAdding(false);

    if (clamped >= 85) {
      setRecentReaction(`Bravo! ${cleanSubject} dersinden ${clamped} almışsın, emeğine sağlık!`);
    } else if (clamped >= 70) {
      setRecentReaction(`${cleanSubject} (${clamped}) güzel bir not, biraz daha çalışmayla 85+ olur.`);
    } else {
      setRecentReaction(`${cleanSubject} (${clamped}) biraz düşük kalmış, bu derse daha çok yüklenelim!`);
    }

    await onAddGrade(cleanSubject, cleanExam, clamped);
  };

  return (
    <div className="glass-surface rounded-3xl p-5">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h2 className="text-base font-bold text-slate-800">Sınav Notlarım</h2>
          <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            {average !== null ? `Ortalama: ${average} / 100` : 'Henüz not girilmedi'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsAdding((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 bg-white/80 border border-slate-200/80 rounded-xl hover:text-slate-900 hover:bg-white transition-colors shrink-0 cursor-pointer"
        >
          {isAdding ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{isAdding ? 'Vazgeç' : 'Not Ekle'}</span>
        </button>
      </div>

      {/* App Smart Feedback Banner */}
      <div className="mb-3 px-3.5 py-2.5 rounded-2xl bg-white/80 border border-slate-200/75 text-xs text-slate-700 leading-relaxed flex items-start gap-2">
        {grades.some((g) => g.score >= 85) ? (
          <Award className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        ) : (
          <TrendingUp className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        )}
        <span>{recentReaction ?? summaryMessage}</span>
      </div>

      {isAdding && (
        <form
          onSubmit={handleSubmit}
          className="space-y-2 mb-3.5 p-3 rounded-2xl bg-white/85 border border-slate-200/75"
        >
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Ders adı (ör. Biyoloji)"
            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              placeholder="Sınav (ör. 2. Yazılı)"
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <input
              type="number"
              min={0}
              max={100}
              value={scoreInput}
              onChange={(e) => setScoreInput(e.target.value)}
              placeholder="Not (0-100)"
              className="w-24 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>
          <button
            type="submit"
            disabled={!subject.trim() || scoreInput === ''}
            className="w-full py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
          >
            Notu Kaydet
          </button>
        </form>
      )}

      {grades.length === 0 ? (
        <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-2xl">
          Not eklediğinde durumuna göre değerlendirme görebilirsin.
        </p>
      ) : (
        <ul className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
          {grades.map((grade) => {
            const feedback = getGradeFeedback(grade.score);
            return (
              <li
                key={grade.id}
                className="flex items-start justify-between gap-2.5 p-2.5 rounded-2xl bg-white/80 border border-slate-200/70 hover:bg-white transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onDiscussGrade(grade)}
                  title="Bu not hakkında ÖZBEN ile konuş"
                  className="flex items-start gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                >
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center text-sm font-bold font-mono tabular-nums shrink-0 ${feedback.scoreClass}`}
                  >
                    {grade.score}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-800 truncate">
                      {grade.subject}{' '}
                      <span className="font-normal text-slate-400">
                        · {grade.examName} · {grade.dateLabel}
                      </span>
                    </div>
                    <p className={`text-[11px] font-medium mt-0.5 ${feedback.toneClass}`}>
                      {feedback.text}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteGrade(grade.id)}
                  aria-label="Notu sil"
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
