import { useState } from 'react';
import { Flame, Sparkles } from 'lucide-react';

export const OZBEN_MASCOT_SRC =
  '/assets/aistudio/Gemini_Generated_Image_2hdgo02hdgo02hdg_6cf5126c.jpeg';

export type MascotMood = 'happy' | 'thoughtful' | 'motivating';

interface OzbenMascotProps {
  variant?: 'avatar' | 'portrait';
  mood?: MascotMood;
  sizeClass?: string;
  className?: string;
  alt?: string;
  onClick?: () => void;
}

const MOOD_SURFACE_STYLES: Record<
  MascotMood,
  {
    frameClass: string;
    auraClass: string;
    animClass: string;
    imgFilter: string;
  }
> = {
  happy: {
    frameClass: 'bg-[#EFE8DF] border-amber-200/70',
    auraClass: 'from-amber-200/25 via-transparent to-rose-200/25',
    animClass: 'mascot-happy',
    imgFilter: 'brightness(1.02) saturate(1.05)',
  },
  thoughtful: {
    frameClass: 'bg-[#EDEAE6] border-indigo-200/70',
    auraClass: 'from-indigo-200/30 via-transparent to-slate-200/25',
    animClass: 'mascot-thoughtful',
    imgFilter: 'brightness(0.99) saturate(0.95)',
  },
  motivating: {
    frameClass: 'bg-[#F2E9E6] border-rose-200/80',
    auraClass: 'from-rose-300/30 via-transparent to-amber-200/30',
    animClass: 'mascot-motivating',
    imgFilter: 'brightness(1.03) contrast(1.03) saturate(1.1)',
  },
};

function ExpressionCue({ mood }: { mood: MascotMood }) {
  if (mood === 'happy') {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/90 border border-amber-200/80 shadow-xs flex items-center justify-center text-amber-500 mascot-cue-float"
      >
        <Sparkles className="w-3.5 h-3.5" />
      </span>
    );
  }

  if (mood === 'thoughtful') {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 right-1.5 px-1.5 py-1 rounded-full bg-white/90 border border-indigo-200/80 shadow-xs flex items-center gap-0.5 mascot-cue-float"
      >
        <span className="w-1 h-1 rounded-full bg-indigo-400" />
        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
        <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/90 border border-rose-200/80 shadow-xs flex items-center justify-center text-[#E30613] mascot-cue-float"
    >
      <Flame className="w-3.5 h-3.5" />
    </span>
  );
}

export function OzbenMascot({
  variant = 'avatar',
  mood = 'happy',
  sizeClass = 'w-10 h-10',
  className = '',
  alt = 'ÖZBEN maskotu',
  onClick,
}: OzbenMascotProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const style = MOOD_SURFACE_STYLES[mood];

  if (imgFailed) {
    return (
      <div
        aria-label={alt}
        className={`${sizeClass} rounded-2xl bg-gradient-to-br from-rose-500 to-[#E30613] flex items-center justify-center text-white text-sm font-bold shadow-sm shadow-rose-200 shrink-0 ${style.animClass} ${className}`}
      >
        Ö
      </div>
    );
  }

  const content = (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-tr transition-opacity duration-300 ${style.auraClass}`}
      />
      <img
        src={OZBEN_MASCOT_SRC}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        style={{ filter: style.imgFilter }}
        className={`relative transition-[filter] duration-300 ${style.animClass} ${
          variant === 'avatar'
            ? 'w-full h-full object-cover object-[48%_36%] scale-[1.34]'
            : 'w-full h-full object-cover object-[50%_50%] scale-[1.03]'
        }`}
      />
      {variant === 'portrait' && <ExpressionCue mood={mood} />}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`${alt} — ifadeyi değiştir`}
        className={`relative ${sizeClass} overflow-hidden border shadow-sm shrink-0 transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer ${style.frameClass} ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={`relative ${sizeClass} overflow-hidden border shadow-sm shrink-0 transition-colors duration-300 ${style.frameClass} ${className}`}
    >
      {content}
    </div>
  );
}
