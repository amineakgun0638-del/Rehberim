import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  addStudentExam,
  addStudentGrade,
  addStudentMicroGoal,
  addStudentMicroGoalsBatch,
  addTeacherNote,
  appendChatInteraction,
  clearFinishedStudentMicroGoals,
  getStudentChatContext,
  getStudentPublicState,
  getTeacherDashboardPayload,
  listStudentSummaries,
  removeStudentExam,
  removeStudentGrade,
  removeStudentMicroGoal,
  resetStudentChat,
  setStudentMicroGoalStatus,
  toggleStudentMicroGoal,
  updateStudentMood,
} from './server/store.ts';
import {
  generateMicroGoalEncouragement,
  generateOzbenReply,
  isTransientUpstreamError,
} from './server/ozbenService.ts';
import type { ChatMode, ExamCategory, FollowUpState, MicroGoalStatus, MoodKey } from './src/types.ts';

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Student-facing endpoints (ZERO risk scores or moving average telemetry exposed)
  app.get('/api/students/list', (_req, res) => {
    res.json({ students: listStudentSummaries() });
  });

  app.get('/api/student/state', (req, res) => {
    const studentId = typeof req.query.studentId === 'string' ? req.query.studentId : 'stu-elif';
    res.json(getStudentPublicState(studentId));
  });

  app.post('/api/student/mood', (req, res) => {
    const { studentId = 'stu-elif', mood } = req.body as { studentId?: string; mood?: MoodKey };
    const allowed: MoodKey[] = ['yorgun', 'kaygili', 'dalgin', 'sakin', 'enerjik'];
    if (!mood || !allowed.includes(mood)) {
      res.status(400).json({ error: 'Geçersiz ruh hali seçimi.' });
      return;
    }
    const state = updateStudentMood(studentId, mood);
    res.json(state);
  });

  app.post('/api/student/chat', async (req, res) => {
    try {
      const { studentId = 'stu-elif', message, chatMode = 'auto' } = req.body as {
        studentId?: string;
        message?: string;
        chatMode?: ChatMode;
      };
      const trimmed = (message ?? '').trim();
      if (!trimmed) {
        res.status(400).json({ error: 'Boş mesaj gönderilemez.' });
        return;
      }

      const safeChatMode: ChatMode = chatMode === 'casual_chat' ? 'casual_chat' : 'auto';
      const context = getStudentChatContext(studentId);
      const result = await generateOzbenReply({
        studentName: context.studentName,
        gradeLabel: context.gradeLabel,
        currentMood: context.currentMood,
        chatHistory: context.chatHistory,
        upcomingExams: context.upcomingExams,
        examGrades: context.examGrades,
        userMessage: trimmed,
        chatMode: safeChatMode,
      });

      const nowLabel = new Date().toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
      });

      const state = appendChatInteraction({
        studentId,
        userMessage: {
          id: `usr-${Date.now()}`,
          role: 'user',
          text: trimmed,
          timestamp: nowLabel,
        },
        assistantMessage: {
          id: `ast-${Date.now() + 1}`,
          role: 'assistant',
          text: result.replyText,
          timestamp: nowLabel,
          recommendedTool: result.assessment.recommendedTool,
          suggestedMicroGoal: result.assessment.suggestedMicroGoal,
          isCrisisMode: result.assessment.isCrisisMode,
        },
        silentStressScore: result.assessment.stressScore,
        stressorCategory: result.assessment.stressorCategory,
        detectedExam: result.assessment.detectedExam,
        detectedGrade: result.assessment.detectedGrade,
      });

      res.json(state);
    } catch (error) {
      console.error('Chat error:', error);
      if (isTransientUpstreamError(error)) {
        res.status(503).json({
          error:
            'ÖZBEN şu an yoğunluk nedeniyle geçici olarak yanıt veremedi (503). Birkaç saniye sonra tekrar dener misin?',
        });
        return;
      }
      const errMessage =
        error instanceof Error ? error.message : 'Beklenmeyen bir sunucu hatası oluştu.';
      res.status(500).json({ error: errMessage });
    }
  });

  app.post('/api/student/chat/reset', (req, res) => {
    const { studentId = 'stu-elif' } = req.body as { studentId?: string };
    const state = resetStudentChat(studentId);
    res.json(state);
  });

  app.post('/api/student/micro-goals', (req, res) => {
    const { studentId = 'stu-elif', title, durationMinutes = 10 } = req.body as {
      studentId?: string;
      title?: string;
      durationMinutes?: number;
    };
    if (!title || !title.trim()) {
      res.status(400).json({ error: 'Mikro-hedef metni boş olamaz.' });
      return;
    }
    const state = addStudentMicroGoal(studentId, title, durationMinutes);
    res.json(state);
  });

  app.post('/api/student/micro-goals/batch', (req, res) => {
    const { studentId = 'stu-elif', items = [] } = req.body as {
      studentId?: string;
      items?: Array<{ title: string; durationMinutes?: number }>;
    };
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'En az bir mikro-hedef eklemelisin.' });
      return;
    }
    const state = addStudentMicroGoalsBatch(studentId, items);
    res.json(state);
  });

  app.post('/api/student/micro-goals/toggle', async (req, res) => {
    try {
      const { studentId = 'stu-elif', goalId } = req.body as {
        studentId?: string;
        goalId?: string;
      };
      if (!goalId) {
        res.status(400).json({ error: 'goalId gerekli.' });
        return;
      }
      const { state, justCompleted } = toggleStudentMicroGoal(studentId, goalId);
      let encouragementBanner: string | undefined;
      if (justCompleted) {
        const goal = state.microGoals.find((g) => g.id === goalId);
        if (goal) {
          try {
            encouragementBanner = await generateMicroGoalEncouragement(goal.title);
          } catch {
            encouragementBanner = 'Zor günlerde bile ufacık bir adım atıp vazgeçmediğin için harika iş çıkardın.';
          }
        }
      }
      res.json({ ...state, encouragementBanner });
    } catch (error) {
      const errMessage = error instanceof Error ? error.message : 'İşlem tamamlanamadı.';
      res.status(500).json({ error: errMessage });
    }
  });

  app.post('/api/student/micro-goals/status', async (req, res) => {
    try {
      const { studentId = 'stu-elif', goalId, status } = req.body as {
        studentId?: string;
        goalId?: string;
        status?: MicroGoalStatus;
      };
      if (!goalId || !status || !['active', 'completed', 'ended'].includes(status)) {
        res.status(400).json({ error: 'Geçerli goalId ve status gerekli.' });
        return;
      }
      const { state, justCompleted } = setStudentMicroGoalStatus(studentId, goalId, status);
      let encouragementBanner: string | undefined;
      if (justCompleted) {
        const goal = state.microGoals.find((g) => g.id === goalId);
        if (goal) {
          try {
            encouragementBanner = await generateMicroGoalEncouragement(goal.title);
          } catch {
            encouragementBanner = 'Zor günlerde bile ufacık bir adım atıp vazgeçmediğin için harika iş çıkardın.';
          }
        }
      }
      res.json({ ...state, encouragementBanner });
    } catch (error) {
      const errMessage = error instanceof Error ? error.message : 'Hedef durumu güncellenemedi.';
      res.status(500).json({ error: errMessage });
    }
  });

  app.post('/api/student/micro-goals/clear-finished', (req, res) => {
    const { studentId = 'stu-elif' } = req.body as { studentId?: string };
    const state = clearFinishedStudentMicroGoals(studentId);
    res.json(state);
  });

  app.delete('/api/student/micro-goals', (req, res) => {
    const studentId = typeof req.query.studentId === 'string' ? req.query.studentId : 'stu-elif';
    const goalId = typeof req.query.goalId === 'string' ? req.query.goalId : '';
    if (!goalId) {
      res.status(400).json({ error: 'goalId gerekli.' });
      return;
    }
    const state = removeStudentMicroGoal(studentId, goalId);
    res.json(state);
  });

  app.post('/api/student/exams', (req, res) => {
    const {
      studentId = 'stu-elif',
      title,
      date,
      category = 'Okul Sınavı',
    } = req.body as {
      studentId?: string;
      title?: string;
      date?: string;
      category?: ExamCategory;
    };
    if (!title?.trim() || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: 'Geçerli sınav adı ve tarih gerekli.' });
      return;
    }
    const state = addStudentExam({ studentId, title, date, category });
    res.json(state);
  });

  app.delete('/api/student/exams', (req, res) => {
    const studentId = typeof req.query.studentId === 'string' ? req.query.studentId : 'stu-elif';
    const examId = typeof req.query.examId === 'string' ? req.query.examId : '';
    if (!examId) {
      res.status(400).json({ error: 'examId gerekli.' });
      return;
    }
    const state = removeStudentExam(studentId, examId);
    res.json(state);
  });

  app.post('/api/student/grades', (req, res) => {
    const {
      studentId = 'stu-elif',
      subject,
      examName = 'Yazılı',
      score,
    } = req.body as {
      studentId?: string;
      subject?: string;
      examName?: string;
      score?: number;
    };
    if (!subject?.trim() || typeof score !== 'number' || Number.isNaN(score) || score < 0 || score > 100) {
      res.status(400).json({ error: 'Geçerli ders adı ve 0-100 arası not gerekli.' });
      return;
    }
    const state = addStudentGrade({ studentId, subject, examName, score });
    res.json(state);
  });

  app.delete('/api/student/grades', (req, res) => {
    const studentId = typeof req.query.studentId === 'string' ? req.query.studentId : 'stu-elif';
    const gradeId = typeof req.query.gradeId === 'string' ? req.query.gradeId : '';
    if (!gradeId) {
      res.status(400).json({ error: 'gradeId gerekli.' });
      return;
    }
    const state = removeStudentGrade(studentId, gradeId);
    res.json(state);
  });

  // Teacher PDR Analytics Dashboard endpoints
  app.get('/api/teacher/dashboard', (req, res) => {
    const windowDays = req.query.window === '7' ? 7 : 4;
    res.json(getTeacherDashboardPayload(windowDays));
  });

  app.post('/api/teacher/students/:id/notes', (req, res) => {
    const studentId = req.params.id;
    const { note = '', actionType = 'monitoring', windowDays = 4 } = req.body as {
      note?: string;
      actionType?: FollowUpState;
      windowDays?: 4 | 7;
    };
    const dashboard = addTeacherNote({
      studentId,
      note,
      actionType,
      windowDays: windowDays === 7 ? 7 : 4,
    });
    res.json(dashboard);
  });

  app.post('/api/teacher/students/:id/invite', (req, res) => {
    const studentId = req.params.id;
    const { windowDays = 4 } = req.body as { windowDays?: 4 | 7 };
    const dashboard = addTeacherNote({
      studentId,
      note: 'PDR rehberlik servisi tarafından destekleyici görüşme daveti iletildi.',
      actionType: 'planned_checkin',
      windowDays: windowDays === 7 ? 7 : 4,
    });
    res.json(dashboard);
  });

  app.get('/api/teacher/export-csv', (req, res) => {
    const windowDays = req.query.window === '7' ? 7 : 4;
    const data = getTeacherDashboardPayload(windowDays);
    const header = [
      'KVKK Kodu',
      'Şube',
      'Son Günlük Sinyal',
      `${windowDays}G Hareketli Ortalama`,
      'Üssel Ortalama (EMA)',
      'Trend',
      'Durum',
      'Başlıca Tema',
      'Mikro-Hedef Tamamlama (%)',
    ].join(';');

    const rows = data.students.map((s) =>
      [
        `"${s.kvkkCode}"`,
        `"${s.gradeLabel}"`,
        s.latestRawStress.toFixed(1),
        s.activeMovingAvg.toFixed(2),
        s.ema.toFixed(2),
        `${s.trendDelta >= 0 ? '+' : ''}${s.trendDelta.toFixed(2)}`,
        `"${s.status}"`,
        `"${s.primaryStressor}"`,
        `${s.microGoalCompletionRate}%`,
      ].join(';')
    );

    const csvContent = '\uFEFF' + [header, ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="meb-ozben-pdr-raporu.csv"');
    res.send(csvContent);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ÖZBEN server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
