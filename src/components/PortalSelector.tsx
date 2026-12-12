import { ArrowRight, BarChart3, ShieldCheck } from 'lucide-react';
import { OzbenMascot } from './OzbenMascot';

interface PortalSelectorProps {
  onEnterStudent: () => void;
  onEnterTeacher: () => void;
}

export function PortalSelector({
  onEnterStudent,
  onEnterTeacher,
}: PortalSelectorProps) {
  return (
    <div className="min-h-screen flex flex-col justify-between px-4 sm:px-6 py-8">
      <header className="max-w-[1040px] w-full mx-auto flex items-center justify-between">
        <div className="font-display text-lg font-bold tracking-tight text-slate-900">
          MEB Rehberim · ÖZBEN
        </div>
        <span className="text-xs text-slate-500">
          T.C. Millî Eğitim Bakanlığı PDR Ekosistemi
        </span>
      </header>

      <main className="max-w-[1040px] w-full mx-auto my-auto py-10">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_180px] gap-6 items-center mb-9">
          <div className="max-w-2xl">
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight text-balance">
              Devam etmek için arayüz seçin
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
              Öğrenci destek alanı ile PDR öğretmen takip paneli gizlilik ve güvenlik ilkeleri gereği birbirinden tamamen ayrı çalışır.
            </p>
          </div>

          <div className="hidden md:flex justify-end">
            <OzbenMascot
              variant="portrait"
              sizeClass="w-44 h-44"
              className="rounded-3xl shadow-md shadow-rose-100/70"
              alt="MEB Rehberim ÖZBEN maskotu"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Student Portal Card */}
          <div className="glass-surface rounded-3xl p-7 flex flex-col justify-between">
            <div>
              <OzbenMascot
                variant="avatar"
                sizeClass="w-14 h-14"
                className="rounded-2xl mb-5 shadow-sm shadow-rose-100"
                alt="ÖZBEN öğrenci alanı maskotu"
              />

              <div className="text-xs font-semibold text-rose-600 mb-1">
                Öğrenci Arayüzü · /ogrenci
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                ÖZBEN Öğrenci Alanı
              </h2>
              <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
                Yargı ve puanlama olmadan günlük sohbet, 4-7-8 nefes egzersizi, 15 dakikalık mikro odak sayacı ve küçük hedeflerle güvenli destek alanı.
              </p>

              <ul className="mt-5 space-y-2 text-xs text-slate-600">
                <li>· Risk puanı veya klinik etiket gösterilmez</li>
                <li>· Sınav kaygısı ve tükenmişlikte mikro-hedef desteği</li>
                <li>· Kaydedilmeyen özel zihin boşaltma alanı</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={onEnterStudent}
              className="mt-7 w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-tr from-[#E30613] to-rose-500 rounded-2xl hover:opacity-95 transition-opacity shadow-sm shadow-rose-200 cursor-pointer"
            >
              <span>Öğrenci Alanına Gir</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Teacher PDR Portal Card */}
          <div className="glass-surface rounded-3xl p-7 flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-sm mb-5">
                <BarChart3 className="w-6 h-6" />
              </div>

              <div className="text-xs font-semibold text-slate-600 mb-1">
                Öğretmen Arayüzü · /pdr
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                PDR Rehberlik Paneli
              </h2>
              <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
                Normal dönem (4 gün) ve sınav haftası (7 gün) hareketli ortalama penceresiyle proaktif stres izleme, erken uyarı listesi ve görüşme planlama paneli.
              </p>

              <ul className="mt-5 space-y-2 text-xs text-slate-600">
                <li>· Anlık sınav dalgalanmalarını filtreleyen hareketli ortalama</li>
                <li>· KVKK korumalı anonim erken uyarı takibi</li>
                <li>· Bireysel görüşme daveti ve CSV raporlama</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={onEnterTeacher}
              className="mt-7 w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-slate-900 rounded-2xl hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <span>PDR Paneline Gir</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>

      <footer className="max-w-[1040px] w-full mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 pt-4 border-t border-slate-200/70">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Öğrenci sohbet metinleri öğretmen panelinde görüntülenmez.</span>
        </span>
        <span>Doğrudan erişim: /ogrenci ve /pdr</span>
      </footer>
    </div>
  );
}
