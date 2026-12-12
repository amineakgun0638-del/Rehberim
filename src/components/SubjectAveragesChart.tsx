import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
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

function getBarGradientFill(score: number): string {
  if (score >= 85) return 'url(#mebBarStrong)';
  if (score >= 70) return 'url(#mebBarNavy)';
  if (score >= 55) return 'url(#mebBarAmber)';
  return 'url(#mebBarCrimson)';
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
    <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-[#3B0A14] text-white px-3.5 py-2.5 rounded-xl shadow-lg border border-rose-500/25 text-xs space-y-0.5">
      <div className="font-semibold text-white">{item.subject}</div>
      <div className="font-mono tabular-nums text-rose-100">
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
      className="glass-surface rounded-3xl overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-[#E30613] via-rose-500 to-slate-900"
      />

      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Derslere Göre Not Ortalaması
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
              {grades.length > 0
                ? `Genel Ort. ${overallAvg} · ${subjectData.length} ders · ${grades.length} sınav`
                : 'Henüz not eklenmedi'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3.5 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs bg-gradient-to-b from-emerald-400 to-emerald-700"
                aria-hidden="true"
              />
              <span>85+</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs bg-gradient-to-b from-slate-600 to-slate-900"
                aria-hidden="true"
              />
              <span>70–84</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs bg-gradient-to-b from-amber-400 to-amber-600"
                aria-hidden="true"
              />
              <span>55–69</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs bg-gradient-to-b from-rose-500 to-[#B8040F]"
                aria-hidden="true"
              />
              <span>&lt;55</span>
            </span>
          </div>
        </div>

        {subjectData.length === 0 ? (
          <div className="py-10 px-4 text-center border border-dashed border-slate-200 rounded-2xl bg-gradient-to-b from-rose-50/35 to-white/60">
            <p className="text-xs text-slate-500">
              Yukarıdaki alandan sınav notu eklediğinde ders bazlı ortalama grafiğin burada otomatik oluşur.
            </p>
          </div>
        ) : (
          <div className="w-full h-[244px] min-w-0 rounded-2xl bg-gradient-to-b from-rose-50/45 via-white/80 to-slate-50/70 border border-rose-100/80 px-2 pt-3 pb-1">
            <ResponsiveContainer width="100%" height={224} minWidth={0}>
              <BarChart
                data={subjectData}
                margin={{ top: 20, right: 16, left: -14, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="mebBarStrong" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="#047857" />
                  </linearGradient>
                  <linearGradient id="mebBarNavy" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#475569" />
                    <stop offset="100%" stopColor="#0F172A" />
                  </linearGradient>
                  <linearGradient id="mebBarAmber" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FBBF24" />
                    <stop offset="100%" stopColor="#D97706" />
                  </linearGradient>
                  <linearGradient id="mebBarCrimson" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FB7185" />
                    <stop offset="45%" stopColor="#E30613" />
                    <stop offset="100%" stopColor="#9F1239" />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(148, 163, 184, 0.24)"
                />
                <XAxis
                  dataKey="subject"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#1E293B', fontSize: 12, fontWeight: 600 }}
                  interval={0}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <ReferenceLine
                  y={overallAvg}
                  stroke="#E30613"
                  strokeOpacity={0.42}
                  strokeDasharray="4 4"
                />
                <Tooltip
                  content={<SubjectTooltip />}
                  cursor={{ fill: 'rgba(227, 6, 19, 0.05)', radius: 8 }}
                />
                <Bar
                  dataKey="average"
                  radius={[10, 10, 4, 4]}
                  maxBarSize={48}
                  isAnimationActive={false}
                >
                  {subjectData.map((entry) => (
                    <Cell key={entry.subject} fill={getBarGradientFill(entry.average)} />
                  ))}
                  <LabelList
                    dataKey="average"
                    position="top"
                    fill="#0F172A"
                    fontSize={11}
                    fontWeight={600}
                    offset={6}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}
