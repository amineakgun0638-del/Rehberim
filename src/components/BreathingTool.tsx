import { useEffect, useState } from 'react';
import { Footprints, Pause, Play, Plus, RotateCcw, Trash2, Wind } from 'lucide-react';
import { BreathingPacer } from './BreathingPacer';

interface BreathingToolProps {
  initialMode?: 'breathing' | 'walk' | 'brain_dump';
  onAddMicroGoal: (title: string, durationMinutes: number) => Promise<void>;
  onReturnToChat: () => void;
}

export function BreathingTool({
  initialMode = 'breathing',
  onAddMicroGoal,
  onReturnToChat,
}: BreathingToolProps) {
  const [activeTool, setActiveTool] = useState<'breathing' | 'walk'>(
    initialMode === 'walk' ? 'walk' : 'breathing'
  );

  // 10-Minute Screen-Free Walk State
  const [isWalkRunning, setIsWalkRunning] = useState(false);
  const [walkSecondsLeft, setWalkSecondsLeft] = useState(10 * 60);

  // Brain Dump Scratchpad State
  const [dumpInput, setDumpInput] = useState('');
  const [dumpItems, setDumpItems] = useState<string[]>([
    'Matematik denemesindeki yanlışlar kafamda dönüp duruyor',
    'Yarınki edebiyat ödevini henüz açmadım',
  ]);
  const [sentItemIdx, setSentItemIdx] = useState<number | null>(null);

  useEffect(() => {
    if (initialMode === 'walk') {
      setActiveTool('walk');
    } else if (initialMode === 'breathing') {
      setActiveTool('breathing');
    }
  }, [initialMode]);

  useEffect(() => {
    if (!isWalkRunning) return;
    const timer = window.setInterval(() => {
      setWalkSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsWalkRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isWalkRunning]);

  const resetWalk = () => {
    setIsWalkRunning(false);
    setWalkSecondsLeft(10 * 60);
  };

  const addDumpItem = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = dumpInput.trim();
    if (!cleaned) return;
    setDumpItems((prev) => [cleaned, ...prev]);
    setDumpInput('');
  };

  const promoteToMicroGoal = async (text: string, idx: number) => {
    const shortTitle = text.length > 48 ? `${text.slice(0, 45)}... (10 dk)` : `${text} (10 dk)`;
    await onAddMicroGoal(shortTitle, 10);
    setSentItemIdx(idx);
    window.setTimeout(() => setSentItemIdx(null), 2000);
  };

  const walkMins = String(Math.floor(walkSecondsLeft / 60)).padStart(2, '0');
  const walkSecs = String(walkSecondsLeft % 60).padStart(2, '0');

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 text-balance">
            Nefes & Odak Köşesi
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-xl">
            Kafan dolduğunda büyük planlar yapmak zorunda değilsin. Önce bedeni sakinleştirip tek bir küçük adımı seçmek yeter.
          </p>
        </div>

        <button
          type="button"
          onClick={onReturnToChat}
          className="px-4 py-2 text-sm font-medium text-[#b8040f] bg-red-50 border border-red-200 rounded-xl hover:bg-red-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Sohbete Geri Dön
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-6 items-start">
        {/* Left Zone: Interactive Breathing / Walk Pacer */}
        <div className="glass-surface rounded-3xl p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTool('breathing')}
                className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTool === 'breathing'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Wind className="w-3.5 h-3.5" />
                <span>4-7-8 Nefes</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTool('walk')}
                className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTool === 'walk'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Footprints className="w-3.5 h-3.5" />
                <span>10 Dk Ekransız Mola</span>
              </button>
            </div>

            <span className="text-xs text-slate-500">
              {activeTool === 'breathing' ? 'Sakinleşme ritmi' : 'Ekranı bırak, odayı turla'}
            </span>
          </div>

          {activeTool === 'breathing' ? (
            <BreathingPacer autoStart={false} />
          ) : (
            <div className="py-10 flex flex-col items-center text-center">
              <div className="w-48 h-48 rounded-full border border-slate-200 bg-slate-50 flex flex-col items-center justify-center mb-8">
                <span className="text-4xl font-bold font-mono tabular-nums text-slate-900">
                  {walkMins}:{walkSecs}
                </span>
                <span className="text-xs text-slate-500 mt-2">Ekransız Mola Süresi</span>
              </div>

              <p className="text-sm text-slate-700 max-w-sm mb-6">
                Telefonu masada bırak, bir bardak su iç ve mümkünse pencereden uzağa bakarak 10 dakika yürü.
              </p>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsWalkRunning((v) => !v)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-gradient-to-tr from-[#E30613] to-rose-500 rounded-xl hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isWalkRunning ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>Duraklat</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>Molayı Başlat</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={resetWalk}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>10:00 Sıfırla</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Zone: Brain Dump Scratchpad */}
        <div className="glass-surface rounded-3xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Kafa Boşaltma Defteri
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Aklını kurcalayan ne varsa buraya dök; sonra sadece bir tanesini küçük hedefe çevir.
              </p>
            </div>
            {dumpItems.length > 0 && (
              <button
                type="button"
                onClick={() => setDumpItems([])}
                className="text-xs text-slate-500 hover:text-slate-900 underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Hepsini Temizle
              </button>
            )}
          </div>

          <form onSubmit={addDumpItem} className="flex gap-2 mb-5">
            <input
              type="text"
              value={dumpInput}
              onChange={(e) => setDumpInput(e.target.value)}
              placeholder="Şu an aklında ne dönüyor?"
              className="flex-1 min-w-0 px-3 py-2 text-sm bg-white/80 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Bırak</span>
            </button>
          </form>

          {dumpItems.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-2xl">
              Defter şu an tertemiz. Kafanda yer kaplayan bir şey olduğunda buraya yazabilirsin.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {dumpItems.map((item, idx) => (
                <li key={`${item}-${idx}`} className="py-3 flex items-start justify-between gap-3">
                  <span className="text-sm text-slate-700 leading-relaxed">{item}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => promoteToMicroGoal(item, idx)}
                      className="text-xs font-medium text-[#E30613] hover:text-[#b8040f] whitespace-nowrap cursor-pointer"
                    >
                      {sentItemIdx === idx ? 'Eklendi' : 'Hedefe Çevir'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDumpItems((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Notu sil"
                      className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
