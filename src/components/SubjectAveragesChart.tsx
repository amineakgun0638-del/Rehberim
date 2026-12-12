import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ExamGrade } from '../types';

interface SubjectAveragesChartProps {
  grades: ExamGrade[];
}

interface SubjectSummaryDatum {
  subject: string;
  average: number;
  count: number;
}

function getBarColor(score: number): string {
  if (score >= 85) return '#059669';
  if (score >= 70) return '#334155';
  if (score >= 55) return '#D97706';
  return '#E30613';
}

function getPerformanceLabel(score: number): string {
  if (score >= 85) return 'Çok iyi';
  if (score >= 70) return 'İyi düzey';
  if (score >= 55) return 'Tekrarla yükselir';
  return 'Daha çok yüklenelim';
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: SubjectSummaryDatum }>;
}

function SubjectTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-slate-900/95 text-white px-3 py-2 rounded-xl shadow-md text-xs space-y-0.5">
      <div className="font-semibold text-white">{item.subject}</div>
      <div className="font-mono tabular-nums text-slate-200">
        Ortalama: <span className="font-bold text-white">{item.average}</span> / 100
      </div>
      <div className="text-[11px] text-slate-300">
        {item.count} sınav · {getPerformanceLabel(item.average)}
      </div>
    </div>
  );
}

export function SubjectAveragesChart({ grades }: SubjectAveragesChartProps) {
  const { subjectData, overallAvg } = useMemo(() => {
    if (grades.length === 0) {
      return { subjectData: [] as SubjectSummaryDatum[], overallAvg: 0 };
    }

    const grouped = new Map<
      string,
      { label: string; total: number; count: number }
    >();

    for (const grade of grades) {
      const cleanLabel = grade.subject.trim();
      const key = cleanLabel.toLocaleLowerCase('tr-TR');
      const existing = grouped.get(key);
      if (existing) {
        existing.total += grade.score;
        existing.count += 1;
      } else {
        grouped.set(key, {
          label: cleanLabel,
          total: grade.score,
          count: 1,
        });
      }
    }

    const data: SubjectSummaryDatum[] = Array.from(grouped.values())
      .map((entry) => ({
        subject: entry.label,
        average: Number((entry.total / entry.count).toFixed(1)),
        count: entry.count,
      }))
      .sort((a, b) => b.average - a.average);

    const totalScore = grades.reduce((acc, g) => acc + g.score, 0);
    return {
      subjectData: data,
      overallAvg: Number((totalScore / grades.length).toFixed(1)),
    };
  }, [grades]);

  return (
    <section
      aria-label="Derslere göre not ortalaması grafiği"
      className="glass-surface rounded-3xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-800">
            Derslere Göre Not Ortalaması
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            {grades.length > 0
              ? `Genel Ort. ${overallAvg} · ${subjectData.length} ders · ${grades.length} sınav`
              : 'Henüz not eklenmedi'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#059669]" aria-hidden="true" />
            <span>85+</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#334155]" aria-hidden="true" />
            <span>70–84</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]" aria-hidden="true" />
            <span>55–69</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#E30613]" aria-hidden="true" />
            <span>&lt;55</span>
          </span>
        </div>
      </div>

      {subjectData.length === 0 ? (
        <div className="py-10 px-4 text-center border border-dashed border-slate-200 rounded-2xl">
          <p className="text-xs text-slate-500">
            Yukarıdaki alandan sınav notu eklediğinde ders bazlı ortalama grafiğin burada otomatik oluşur.
          </p>
        </div>
      ) : (
        <div className="w-full h-[220px] min-w-0">
          <ResponsiveContainer width="100%" height={220} minWidth={0}>
            <BarChart
              data={subjectData}
              margin={{ top: 10, right: 12, left: -16, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(148, 163, 184, 0.22)"
              />
              <XAxis
                dataKey="subject"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#475569', fontSize: 12, fontWeight: 500 }}
                interval={0}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#94A3B8', fontSize: 11 }}
              />
              <ReferenceLine
                y={overallAvg}
                stroke="#94A3B8"
                strokeDasharray="4 4"
              />
              <Tooltip
                content={<SubjectTooltip />}
                cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
              />
              <Bar
                dataKey="average"
                radius={[8, 8, 4, 4]}
                maxBarSize={46}
                isAnimationActive={false}
              >
                {subjectData.map((entry) => (
                  <Cell key={entry.subject} fill={getBarColor(entry.average)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
