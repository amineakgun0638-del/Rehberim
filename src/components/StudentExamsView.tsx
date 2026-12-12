import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ExamCountdownCard } from './ExamCountdownCard';
import { ExamGradesCard } from './ExamGradesCard';
import { SubjectAveragesChart } from './SubjectAveragesChart';
import type { ExamCategory, StudentPublicState } from '../types';

type ExamCategoryFilter = 'all' | ExamCategory;

const EXAM_FILTER_TABS: Array<{ key: ExamCategoryFilter; label: string }> = [
  { key: 'all', label: 'Tümü' },
  { key: 'YKS', label: 'YKS' },
  { key: 'LGS', label: 'LGS' },
  { key: 'Okul Sınavı', label: 'Yazılı' },
];

interface StudentExamsViewProps {
  studentState: StudentPublicState | null;
  onAddExam: (title: string, date: string, category: ExamCategory) => Promise<void>;
  onDeleteExam: (examId: string) => Promise<void>;
  onAddGrade: (subject: string, examName: string, score: number) => Promise<void>;
  onDeleteGrade: (gradeId: string) => Promise<void>;
  onAskOzbenInChat: (promptText: string) => void;
  onReturnToChat: () => void;
}

export function StudentExamsView({
  studentState,
  onAddExam,
  onDeleteExam,
  onAddGrade,
  onDeleteGrade,
  onAskOzbenInChat,
  onReturnToChat,
}: StudentExamsViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<ExamCategoryFilter>('all');

  if (!studentState) {
    return (
      <div className="max-w-[1120px] mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-[420px] glass-surface rounded-3xl animate-pulse" />
        <div className="h-[420px] glass-surface rounded-3xl animate-pulse" />
      </div>
    );
  }

  const allExams = studentState.upcomingExams ?? [];
  const filteredExams =
    selectedCategory === 'all'
      ? allExams
      : allExams.filter((ex) => ex.category === selectedCategory);

  const countByFilter = (key: ExamCategoryFilter) =>
    key === 'all'
      ? allExams.length
      : allExams.filter((ex) => ex.category === key).length;

  const activeFilterTab = EXAM_FILTER_TABS.find((t) => t.key === selectedCategory);

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Sınav Takibi ve Notlarım
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {studentState.name} · Herhangi bir notun veya sınavın üzerine tıklayarak ÖZBEN ile konuşabilirsin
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <ExamGradesCard
          grades={studentState.examGrades ?? []}
          onAddGrade={onAddGrade}
          onDeleteGrade={onDeleteGrade}
          onDiscussGrade={(grade) => {
            const promptText =
              grade.score >= 80
                ? `${grade.subject} ${grade.examName} notum ${grade.score} geldi!`
                : `${grade.subject} ${grade.examName} notum ${grade.score} geldi, bu derse nasıl daha çok yüklenelim?`;
            onAskOzbenInChat(promptText);
          }}
        />

        <div className="space-y-3">
          <div
            role="tablist"
            aria-label="Yaklaşan sınav kategorisi filtresi"
            className="grid grid-cols-4 gap-1 p-1 bg-white/75 border border-white/90 rounded-2xl shadow-xs"
          >
            {EXAM_FILTER_TABS.map((tab) => {
              const active = selectedCategory === tab.key;
              const count = countByFilter(tab.key);
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(tab.key)}
                  className={`py-2 px-2.5 text-xs font-medium rounded-xl transition-colors whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono tabular-nums text-[11px] ${
                      active ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <ExamCountdownCard
            exams={filteredExams}
            defaultCategory={selectedCategory === 'all' ? 'Okul Sınavı' : selectedCategory}
            activeFilterLabel={selectedCategory === 'all' ? undefined : activeFilterTab?.label}
            onResetFilter={() => setSelectedCategory('all')}
            onAddExam={onAddExam}
            onDeleteExam={onDeleteExam}
            onAskExamPlan={(examTitle, daysLeft) => {
              const promptText =
                daysLeft <= 0
                  ? `${examTitle} bugün, sınava girmeden önce biraz sakinleşmek istiyorum`
                  : `${examTitle} sınavına ${daysLeft} gün kaldı, kalan süreyi panik yapmadan çalışma aşamalarına bölebilir miyiz?`;
              onAskOzbenInChat(promptText);
            }}
          />
        </div>
      </div>

      <SubjectAveragesChart grades={studentState.examGrades ?? []} />
    </div>
  );
}
