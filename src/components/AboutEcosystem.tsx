import { OzbenMascot } from './OzbenMascot';

interface AboutEcosystemProps {
  onNavigateStudent: () => void;
  onNavigateTeacher: () => void;
}

const PRINCIPLES = [
  {
    index: '01.',
    title: 'Gündelik ve Doğal Sohbet Akışı',
    body: 'Kalıp empati cümleleri veya yapay bot dili yerine sıcak bir abi/abla tonuyla konuşur; öğrenci kendini sorguda değil güvenli bir sohbette hisseder.',
  },
  {
    index: '02.',
    title: 'Mikro-Hedefler ve 5 Dakika Kuralı',
    body: 'YKS veya okul sınavı stresi büyüdüğünde devasa çalışma programları önermek yerine, hemen uygulanabilecek 5–15 dakikalık tek bir küçük adım belirler.',
  },
  {
    index: '03.',
    title: 'Ruh Hali ve Sakinleşme Desteği',
    body: 'Yorgun, kaygılı veya dalgın günleri yargılamadan kabul eder; gerektiğinde 4-7-8 nefes egzersizi, 10 dakikalık ekransız yürüyüş veya kafa boşaltma desteği sunar.',
  },
  {
    index: '04.',
    title: 'Süreç Odaklı Takdir',
    body: 'Yalnızca deneme netlerini veya sınav sonuçlarını değil; zor günlerde bile masaya oturma çabasını ve sürdürülen emeği görünür kılar.',
  },
];

export function AboutEcosystem({
  onNavigateStudent,
  onNavigateTeacher,
}: AboutEcosystemProps) {
  return (
    <div className="max-w-[1080px] mx-auto px-6 py-10 space-y-10">
      <div className="border-b border-slate-200 pb-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 text-balance max-w-2xl">
            Öğrenci için yargısız bir eşlikçi, PDR servisi için erken uyarı pusulası.
          </h1>
          <p className="text-base text-slate-600 mt-3 max-w-2xl leading-relaxed">
            ÖZBEN, MEB liselerindeki öğrencilerin günlük sınav kaygısı ve tükenmişlikle baş etmesine destek olmak için iki ayrı arayüzü tek ekosistemde buluşturur.
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-6">
            <button
              type="button"
              onClick={onNavigateStudent}
              className="px-4 py-2 text-sm font-medium text-white bg-[#E30613] rounded-lg hover:bg-[#b8040f] transition-colors cursor-pointer"
            >
              Öğrenci Alanına Geç
            </button>
            <button
              type="button"
              onClick={onNavigateTeacher}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              PDR Panelini İncele
            </button>
          </div>
        </div>

        <OzbenMascot
          variant="portrait"
          mood="motivating"
          sizeClass="w-40 h-40"
          className="rounded-3xl shadow-md shadow-rose-100/60"
          alt="ÖZBEN rehberlik maskotu"
        />
      </div>

      {/* Dual Interface Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-surface rounded-3xl p-6">
          <h2 className="text-lg font-semibold text-slate-900">
            Öğrenci Arayüzü · Sıfır Puan, Sıfır Yargı
          </h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Öğrenci tarafında hiçbir risk skoru, stres yüzdesi veya klinik etiket gösterilmez. Sohbet akışı tamamen doğal, kısa (2–3 cümle) ve pratik bir destek sunar.
          </p>
        </div>

        <div className="glass-surface rounded-3xl p-6">
          <h2 className="text-lg font-semibold text-slate-900">
            PDR Öğretmen Paneli · Hareketli Ortalama Takibi
          </h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Tek bir kötü deneme sınavının oluşturduğu anlık dalgalanmalar yerine normal dönemde 4 günlük (SMA-4), sınav haftasında 7 günlük (SMA-7) hareketli ortalamalar KVKK korumalı anonim kimliklerle izlenir; ham sohbet metinleri öğretmenle paylaşılmaz.
          </p>
        </div>
      </div>

      {/* 4 Core Principles */}
      <div className="glass-surface rounded-3xl p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-slate-900 mb-6">
          ÖZBEN İletişim İlkeleri
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          {PRINCIPLES.map((p) => (
            <div key={p.index} className="space-y-1.5">
              <h3 className="text-sm font-semibold text-slate-900">
                <span className="font-mono text-[#E30613] mr-2">{p.index}</span>
                {p.title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{p.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
