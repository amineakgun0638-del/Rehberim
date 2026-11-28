import { useCallback, useEffect, useState } from 'react';
import { AboutEcosystem } from './components/AboutEcosystem';
import { BreathingTool } from './components/BreathingTool';
import { PortalSelector } from './components/PortalSelector';
import { StudentExamsView } from './components/StudentExamsView';
import { StudentGoalsView } from './components/StudentGoalsView';
import { StudentSpace } from './components/StudentSpace';
import { TeacherDashboard } from './components/TeacherDashboard';
import type {
  ChatMode,
  ExamCategory,
  FollowUpState,
  MicroGoalStatus,
  MoodKey,
  StudentPublicState,
  StudentSummaryOption,
  TeacherDashboardPayload,
} from './types';

type PortalMode = 'selector' | 'student' | 'teacher';
type StudentView = 'chat' | 'goals' | 'exams' | 'breathing';
type TeacherView = 'dashboard' | 'ecosystem';

function resolvePortalFromLocation(): PortalMode {
  if (typeof window === 'undefined') return 'selector';
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const queryPortal = params.get('portal');

  if (path.startsWith('/ogrenci') || queryPortal === 'student') {
    return 'student';
  }
  if (path.startsWith('/pdr') || path.startsWith('/ogretmen') || queryPortal === 'teacher') {
    return 'teacher';
  }
  return 'selector';
}

function getPathForPortal(portal: PortalMode): string {
  if (portal === 'student') return '/ogrenci';
  if (portal === 'teacher') return '/pdr';
  return '/';
}

export default function App() {
  const [portal, setPortal] = useState<PortalMode>(() => resolvePortalFromLocation());
  const [studentView, setStudentView] = useState<StudentView>('chat');
  const [teacherView, setTeacherView] = useState<TeacherView>('dashboard');
  const [breathingMode, setBreathingMode] = useState<'breathing' | 'walk' | 'brain_dump'>('breathing');
  const [observationWindow, setObservationWindow] = useState<4 | 7>(4);

  const [studentOptions, setStudentOptions] = useState<StudentSummaryOption[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('stu-elif');
  const [studentState, setStudentState] = useState<StudentPublicState | null>(null);
  const [teacherData, setTeacherData] = useState<TeacherDashboardPayload | null>(null);

  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadStudentList = useCallback(async () => {
    const res = await fetch('/api/students/list');
    if (res.ok) {
      const json = (await res.json()) as { students: StudentSummaryOption[] };
      setStudentOptions(json.students);
    }
  }, []);

  const loadStudentState = useCallback(async (stuId: string) => {
    const res = await fetch(`/api/student/state?studentId=${encodeURIComponent(stuId)}`);
    if (res.ok) {
      const json = (await res.json()) as StudentPublicState;
      setStudentState(json);
    }
  }, []);

  const loadTeacherDashboard = useCallback(
    async (windowDays: 4 | 7 = observationWindow) => {
      const res = await fetch(`/api/teacher/dashboard?window=${windowDays}`);
      if (res.ok) {
        const json = (await res.json()) as TeacherDashboardPayload;
        setTeacherData(json);
      }
    },
    [observationWindow]
  );

  // Sync browser back/forward history
  useEffect(() => {
    const onPopState = () => {
      setPortal(resolvePortalFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Load only the active portal's data
  useEffect(() => {
    if (portal === 'student') {
      loadStudentList();
      loadStudentState(selectedStudentId);
    } else if (portal === 'teacher') {
      loadTeacherDashboard(observationWindow);
    }
  }, [
    portal,
    selectedStudentId,
    observationWindow,
    loadStudentList,
    loadStudentState,
    loadTeacherDashboard,
  ]);

  const navigatePortal = (nextPortal: PortalMode) => {
    setErrorMessage(null);
    setPortal(nextPortal);
    if (nextPortal === 'student') {
      setStudentView('chat');
    } else if (nextPortal === 'teacher') {
      setTeacherView('dashboard');
    }
    const targetPath = getPathForPortal(nextPortal);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  const handleSelectStudent = (stuId: string) => {
    setErrorMessage(null);
    setSelectedStudentId(stuId);
  };

  const handleMoodChange = async (mood: MoodKey) => {
    setErrorMessage(null);
    const res = await fetch('/api/student/mood', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: selectedStudentId, mood }),
    });
    if (res.ok) {
      const json = (await res.json()) as StudentPublicState;
      setStudentState(json);
    }
  };

  const handleSendMessage = async (
    message: string,
    chatMode: ChatMode = 'auto'
  ): Promise<boolean> => {
    setErrorMessage(null);
    setIsSending(true);
    try {
      const sendOnce = () =>
        fetch('/api/student/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentId: selectedStudentId, message, chatMode }),
        });

      let res = await sendOnce();
      if (res.status === 503) {
        await new Promise((resolve) => window.setTimeout(resolve, 1500));
        res = await sendOnce();
      }

      const json = await res.json();
      if (!res.ok) {
        setErrorMessage(json.error ?? 'Mesaj gönderilemedi. Lütfen tekrar deneyin.');
        return false;
      }
      setStudentState(json as StudentPublicState);
      return true;
    } catch {
      setErrorMessage('Sunucuya ulaşılamadı. Bağlantınızı kontrol edin.');
      return false;
    } finally {
      setIsSending(false);
    }
  };

  const handleResetChat = async () => {
    setErrorMessage(null);
    const res = await fetch('/api/student/chat/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: selectedStudentId }),
    });
    if (res.ok) {
      const json = (await res.json()) as StudentPublicState;
      setStudentState(json);
    }
  };

  const handleAddMicroGoal = async (title: string, durationMinutes: number) => {
    const res = await fetch('/api/student/micro-goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: selectedStudentId,
        title,
        durationMinutes,
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as StudentPublicState;
      setStudentState(json);
    }
  };

  const handleAddMicroGoalsBatch = async (
    items: Array<{ title: string; durationMinutes: number }>
  ) => {
    const res = await fetch('/api/student/micro-goals/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: selectedStudentId,
        items,
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as StudentPublicState;
      setStudentState(json);
    }
  };

  const handleToggleMicroGoal = async (goalId: string) => {
    const res = await fetch('/api/student/micro-goals/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: selectedStudentId, goalId }),
    });
    if (res.ok) {
      const json = (await res.json()) as StudentPublicState;
      setStudentState(json);
    }
  };

  const handleSetMicroGoalStatus = async (goalId: string, status: MicroGoalStatus) => {
    const res = await fetch('/api/student/micro-goals/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: selectedStudentId, goalId, status }),
    });
    if (res.ok) {
      const json = (await res.json()) as StudentPublicState;
      setStudentState(json);
    }
  };

  const handleClearFinishedMicroGoals = async () => {
    const res = await fetch('/api/student/micro-goals/clear-finished', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: selectedStudentId }),
    });
    if (res.ok) {
      const json = (await res.json()) as StudentPublicState;
      setStudentState(json);
    }
  };

  const handleDeleteMicroGoal = async (goalId: string) => {
    const res = await fetch(
      `/api/student/micro-goals?studentId=${encodeURIComponent(
        selectedStudentId
      )}&goalId=${encodeURIComponent(goalId)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      const json = (await res.json()) as StudentPublicState;
      setStudentState(json);
    }
  };

  const handleAddExam = async (title: string, date: string, category: ExamCategory) => {
    const res = await fetch('/api/student/exams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: selectedStudentId,
        title,
        date,
        category,
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as StudentPublicState;
      setStudentState(json);
    }
  };

  const handleDeleteExam = async (examId: string) => {
    const res = await fetch(
      `/api/student/exams?studentId=${encodeURIComponent(
        selectedStudentId
      )}&examId=${encodeURIComponent(examId)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      const json = (await res.json()) as StudentPublicState;
      setStudentState(json);
    }
  };

  const handleAddGrade = async (subject: string, examName: string, score: number) => {
    const res = await fetch('/api/student/grades', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: selectedStudentId,
        subject,
        examName,
        score,
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as StudentPublicState;
      setStudentState(json);
    }
  };

  const handleDeleteGrade = async (gradeId: string) => {
    const res = await fetch(
      `/api/student/grades?studentId=${encodeURIComponent(
        selectedStudentId
      )}&gradeId=${encodeURIComponent(gradeId)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      const json = (await res.json()) as StudentPublicState;
      setStudentState(json);
    }
  };

  const handleChangeObservationWindow = async (days: 4 | 7) => {
    setObservationWindow(days);
    await loadTeacherDashboard(days);
  };

  const handleInviteStudent = async (studentId: string) => {
    const res = await fetch(`/api/teacher/students/${encodeURIComponent(studentId)}/invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ windowDays: observationWindow }),
    });
    if (res.ok) {
      const json = (await res.json()) as TeacherDashboardPayload;
      setTeacherData(json);
    }
  };

  const handleSaveTeacherNote = async (params: {
    studentId: string;
    note: string;
    actionType: FollowUpState;
  }) => {
    const res = await fetch(`/api/teacher/students/${encodeURIComponent(params.studentId)}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        note: params.note,
        actionType: params.actionType,
        windowDays: observationWindow,
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as TeacherDashboardPayload;
      setTeacherData(json);
    }
  };

  const handleOpenBreathing = (mode: 'breathing' | 'walk' | 'brain_dump') => {
    setBreathingMode(mode);
    setStudentView('breathing');
  };

  if (portal === 'selector') {
    return (
      <PortalSelector
        onEnterStudent={() => navigatePortal('student')}
        onEnterTeacher={() => navigatePortal('teacher')}
      />
    );
  }

  if (portal === 'student') {
    return (
      <div className="min-h-screen flex flex-col text-slate-800">
        {/* Isolated Student Top Bar (Zero teacher/risk links) */}
        <header className="sticky top-0 z-30 glass-strong border-b border-white/80">
          <div className="max-w-[1320px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
            <a
              href="/ogrenci"
              onClick={(e) => {
                e.preventDefault();
                setStudentView('chat');
              }}
              className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              MEB Rehberim · ÖZBEN
            </a>

            <nav
              aria-label="Öğrenci gezinmesi"
              className="hidden md:flex items-center gap-6 text-sm font-medium"
            >
              {(
                [
                  { id: 'chat', label: 'Sohbet' },
                  { id: 'goals', label: 'Hedefler' },
                  { id: 'exams', label: 'Sınav & Notlar' },
                  { id: 'breathing', label: 'Nefes & Odak' },
                ] as const
              ).map((item) => {
                const active = studentView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStudentView(item.id)}
                    className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#E30613] text-slate-900'
                        : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => navigatePortal('selector')}
                className="py-1 border-b-2 border-transparent text-slate-400 hover:text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Arayüz Seçimi
              </button>
            </nav>

            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={
                  studentView === 'chat'
                    ? handleResetChat
                    : () => setStudentView('chat')
                }
                className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-tr from-[#E30613] to-rose-500 rounded-xl hover:opacity-95 transition-opacity shadow-sm shadow-rose-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {studentView === 'chat' ? 'Yeni Sohbet' : 'Sohbete Dön'}
              </button>
            </div>
          </div>

          <nav
            aria-label="Öğrenci mobil gezinme"
            className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium"
          >
            {(
              [
                { id: 'chat', label: 'Sohbet' },
                { id: 'goals', label: 'Hedefler' },
                { id: 'exams', label: 'Sınav & Notlar' },
                { id: 'breathing', label: 'Nefes & Odak' },
              ] as const
            ).map((item) => {
              const active = studentView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStudentView(item.id)}
                  className={`py-1 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#E30613] text-slate-900'
                      : 'border-transparent text-slate-500'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => navigatePortal('selector')}
              className="py-1 border-b-2 border-transparent text-slate-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Arayüz Seçimi
            </button>
          </nav>
        </header>

        <main className="flex-1">
          {studentView === 'chat' && (
            <StudentSpace
              studentState={studentState}
              studentOptions={studentOptions}
              selectedStudentId={selectedStudentId}
              onSelectStudent={handleSelectStudent}
              onMoodChange={handleMoodChange}
              onSendMessage={handleSendMessage}
              onAddMicroGoal={handleAddMicroGoal}
              onOpenGoalsTab={() => setStudentView('goals')}
              onOpenExamsTab={() => setStudentView('exams')}
              onOpenBreathingTool={handleOpenBreathing}
              isSending={isSending}
              errorMessage={errorMessage}
            />
          )}

          {studentView === 'goals' && (
            <StudentGoalsView
              studentState={studentState}
              onAddMicroGoal={handleAddMicroGoal}
              onAddMicroGoalsBatch={handleAddMicroGoalsBatch}
              onToggleMicroGoal={handleToggleMicroGoal}
              onSetMicroGoalStatus={handleSetMicroGoalStatus}
              onClearFinishedMicroGoals={handleClearFinishedMicroGoals}
              onDeleteMicroGoal={handleDeleteMicroGoal}
              onOpenFocusTimer={() => handleOpenBreathing('breathing')}
              onReturnToChat={() => setStudentView('chat')}
            />
          )}

          {studentView === 'exams' && (
            <StudentExamsView
              studentState={studentState}
              onAddExam={handleAddExam}
              onDeleteExam={handleDeleteExam}
              onAddGrade={handleAddGrade}
              onDeleteGrade={handleDeleteGrade}
              onAskOzbenInChat={(promptText) => {
                setStudentView('chat');
                void handleSendMessage(promptText, 'auto');
              }}
              onReturnToChat={() => setStudentView('chat')}
            />
          )}

          {studentView === 'breathing' && (
            <BreathingTool
              initialMode={breathingMode}
              onAddMicroGoal={handleAddMicroGoal}
              onReturnToChat={() => setStudentView('chat')}
            />
          )}
        </main>
      </div>
    );
  }

  // Isolated Teacher PDR Portal (/pdr)
  return (
    <div className="min-h-screen flex flex-col text-slate-800">
      <header className="sticky top-0 z-30 glass-strong border-b border-white/80">
        <div className="max-w-[1320px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="/pdr"
            onClick={(e) => {
              e.preventDefault();
              setTeacherView('dashboard');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            MEB Rehberim · PDR
          </a>

          <nav
            aria-label="PDR öğretmen gezinmesi"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => {
                setTeacherView('dashboard');
                loadTeacherDashboard(observationWindow);
              }}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                teacherView === 'dashboard'
                  ? 'border-[#E30613] text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              Kontrol Paneli
            </button>
            <button
              type="button"
              onClick={() => setTeacherView('ecosystem')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                teacherView === 'ecosystem'
                  ? 'border-[#E30613] text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              Ekosistem
            </button>
            <button
              type="button"
              onClick={() => navigatePortal('selector')}
              className="py-1 border-b-2 border-transparent text-slate-400 hover:text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Arayüz Seçimi
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() =>
                window.location.assign(`/api/teacher/export-csv?window=${observationWindow}`)
              }
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              Rapor İndir (CSV)
            </button>
          </div>
        </div>

        <nav
          aria-label="PDR mobil gezinme"
          className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium"
        >
          <button
            type="button"
            onClick={() => {
              setTeacherView('dashboard');
              loadTeacherDashboard(observationWindow);
            }}
            className={`py-1 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
              teacherView === 'dashboard'
                ? 'border-[#E30613] text-slate-900'
                : 'border-transparent text-slate-500'
            }`}
          >
            Kontrol Paneli
          </button>
          <button
            type="button"
            onClick={() => setTeacherView('ecosystem')}
            className={`py-1 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
              teacherView === 'ecosystem'
                ? 'border-[#E30613] text-slate-900'
                : 'border-transparent text-slate-500'
            }`}
          >
            Ekosistem
          </button>
          <button
            type="button"
            onClick={() => navigatePortal('selector')}
            className="py-1 border-b-2 border-transparent text-slate-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Arayüz Seçimi
          </button>
        </nav>
      </header>

      <main className="flex-1">
        {teacherView === 'dashboard' ? (
          <TeacherDashboard
            data={teacherData}
            observationWindow={observationWindow}
            onChangeObservationWindow={handleChangeObservationWindow}
            onInviteStudent={handleInviteStudent}
            onSaveNote={handleSaveTeacherNote}
          />
        ) : (
          <AboutEcosystem
            onNavigateStudent={() => navigatePortal('student')}
            onNavigateTeacher={() => setTeacherView('dashboard')}
          />
        )}
      </main>
    </div>
  );
}

