import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, X } from 'lucide-react';

interface BreathingPacerProps {
  compact?: boolean;
  autoStart?: boolean;
  onClose?: () => void;
}

const INHALE_MS = 4000;
const HOLD_MS = 7000;
const EXHALE_MS = 8000;
const CYCLE_MS = INHALE_MS + HOLD_MS + EXHALE_MS; // 19,000ms total

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function BreathingPacer({
  compact = false,
  autoStart = false,
  onClose,
}: BreathingPacerProps) {
  const [running, setRunning] = useState(autoStart);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [cyclesCompleted, setCyclesCompleted] = useState(0);

  const lastTickRef = useRef<number | null>(null);
  const totalElapsedRef = useRef(0);

  useEffect(() => {
    if (!running) {
      lastTickRef.current = null;
      return;
    }

    let frameId = 0;
    const step = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;

      const prevCycleIndex = Math.floor(totalElapsedRef.current / CYCLE_MS);
      totalElapsedRef.current += delta;
      const nextCycleIndex = Math.floor(totalElapsedRef.current / CYCLE_MS);

      if (nextCycleIndex > prevCycleIndex) {
        setCyclesCompleted(nextCycleIndex);
      }
      setElapsedMs(totalElapsedRef.current % CYCLE_MS);
      frameId = window.requestAnimationFrame(step);
    };

    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
  }, [running]);

  const handleReset = () => {
    setRunning(false);
    lastTickRef.current = null;
    totalElapsedRef.current = 0;
    setElapsedMs(0);
    setCyclesCompleted(0);
  };

  let phaseTitle = 'Nefes Al';
  let phaseGuide = 'Burnundan sessizce ve derin nefes çek.';
  let secondsLeft = 4;
  let phaseProgress = 0;
  let orbScale = 0.78;

  if (elapsedMs < INHALE_MS) {
    phaseTitle = 'Nefes Al';
    phaseGuide = 'Burnundan sessizce ve yavaşça nefes çek.';
    phaseProgress = elapsedMs / INHALE_MS;
    secondsLeft = Math.max(1, Math.ceil((INHALE_MS - elapsedMs) / 1000));
    orbScale = 0.78 + 0.4 * easeInOutCubic(phaseProgress);
  } else if (elapsedMs < INHALE_MS + HOLD_MS) {
    const holdElapsed = elapsedMs - INHALE_MS;
    phaseTitle = 'Tut';
    phaseGuide = 'Omuzlarını gevşet, nefesi zorlamadan tut.';
    phaseProgress = holdElapsed / HOLD_MS;
    secondsLeft = Math.max(1, Math.ceil((HOLD_MS - holdElapsed) / 1000));
    orbScale = 1.18;
  } else {
    const exhaleElapsed = elapsedMs - INHALE_MS - HOLD_MS;
    phaseTitle = 'Yavaşça Ver';
    phaseGuide = 'Ağzından sakin bir üfleyişle tüm havayı bırak.';
    phaseProgress = exhaleElapsed / EXHALE_MS;
    secondsLeft = Math.max(1, Math.ceil((EXHALE_MS - exhaleElapsed) / 1000));
    orbScale = 1.18 - 0.4 * easeInOutCubic(phaseProgress);
  }

  // SVG Ring math
  const ringRadius = compact ? 34 : 84;
  const ringSize = compact ? 84 : 200;
  const ringStroke = compact ? 4 : 6;
  const circumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = circumference * (1 - phaseProgress);

  if (compact) {
    return (
      <div className="glass-strong rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 msg-enter">
        <div className="flex items-center gap-4">
          <div className="relative flex items-center justify-center shrink-0" style={{ width: ringSize, height: ringSize }}>
            <svg width={ringSize} height={ringSize} className="-rotate-90 absolute inset-0">
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={ringRadius}
                fill="none"
                stroke="#FFE4E6"
                strokeWidth={ringStroke}
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={ringRadius}
                fill="none"
                stroke="#E30613"
                strokeWidth={ringStroke}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
              />
            </svg>
            <div
              className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#E30613] to-rose-500 flex items-center justify-center text-white shadow-sm"
              style={{ transform: `scale(${orbScale.toFixed(3)})` }}
            >
              <span className="font-mono tabular-nums text-sm font-bold">
                {secondsLeft}
              </span>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-rose-600">
              4-7-8 Sakinleşme · {phaseTitle} · {cyclesCompleted} tur
            </div>
            <h3 className="text-sm font-bold text-slate-800 mt-0.5">
              {phaseGuide}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setRunning((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-tr from-[#E30613] to-rose-500 rounded-xl hover:opacity-95 transition-opacity cursor-pointer"
          >
            {running ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Duraklat</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Başlat</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Nefes sayacını sıfırla"
            className="p-2 text-slate-500 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                onClose();
              }}
              aria-label="Nefes egzersizini kapat"
              className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="py-6 flex flex-col items-center text-center">
      <div className="text-xs font-mono tabular-nums text-slate-500 mb-4">
        {cyclesCompleted} tur tamamlandı · 4 sn al · 7 sn tut · 8 sn ver
      </div>

      <div
        className="relative flex items-center justify-center mb-6"
        style={{ width: ringSize, height: ringSize }}
      >
        <svg width={ringSize} height={ringSize} className="-rotate-90 absolute inset-0">
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={ringRadius}
            fill="none"
            stroke="#FFE4E6"
            strokeWidth={ringStroke}
          />
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={ringRadius}
            fill="none"
            stroke="#E30613"
            strokeWidth={ringStroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>

        <div
          className="w-32 h-32 rounded-full bg-gradient-to-tr from-[#E30613] to-rose-400 flex flex-col items-center justify-center text-white shadow-lg shadow-rose-200/70"
          style={{ transform: `scale(${orbScale.toFixed(3)})` }}
        >
          <span className="text-3xl font-bold font-mono tabular-nums">
            {secondsLeft}
          </span>
          <span className="text-xs font-semibold mt-0.5">{phaseTitle}</span>
        </div>
      </div>

      <p className="text-sm text-slate-700 max-w-sm mb-6">{phaseGuide}</p>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setRunning((v) => !v)}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-tr from-[#E30613] to-rose-500 rounded-xl hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
        >
          {running ? (
            <>
              <Pause className="w-4 h-4" />
              <span>Duraklat</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              <span>Başlat</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Sıfırla</span>
        </button>
      </div>
    </div>
  );
}
