import React from 'react';
import { Award, CheckCircle2, Flame, HelpCircle, Play, TrendingUp } from 'lucide-react';
import type {
  Model3DType,
  QuizAttemptRecord,
  SolvedQuestionRecord,
  StudyPathRecord,
  UserProfile,
} from '../types';

interface DashboardViewProps {
  profile: UserProfile | null;
  solvedHistory: SolvedQuestionRecord[];
  quizHistory: QuizAttemptRecord[];
  studyPaths: StudyPathRecord[];
  isSignedIn: boolean;
  onGoogleLogin: () => Promise<void>;
  onLaunchInSolver: (prompt: string, model: Model3DType) => void;
  onNavigateQuizzes: () => void;
  onNavigatePaths: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  solvedHistory,
  quizHistory,
  studyPaths,
  isSignedIn,
  onGoogleLogin,
  onLaunchInSolver,
  onNavigateQuizzes,
  onNavigatePaths,
}) => {
  const xp = profile?.xp ?? 0;
  const streakDays = profile?.streakDays ?? 0;
  const questionsSolved = profile?.questionsSolved ?? solvedHistory.length;
  const totalQ = profile?.totalQuizQuestions ?? 0;
  const totalCorrect = profile?.totalQuizCorrect ?? 0;
  const accuracy = totalQ > 0 ? Math.round((totalCorrect / totalQ) * 100) : 0;

  const subjectStats = [
    { key: 'math', label: 'Mathematics & Calculus', count: profile?.mathSolved ?? 0, color: 'bg-blue-600' },
    { key: 'physics', label: 'Physics & Mechanics', count: profile?.physicsSolved ?? 0, color: 'bg-emerald-600' },
    { key: 'chemistry', label: 'Chemistry & Orbitals', count: profile?.chemistrySolved ?? 0, color: 'bg-amber-500' },
    { key: 'geometry', label: '3D Solid Geometry', count: profile?.geometrySolved ?? 0, color: 'bg-indigo-600' },
    { key: 'astronomy', label: 'Orbital Astronomy', count: profile?.astronomySolved ?? 0, color: 'bg-sky-500' },
  ];

  const maxSubjectCount = Math.max(5, ...subjectStats.map((s) => s.count));

  // Build 7-bar activity visualization from recent solved + quizzes
  const activityBars = [
    { label: 'Math', val: profile?.mathSolved ?? 0 },
    { label: 'Phys', val: profile?.physicsSolved ?? 0 },
    { label: 'Chem', val: profile?.chemistrySolved ?? 0 },
    { label: 'Geom', val: profile?.geometrySolved ?? 0 },
    { label: 'Astro', val: profile?.astronomySolved ?? 0 },
    { label: 'Quiz', val: profile?.quizzesCompleted ?? quizHistory.length },
    { label: 'Paths', val: studyPaths.length },
  ];
  const barMax = Math.max(4, ...activityBars.map((b) => b.val));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white">
            {isSignedIn && profile ? `Welcome back, ${profile.displayName}` : 'Student Progress Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Track solved equations, subject mastery, quiz accuracy, and study path momentum.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isSignedIn && (
            <button
              type="button"
              onClick={onGoogleLogin}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign in with Google to Sync
            </button>
          )}
          <button
            type="button"
            onClick={onNavigateQuizzes}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Take a Quiz
          </button>
          <button
            type="button"
            onClick={onNavigatePaths}
            className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Study Paths
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Total Experience</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-slate-950 dark:text-white tabular-nums">
            {xp.toLocaleString()} XP
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Level {Math.floor(xp / 150) + 1} Scholar
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Active Streak</span>
            <Flame className="w-4 h-4 text-orange-500" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-slate-950 dark:text-white tabular-nums">
            {streakDays} {streakDays === 1 ? 'Day' : 'Days'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Daily study consistency
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Problems Solved</span>
            <HelpCircle className="w-4 h-4 text-blue-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-slate-950 dark:text-white tabular-nums">
            {questionsSolved}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            3D interactive breakdowns
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Quiz Accuracy</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-slate-950 dark:text-white tabular-nums">
            {accuracy}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {quizHistory.length} {quizHistory.length === 1 ? 'quiz' : 'quizzes'} completed
          </p>
        </div>
      </div>

      {/* Middle Row: Subject Mastery & Activity Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
            Subject Mastery Breakdown
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Problems visualized and solved per STEM discipline
          </p>

          <div className="mt-6 space-y-4">
            {subjectStats.map((subj) => {
              const pct = Math.min(100, Math.round((subj.count / maxSubjectCount) * 100));
              return (
                <div key={subj.key}>
                  <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-800 dark:text-slate-200">{subj.label}</span>
                    <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                      {subj.count} solved
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${subj.color} transition-all duration-300`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col">
          <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
            Learning Activity Distribution
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Balance across 3D solvers, quizzes, and study paths
          </p>

          <div className="flex-1 flex items-end pt-6">
            <svg viewBox="0 0 350 170" className="w-full h-44" role="img" aria-label="Learning activity bar chart">
              {activityBars.map((bar, i) => {
                const x = 14 + i * 48;
                const h = Math.max(10, Math.round((bar.val / barMax) * 115));
                const y = 135 - h;
                return (
                  <g key={bar.label}>
                    <rect
                      x={x}
                      y={18}
                      width={30}
                      height={117}
                      rx={6}
                      className="fill-slate-100 dark:fill-slate-800"
                    />
                    <rect
                      x={x}
                      y={y}
                      width={30}
                      height={h}
                      rx={6}
                      className="fill-blue-600 dark:fill-blue-500"
                    />
                    <text
                      x={x + 15}
                      y={156}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 text-[10px] font-semibold"
                    >
                      {bar.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Solved Questions & Recent Quiz Attempts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
            Recently Solved Questions
          </h2>
          {solvedHistory.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              No solved questions saved yet. Ask an equation in the 3D Solver to build your study log.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {solvedHistory.slice(0, 6).map((item) => (
                <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {item.title}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="capitalize">{item.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono truncate max-w-[240px]">{item.finalAnswer}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">+{item.xpEarned} XP</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLaunchInSolver(item.prompt, item.recommendedModel)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>Open 3D</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
            Quiz Results Log
          </h2>
          {quizHistory.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              Complete a gamified quiz to record your combo streaks and accuracy.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {quizHistory.slice(0, 6).map((q) => (
                <div key={q.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {q.topic}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="capitalize">{q.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Max {q.maxCombo}x combo</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="inline-flex items-center gap-1 text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {q.score}/{q.totalQuestions}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      +{q.xpEarned} XP
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
