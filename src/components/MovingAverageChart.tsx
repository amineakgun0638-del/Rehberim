import { useState } from 'react';
import type { DailyStressPoint } from '../types';

interface MovingAverageChartProps {
  title: string;
  subtitle: string;
  data: DailyStressPoint[];
  observationWindow: 4 | 7;
  threshold: number;
}

export function MovingAverageChart({
  title,
  subtitle,
  data,
  observationWindow,
  threshold,
}: MovingAverageChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [showEma, setShowEma] = useState(false);

  if (data.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
        Grafik verisi henüz oluşmadı.
      </div>
    );
  }

  const width = 720;
  const height = 270;
  const padLeft = 40;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 34;

  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const minY = 1;
  const maxY = 10;

  const xFor = (i: number) =>
    data.length === 1 ? padLeft + innerW / 2 : padLeft + (i / (data.length - 1)) * innerW;

  const yFor = (val: number) =>
    padTop + ((maxY - Math.min(maxY, Math.max(minY, val))) / (maxY - minY)) * innerH;

  const getMovingValue = (d: DailyStressPoint) =>
    observationWindow === 4 ? d.sma4 : d.sma7;

  const buildPath = (getter: (d: DailyStressPoint) => number) =>
    data
      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(getter(d)).toFixed(1)}`)
      .join(' ');

  const rawPath = buildPath((d) => d.rawStress);
  const maPath = buildPath(getMovingValue);
  const emaPath = buildPath((d) => d.ema);

  const maAreaPath = `${maPath} L ${xFor(data.length - 1).toFixed(1)} ${(
    padTop + innerH
  ).toFixed(1)} L ${xFor(0).toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;

  const thresholdY = yFor(threshold);
  const activeIdx = hoveredIdx !== null ? hoveredIdx : data.length - 1;
  const activePoint = data[activeIdx];
  const activeMaValue = getMovingValue(activePoint);
  const yTicks = [2, 4, 6, 8, 10];

  return (
    <div className="glass-surface rounded-3xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-slate-400 inline-block" />
            <span>Anlık Stres Skoru</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
            <span className="w-3 h-0.5 bg-[#E30613] inline-block" />
            <span>Hareketli Ort. ({observationWindow} Gün)</span>
          </span>
          <button
            type="button"
            onClick={() => setShowEma((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showEma
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="w-3 h-0.5 bg-amber-600 inline-block" />
            <span>Üssel Ort. (EMA)</span>
          </button>
        </div>
      </div>

      {/* Live readout strip */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pb-4 mb-3 border-b border-slate-100 text-xs text-slate-600">
        <span className="font-medium text-slate-900">{activePoint.label}</span>
        <span>
          Anlık Skor:{' '}
          <strong className="font-mono tabular-nums text-slate-900">
            {activePoint.rawStress.toFixed(1)}
          </strong>
        </span>
        <span>
          SMA-{observationWindow}:{' '}
          <strong className="font-mono tabular-nums text-[#E30613]">
            {activeMaValue.toFixed(2)}
          </strong>
        </span>
        {showEma && (
          <span>
            EMA:{' '}
            <strong className="font-mono tabular-nums text-amber-800">
              {activePoint.ema.toFixed(2)}
            </strong>
          </span>
        )}
        <span className="text-slate-500">
          Erken Uyarı Eşiği:{' '}
          <span className="font-mono tabular-nums">{threshold.toFixed(1)}</span>
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[540px] select-none"
          role="img"
          aria-label="14 günlük anlık stres ve hareketli ortalama grafiği"
        >
          <defs>
            <linearGradient id="mebMaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E30613" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#E30613" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {yTicks.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[11px] font-mono tabular-nums"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          <line
            x1={padLeft}
            y1={thresholdY}
            x2={width - padRight}
            y2={thresholdY}
            stroke="#991B1B"
            strokeWidth="1.25"
            strokeDasharray="5 4"
          />
          <text
            x={width - padRight}
            y={thresholdY - 6}
            textAnchor="end"
            className="fill-[#991B1B] text-[10px] font-medium"
          >
            Kronik Risk Eşiği ({threshold.toFixed(1)})
          </text>

          <path d={maAreaPath} fill="url(#mebMaFill)" />

          <path
            d={rawPath}
            fill="none"
            stroke="#94A3B8"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {showEma && (
            <path
              d={emaPath}
              fill="none"
              stroke="#D97706"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          <path
            d={maPath}
            fill="none"
            stroke="#E30613"
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {data.map((d, i) => {
            const x = xFor(i);
            const yMa = yFor(getMovingValue(d));
            const yRaw = yFor(d.rawStress);
            const isSelected = activeIdx === i;
            const showLabel = i === 0 || i === data.length - 1 || i % 3 === 0;

            return (
              <g key={d.date}>
                {isSelected && (
                  <line
                    x1={x}
                    y1={padTop}
                    x2={x}
                    y2={padTop + innerH}
                    stroke="#CBD5E1"
                    strokeWidth="1"
                  />
                )}
                <circle
                  cx={x}
                  cy={yRaw}
                  r={isSelected ? 3.5 : 2.5}
                  className="fill-slate-400"
                />
                <circle
                  cx={x}
                  cy={yMa}
                  r={isSelected ? 5 : 3.5}
                  className="fill-[#E30613] stroke-white"
                  strokeWidth="1.5"
                />
                {showLabel && (
                  <text
                    x={x}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-slate-500 text-[11px]"
                  >
                    {d.label}
                  </text>
                )}
                <rect
                  x={x - innerW / (data.length * 2)}
                  y={padTop}
                  width={innerW / data.length}
                  height={innerH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
