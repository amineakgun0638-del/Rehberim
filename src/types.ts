export type MoodKey = 'yorgun' | 'kaygili' | 'dalgin' | 'sakin' | 'enerjik';

export type ChatMode = 'auto' | 'casual_chat';

export type SelfSoothingTool =
  | 'none'
  | 'breathing_478'
  | 'screen_free_walk'
  | 'brain_dump'
  | 'micro_goal';

export type StressorCategory =
  | 'Sınav Kaygısı (YKS)'
  | 'Tükenmişlik'
  | 'Zaman Yönetimi'
  | 'Sosyal / Aile'
  | 'Günlük Akış';

export type PdrStatus = 'Stabil' | 'Takip' | 'Öncelikli Destek';

export type FollowUpState = 'none' | 'planned_checkin' | 'monitoring' | 'resolved';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  recommendedTool?: SelfSoothingTool;
  suggestedMicroGoal?: string;
  isCrisisMode?: boolean;
}

export type MicroGoalStatus = 'active' | 'completed' | 'ended';

export interface MicroGoal {
  id: string;
  title: string;
  durationMinutes: number;
  completed: boolean;
  status?: MicroGoalStatus;
  createdAt: string;
  endedAt?: string;
}

export type ExamCategory = 'YKS' | 'LGS' | 'Okul Sınavı';

export interface UpcomingExam {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  category: ExamCategory;
}

export interface ExamGrade {
  id: string;
  subject: string;
  examName: string;
  score: number; // 0-100
  dateLabel: string;
}

export interface StudentPublicState {
  id: string;
  name: string;
  gradeLabel: string;
  streakDays: number;
  currentMood: MoodKey;
  chatHistory: ChatMessage[];
  microGoals: MicroGoal[];
  upcomingExams: UpcomingExam[];
  examGrades: ExamGrade[];
  encouragementBanner?: string;
}

export interface StudentSummaryOption {
  id: string;
  name: string;
  gradeLabel: string;
}

export interface DailyStressPoint {
  date: string;
  label: string;
  rawStress: number;
  sma4: number;
  sma7: number;
  ema: number;
  mood: MoodKey;
}

export interface PdrNote {
  id: string;
  createdAt: string;
  author: string;
  note: string;
  actionType: FollowUpState;
}

export interface TeacherStudentRecord {
  id: string;
  kvkkCode: string;
  name: string;
  gradeLevel: '9' | '10' | '11' | '12';
  gradeLabel: string;
  currentMood: MoodKey;
  latestRawStress: number;
  activeMovingAvg: number;
  sma4: number;
  sma7: number;
  ema: number;
  previousMovingAvg: number;
  trendDelta: number;
  consecutiveHighDays: number;
  isTransientSpike: boolean;
  status: PdrStatus;
  primaryStressor: StressorCategory;
  microGoalCompletionRate: number;
  completedGoalsCount: number;
  totalGoalsCount: number;
  lastActiveLabel: string;
  followUpState: FollowUpState;
  history: DailyStressPoint[];
  notes: PdrNote[];
  stressorBreakdown: Array<{ category: StressorCategory; share: number }>;
}

export interface TeacherDashboardPayload {
  schoolName: string;
  counselorName: string;
  counselorTitle: string;
  observationWindow: 4 | 7;
  alertThreshold: number;
  activeTrackedCount: number;
  dailyEngagementRate: number;
  filteredTransientCount: number;
  schoolAverageMoving: number;
  schoolPreviousMoving: number;
  prioritySupportCount: number;
  monitoringCount: number;
  stableCount: number;
  overallMicroGoalRate: number;
  plannedCheckinsCount: number;
  schoolHistory: DailyStressPoint[];
  stressorDistribution: Array<{ category: StressorCategory; count: number; percentage: number }>;
  students: TeacherStudentRecord[];
}
