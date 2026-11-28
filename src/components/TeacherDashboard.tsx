import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { MovingAverageChart } from './MovingAverageChart';
import type {
  FollowUpState,
  PdrStatus,
  TeacherDashboardPayload,
  TeacherStudentRecord,
} from '../types';

interface TeacherDashboardProps {
  data: TeacherDashboardPayload | null;
  observationWindow: 4 | 7;
  onChangeObservationWindow: (days: 4 | 7) => Promise<void>;
  onInviteStudent: (studentId: string) => Promise<void>;
  onSaveNote: (params: {
    studentId: string;
    note: string;
    actionType: FollowUpState;
  }) => Promise<void>;
}

const FOLLOW_UP_LABELS: Record<FollowUpState, string> = {
  none: 'Standart İzlem',
  planned_checkin: 'Görüşme Planlandı',
  monitoring: 'Yakın Takip',
  resolved: 'Stabil / Tamamlandı',
};

function StatusIndicator({ status }: { status: PdrStatus }) {
  if (status === 'Öncelikli Destek') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>Öncelikli Destek</span>
      </span>
    );
  }
  if (status === 'Takip') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>Takip</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 whitespace-nowrap">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      <span>Stabil</span>
    </span>
  );
}

export function TeacherDashboard({
  data,
  observationWindow,
  onChangeObservationWindow,
  onInviteStudent,
  onSaveNote,
}: TeacherDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState<'all' | '12' | '11' | '10' | '9'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PdrStatus>('all');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [chartScope, setChartScope] = useState<'school' | 'student'>('school');
  const [noteInput, setNoteInput] = useState('');
  const [followUpInput, setFollowUpInput] = useState<FollowUpState>('planned_checkin');
  const [savingNote, setSavingNote] = useState(false);
  const [invitedIds, setInvitedIds] = useState<Record<string, boolean>>({});
  const [avatarFailed, setAvatarFailed] = useState(false);

  const filteredStudents = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLocaleLowerCase('tr');
    return data.students.filter((stu) => {
      if (gradeFilter !== 'all' && stu.gradeLevel !== gradeFilter) return false;
      if (statusFilter !== 'all' && stu.status !== statusFilter) return false;
      if (
        q &&
        !stu.kvkkCode.toLocaleLowerCase('tr').includes(q) &&
        !stu.gradeLabel.toLocaleLowerCase('tr').includes(q) &&
        !stu.primaryStressor.toLocaleLowerCase('tr').includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data, searchQuery, gradeFilter, statusFilter]);

  const activeStudent: TeacherStudentRecord | null = useMemo(() => {
    if (!data || data.students.length === 0) return null;
    if (selectedStudentId) {
      return data.students.find((s) => s.id === selectedStudentId) ?? data.students[0];
    }
    return data.students[0];
  }, [data, selectedStudentId]);

  const earlyWarningStudents = useMemo(() => {
    if (!data) return [];
    return data.students.filter(
      (s) => s.status === 'Öncelikli Destek' || s.consecutiveHighDays >= 3
    );
  }, [data]);

  if (!data) {
    return (
      <div className="max-w-[1320px] mx-auto px-6 py-8 space-y-6">
        <div className="h-24 glass-surface rounded-3xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 glass-surface rounded-3xl animate-pulse" />
          ))}
        </div>
        <div className="h-80 glass-surface rounded-3xl animate-pulse" />
      </div>
    );
  }

  const handleSelectStudentRow = (stu: TeacherStudentRecord) => {
    setSelectedStudentId(stu.id);
    setChartScope('student');
    setFollowUpInput(stu.followUpState === 'none' ? 'planned_checkin' : stu.followUpState);
  };

  const handleInviteClick = async (studentId: string) => {
    await onInviteStudent(studentId);
    setInvitedIds((prev) => ({ ...prev, [studentId]: true }));
  };

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;
    setSavingNote(true);
    try {
      await onSaveNote({
        studentId: activeStudent.id,
        note: noteInput,
        actionType: followUpInput,
      });
      setNoteInput('');
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Proactive Observation Header & Window Switcher */}
      <div className="glass-surface rounded-3xl px-6 py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl overflow-hidden border border-white bg-slate-100 shadow-sm shrink-0">
            {!avatarFailed ? (
              <img
                src="/src/assets/images/pdr_counselor_avatar_1795861742273.jpg"
                alt={data.counselorName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm font-semibold text-slate-600">
                SK
              </div>
            )}
          </div>
          <div>
            <p className="text-xs font-semibold text-rose-600">
              Proaktif Gözlem Sistemi · {data.counselorName}
            </p>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">
              PDR Rehberlik Kontrol Paneli
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
            Gözlem Penceresi:
          </span>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100/80 border border-slate-200/60 rounded-xl">
            <button
              type="button"
              onClick={() => onChangeObservationWindow(4)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                observationWindow === 4
                  ? 'bg-white text-rose-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Normal Dönem (4 Gün)
            </button>
            <button
              type="button"
              onClick={() => onChangeObservationWindow(7)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                observationWindow === 7
                  ? 'bg-white text-rose-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Sınav Haftası (7 Gün)
            </button>
          </div>
        </div>
      </div>

      {/* 4-Column Full-Width KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-surface rounded-3xl p-5">
          <p className="text-xs font-medium text-slate-500">Aktif Öğrenci</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-800 mt-1">
            {data.activeTrackedCount}
          </p>
          <p className="text-xs text-slate-400 mt-1.5">KVKK anonim kapsam</p>
        </div>

        <div className="glass-surface rounded-3xl p-5">
          <p className="text-xs font-medium text-slate-500">Etkileşim Oranı</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-600 mt-1">
            %{data.dailyEngagementRate.toFixed(1)}
          </p>
          <p className="text-xs text-slate-400 mt-1.5 font-mono tabular-nums">
            Mikro-hedef %{data.overallMicroGoalRate}
          </p>
        </div>

        <div className="glass-surface rounded-3xl p-5">
          <p className="text-xs font-medium text-slate-500">Kronik Risk Uyarısı</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-rose-600 mt-1">
            {data.prioritySupportCount} Öğrenci
          </p>
          <p className="text-xs text-slate-400 mt-1.5 font-mono tabular-nums">
            SMA-{observationWindow} ≥ {data.alertThreshold.toFixed(1)}
          </p>
        </div>

        <div className="glass-surface rounded-3xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Filtrelenen Anlık Kaygı
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-700 mt-1">
            {data.filteredTransientCount} Öğrenci
          </p>
          <p className="text-xs text-slate-400 mt-1.5">
            {data.plannedCheckinsCount} görüşme planı
          </p>
        </div>
      </div>

      {/* Main Chart + KVKK Protected Early Warning Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-5 items-start">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100/80 border border-slate-200/60 rounded-xl">
              <button
                type="button"
                onClick={() => setChartScope('school')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartScope === 'school'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Okul Geneli (14 Gün)
              </button>
              <button
                type="button"
                onClick={() => setChartScope('student')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartScope === 'student'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Seçili: {activeStudent?.kvkkCode ?? ''}
              </button>
            </div>

            <span className="text-xs font-semibold text-rose-600">
              {observationWindow === 4
                ? '4 Günlük Pencere Aktif'
                : '7 Günlük (Sınav Haftası) Aktif'}
            </span>
          </div>

          <MovingAverageChart
            title={
              chartScope === 'school'
                ? 'Hareketli Ortalama Stres Trendi'
                : `${activeStudent?.kvkkCode} (${activeStudent?.gradeLabel}) · Stres Trendi`
            }
            subtitle={
              chartScope === 'school'
                ? 'Anlık sınav günü sıçramalarını filtreleyerek sürdürülebilir stres eğilimini görünür kılar.'
                : 'Seçili öğrencinin 14 günlük anlık skoru ve hareketli ortalama eğrisi.'
            }
            data={
              chartScope === 'school'
                ? data.schoolHistory
                : activeStudent?.history ?? data.schoolHistory
            }
            observationWindow={observationWindow}
            threshold={data.alertThreshold}
          />
        </div>

        {/* KVKK Protected Early Warning Cards */}
        <div className="glass-surface rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-800">Erken Uyarılar</h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>KVKK Gizli</span>
            </span>
          </div>

          {earlyWarningStudents.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              Seçili gözlem penceresinde kronik risk eşiği üzerinde öğrenci bulunmuyor.
            </p>
          ) : (
            <div className="space-y-3">
              {earlyWarningStudents.map((stu) => {
                const invited =
                  invitedIds[stu.id] || stu.followUpState === 'planned_checkin';
                return (
                  <div
                    key={stu.id}
                    className="p-4 bg-white/85 border border-rose-100 rounded-2xl shadow-sm space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <button
                          type="button"
                          onClick={() => handleSelectStudentRow(stu)}
                          className="text-sm font-bold text-slate-800 hover:text-rose-600 transition-colors cursor-pointer text-left"
                        >
                          {stu.kvkkCode}
                        </button>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {stu.gradeLabel} · {stu.primaryStressor}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-rose-600 font-mono tabular-nums whitespace-nowrap">
                        {Math.max(stu.consecutiveHighDays, 3)} Gün Sürekli
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleInviteClick(stu.id)}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                          invited
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 hover:bg-[#E30613] text-rose-600 hover:text-white'
                        }`}
                      >
                        {invited && <Check className="w-3.5 h-3.5" />}
                        <span>
                          {invited
                            ? 'Görüşme Talebi İletildi'
                            : 'Görüşme Talebi Oluştur'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectStudentRow(stu)}
                        className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200/70 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        İncele
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Student Roster Table + Selected Student PDR Follow-up Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-5 items-start">
        <div className="glass-surface rounded-3xl overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="KVKK kodu, şube veya tema ara..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white/80 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-0.5 p-1 bg-slate-100/80 rounded-xl">
                {(['all', '12', '11', '10', '9'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGradeFilter(g)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      gradeFilter === g
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {g === 'all' ? 'Tüm Sınıflar' : `${g}. Sınıf`}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center gap-0.5 p-1 bg-slate-100/80 rounded-xl">
                {(['all', 'Öncelikli Destek', 'Takip', 'Stabil'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      statusFilter === st
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st === 'all' ? 'Tümü' : st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-medium text-slate-500">
                  <th className="py-3 px-4">Anonim Kayıt · Şube</th>
                  <th className="py-3 px-3 text-right">Anlık</th>
                  <th className="py-3 px-3 text-right">SMA-{observationWindow}</th>
                  <th className="py-3 px-3 text-right">Trend</th>
                  <th className="py-3 px-4">Baskın Tema</th>
                  <th className="py-3 px-4">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      Seçili filtrelere uyan kayıt bulunamadı.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((stu) => {
                    const isSelected = activeStudent?.id === stu.id;
                    return (
                      <tr
                        key={stu.id}
                        onClick={() => handleSelectStudentRow(stu)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-rose-50/50' : 'hover:bg-white/60'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">
                            {stu.kvkkCode}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {stu.gradeLabel} · {stu.lastActiveLabel}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                          {stu.latestRawStress.toFixed(1)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {stu.activeMovingAvg.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-mono tabular-nums ${
                            stu.trendDelta > 0.2
                              ? 'text-rose-600'
                              : stu.trendDelta < -0.2
                              ? 'text-emerald-600'
                              : 'text-slate-500'
                          }`}
                        >
                          {stu.trendDelta >= 0 ? '+' : ''}
                          {stu.trendDelta.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                          {stu.primaryStressor}
                        </td>
                        <td className="py-3 px-4">
                          <StatusIndicator status={stu.status} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Student PDR Detail & Counselor Note Form */}
        {activeStudent && (
          <aside className="glass-surface rounded-3xl p-6 space-y-5">
            <div className="pb-4 border-b border-slate-100">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-800">
                    {activeStudent.kvkkCode}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {activeStudent.gradeLabel} · {FOLLOW_UP_LABELS[activeStudent.followUpState]}
                  </p>
                </div>
                <StatusIndicator status={activeStudent.status} />
              </div>

              <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-100 text-center">
                <div>
                  <div className="text-[11px] text-slate-500">SMA-{observationWindow}</div>
                  <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                    {activeStudent.activeMovingAvg.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">EMA</div>
                  <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                    {activeStudent.ema.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Mikro-Hedef</div>
                  <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                    {activeStudent.completedGoalsCount}/{activeStudent.totalGoalsCount}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-700 mb-2.5">
                Baskın Stres Temaları
              </h3>
              <div className="space-y-2">
                {activeStudent.stressorBreakdown.slice(0, 3).map((item) => (
                  <div key={item.category} className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">{item.category}</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      %{item.share}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleNoteSubmit} className="pt-4 border-t border-slate-100 space-y-3">
              <h3 className="text-xs font-semibold text-slate-700">
                PDR Takip Planı & Görüşme Notu
              </h3>

              <div>
                <label htmlFor="followup-select" className="sr-only">
                  Takip Durumu
                </label>
                <select
                  id="followup-select"
                  value={followUpInput}
                  onChange={(e) => setFollowUpInput(e.target.value as FollowUpState)}
                  className="w-full px-3 py-2 text-xs bg-white/80 border border-slate-200/80 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500 cursor-pointer"
                >
                  <option value="planned_checkin">Görüşme Talebi Oluştur</option>
                  <option value="monitoring">Yakın Takibe Al</option>
                  <option value="resolved">Stabil / Tamamlandı</option>
                  <option value="none">Standart İzlem</option>
                </select>
              </div>

              <textarea
                rows={3}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Örn: Tenefüste sınav temposu üzerine kısa, destekleyici sohbet yapılacak..."
                className="w-full px-3 py-2 text-xs bg-white/80 border border-slate-200/80 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white resize-none"
              />

              <button
                type="submit"
                disabled={savingNote}
                className="w-full px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {savingNote ? 'Kaydediliyor...' : 'Takip Durumunu ve Notu Kaydet'}
              </button>
            </form>

            {activeStudent.notes.length > 0 && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <h3 className="text-xs font-semibold text-slate-700">
                  Geçmiş PDR Notları
                </h3>
                <ul className="space-y-3">
                  {activeStudent.notes.map((n) => (
                    <li
                      key={n.id}
                      className="text-xs bg-white/75 border border-slate-100 rounded-2xl p-3"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 mb-1">
                        <span>{n.createdAt}</span>
                        <span>{FOLLOW_UP_LABELS[n.actionType]}</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{n.note}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
