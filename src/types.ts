export type SubjectId = 'math' | 'physics' | 'chemistry' | 'geometry' | 'astronomy';

export type Model3DType = 'calculus' | 'physics' | 'chemistry' | 'geometry' | 'astronomy';

export type StudyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type AppView = 'solver' | 'dashboard' | 'paths' | 'quizzes' | 'tutor';

export interface SolutionStep {
  stepNumber: number;
  title: string;
  formula: string;
  explanation: string;
  visualFocus: string;
}

export interface VisualConfig {
  paramA: number;
  paramB: number;
  explode: number;
  highlightPart: string;
  caption: string;
}

export interface SolvedSolution {
  id?: string;
  prompt: string;
  title: string;
  subject: SubjectId;
  recommendedModel: Model3DType;
  finalAnswer: string;
  keyTakeaway: string;
  visualConfig: VisualConfig;
  steps: SolutionStep[];
  xpEarned: number;
}

export interface SolvedQuestionRecord {
  id: string;
  ownerId: string;
  prompt: string;
  title: string;
  subject: SubjectId;
  recommendedModel: Model3DType;
  finalAnswer: string;
  keyTakeaway: string;
  stepTitles: string[];
  xpEarned: number;
  createdAt?: unknown;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  recommendedModel: Model3DType;
}

export interface QuizAttemptRecord {
  id: string;
  ownerId: string;
  topic: string;
  subject: SubjectId;
  score: number;
  totalQuestions: number;
  maxCombo: number;
  xpEarned: number;
  createdAt?: unknown;
}

export interface StudyMilestone {
  id: string;
  stageNumber: number;
  title: string;
  description: string;
  recommendedModel: Model3DType;
  sampleQuestion: string;
  estimatedMinutes: number;
}

export interface StudyPathRecord {
  id: string;
  ownerId: string;
  title: string;
  subject: SubjectId;
  level: StudyLevel;
  goal: string;
  milestones: StudyMilestone[];
  completedMilestoneIds: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessageRecord {
  id: string;
  ownerId: string;
  role: 'user' | 'assistant';
  content: string;
  recommendedModel: string;
  suggestedQuestion?: string;
  createdAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  xp: number;
  streakDays: number;
  questionsSolved: number;
  quizzesCompleted: number;
  totalQuizQuestions: number;
  totalQuizCorrect: number;
  mathSolved: number;
  physicsSolved: number;
  chemistrySolved: number;
  geometrySolved: number;
  astronomySolved: number;
  lastActiveDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
