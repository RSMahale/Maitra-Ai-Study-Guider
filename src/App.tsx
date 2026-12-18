import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { MessageSquare, Moon, Sun } from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  createStudyPathRecord,
  deleteStudyPathRecord,
  ensureUserProfile,
  fetchChatMessages,
  fetchQuizAttempts,
  fetchSolvedQuestions,
  fetchStudyPaths,
  saveChatMessage,
  saveQuizAttempt,
  saveSolvedQuestion,
  toggleStudyMilestone,
} from './lib/firestoreService';
import type {
  AppView,
  ChatMessageRecord,
  Model3DType,
  QuizAttemptRecord,
  SolvedQuestionRecord,
  SolvedSolution,
  StudyLevel,
  StudyPathRecord,
  SubjectId,
  UserProfile,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { SolverWorkspace } from './components/SolverWorkspace';
import { DashboardView } from './components/DashboardView';
import { StudyPathsView } from './components/StudyPathsView';
import { QuizView } from './components/QuizView';
import { TutorChatView } from './components/TutorChatView';

const INITIAL_SOLUTION: SolvedSolution = {
  prompt: 'A 5 kg block rests on a 30 degree inclined plane with friction coefficient 0.2. Find its net acceleration.',
  title: 'Net Acceleration on an Inclined Plane',
  subject: 'physics',
  recommendedModel: 'physics',
  finalAnswer: 'a ≈ 3.20 m/s² down the incline',
  keyTakeaway: 'Subtract opposing kinetic friction (μmg cos θ) from the parallel gravity pull (mg sin θ), then divide by mass m.',
  xpEarned: 35,
  visualConfig: {
    paramA: 1.0,
    paramB: 0.6,
    explode: 0,
    highlightPart: 'Parallel Gravity (mg sin θ)',
    caption: 'Gravity splits into perpendicular normal force N and down-slope pull mg sin θ.',
  },
  steps: [
    {
      stepNumber: 1,
      title: 'Resolve Gravitational Weight',
      formula: 'F_parallel = m · g · sin(30°) = 5 · 9.8 · 0.5 = 24.5 N',
      explanation: 'Split weight mg along the ramp axis using sin(θ).',
      visualFocus: 'Parallel Gravity (mg sin θ) pulls the block down the slope.',
    },
    {
      stepNumber: 2,
      title: 'Compute Normal & Friction Forces',
      formula: 'N = 5 · 9.8 · cos(30°) ≈ 42.44 N,  f = 0.2 · 42.44 ≈ 8.49 N',
      explanation: 'Normal force balances perpendicular weight; friction opposes downward motion.',
      visualFocus: 'Normal Force (N) and Friction Force (f) balance perpendicular & opposing axes.',
    },
    {
      stepNumber: 3,
      title: 'Apply Newton’s Second Law',
      formula: 'a = (24.5 - 8.49) / 5 ≈ 3.20 m/s²',
      explanation: 'Divide net force along the ramp by mass m = 5 kg.',
      visualFocus: 'Test mass accelerates smoothly down the calibrated incline.',
    },
  ],
};

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  const [activeView, setActiveView] = useState<AppView>('solver');
  const [activeModel, setActiveModel] = useState<Model3DType>('physics');
  const [solution, setSolution] = useState<SolvedSolution | null>(INITIAL_SOLUTION);
  const [solving, setSolving] = useState(false);
  const [solveError, setSolveError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [solvedHistory, setSolvedHistory] = useState<SolvedQuestionRecord[]>([]);
  const [quizHistory, setQuizHistory] = useState<QuizAttemptRecord[]>([]);
  const [studyPaths, setStudyPaths] = useState<StudyPathRecord[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessageRecord[]>([]);

  const [creatingPath, setCreatingPath] = useState(false);
  const [pathError, setPathError] = useState<string | null>(null);

  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [tutorDrawerOpen, setTutorDrawerOpen] = useState(false);
  const [tutorDraft, setTutorDraft] = useState('');

  // Sync Dark / Light mode class on <html>
  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('maitra-theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('maitra-theme', 'light');
      }
      return next;
    });
  };

  // Auth listener & Firestore hydration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (firebaseUser) {
        setDemoMode(false);
        try {
          const [prof, solved, quizzes, paths, chats] = await Promise.all([
            ensureUserProfile(firebaseUser),
            fetchSolvedQuestions(firebaseUser.uid),
            fetchQuizAttempts(firebaseUser.uid),
            fetchStudyPaths(firebaseUser.uid),
            fetchChatMessages(firebaseUser.uid),
          ]);
          setProfile(prof);
          setSolvedHistory(solved);
          setQuizHistory(quizzes);
          setStudyPaths(paths);
          setChatMessages(chats);
        } catch (err) {
          console.error('Failed loading user data:', err);
        }
      } else {
        setProfile(null);
        setSolvedHistory([]);
        setQuizHistory([]);
        setStudyPaths([]);
        setChatMessages([]);
      }
    });
    return unsubscribe;
  }, []);

  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.';
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setDemoMode(false);
    setActiveView('solver');
  };

  const handleSolveQuestion = async (prompt: string) => {
    setSolving(true);
    setSolveError(null);
    try {
      const res = await fetch('/api/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not solve this problem.');
      }
      const nextSolution = data as SolvedSolution;
      setSolution(nextSolution);
      if (nextSolution.recommendedModel) {
        setActiveModel(nextSolution.recommendedModel);
      }

      if (user) {
        const saved = await saveSolvedQuestion(user.uid, nextSolution);
        setSolvedHistory((prev) => [saved, ...prev]);
        const freshProfile = await ensureUserProfile(user);
        setProfile(freshProfile);
      }
    } catch (err) {
      setSolveError(err instanceof Error ? err.message : 'Unable to solve equation.');
    } finally {
      setSolving(false);
    }
  };

  const handleCompleteQuiz = async (result: {
    topic: string;
    subject: SubjectId;
    score: number;
    totalQuestions: number;
    maxCombo: number;
    xpEarned: number;
  }) => {
    if (!user) return;
    const saved = await saveQuizAttempt(user.uid, result);
    setQuizHistory((prev) => [saved, ...prev]);
    const freshProfile = await ensureUserProfile(user);
    setProfile(freshProfile);
  };

  const handleCreateStudyPath = async (input: {
    subject: SubjectId;
    level: StudyLevel;
    goal: string;
  }) => {
    setCreatingPath(true);
    setPathError(null);
    try {
      const res = await fetch('/api/study-path', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate study path.');
      }

      if (user) {
        const saved = await createStudyPathRecord(user.uid, {
          title: data.title || `${input.subject} Study Path`,
          subject: input.subject,
          level: input.level,
          goal: input.goal,
          milestones: data.milestones || [],
        });
        setStudyPaths((prev) => [saved, ...prev]);
      } else {
        const localPath: StudyPathRecord = {
          id: `local-${Date.now()}`,
          ownerId: 'demo',
          title: data.title || `${input.subject} Study Path`,
          subject: input.subject,
          level: input.level,
          goal: input.goal,
          milestones: data.milestones || [],
          completedMilestoneIds: [],
        };
        setStudyPaths((prev) => [localPath, ...prev]);
      }
    } catch (err) {
      setPathError(err instanceof Error ? err.message : 'Unable to create study path.');
    } finally {
      setCreatingPath(false);
    }
  };

  const handleToggleMilestone = async (pathId: string, milestoneId: string) => {
    const target = studyPaths.find((p) => p.id === pathId);
    if (!target) return;
    const exists = target.completedMilestoneIds.includes(milestoneId);
    const nextIds = exists
      ? target.completedMilestoneIds.filter((id) => id !== milestoneId)
      : [...target.completedMilestoneIds, milestoneId];

    setStudyPaths((prev) =>
      prev.map((p) => (p.id === pathId ? { ...p, completedMilestoneIds: nextIds } : p))
    );

    if (user && !pathId.startsWith('local-')) {
      await toggleStudyMilestone(user.uid, pathId, nextIds);
    }
  };

  const handleDeletePath = async (pathId: string) => {
    setStudyPaths((prev) => prev.filter((p) => p.id !== pathId));
    if (user && !pathId.startsWith('local-')) {
      await deleteStudyPathRecord(user.uid, pathId);
    }
  };

  const handleSendChat = async (message: string) => {
    setChatSending(true);
    setChatError(null);

    const optimisticUserMsg: ChatMessageRecord = {
      id: `u-${Date.now()}`,
      ownerId: user?.uid || 'demo',
      role: 'user',
      content: message,
      recommendedModel: '',
    };
    setChatMessages((prev) => [...prev, optimisticUserMsg]);

    if (user) {
      saveChatMessage(user.uid, {
        role: 'user',
        content: message,
        recommendedModel: '',
      }).catch(console.error);
    }

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          activeModel,
          history: chatMessages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Chat response failed.');
      }

      const assistantMsg: ChatMessageRecord = {
        id: `a-${Date.now()}`,
        ownerId: user?.uid || 'demo',
        role: 'assistant',
        content: data.reply || 'Let us explore that step by step.',
        recommendedModel: data.recommendedModel || '',
        suggestedQuestion: data.suggestedQuestion || '',
      };
      setChatMessages((prev) => [...prev, assistantMsg]);

      if (user) {
        await saveChatMessage(user.uid, {
          role: 'assistant',
          content: assistantMsg.content,
          recommendedModel: assistantMsg.recommendedModel,
        });
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setChatSending(false);
    }
  };

  const handleVisualizeFromAnywhere = (model: Model3DType, prompt: string) => {
    setActiveModel(model);
    setActiveView('solver');
    setTutorDrawerOpen(false);
    handleSolveQuestion(prompt);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <p className="font-display text-4xl font-black tracking-tight text-slate-950 dark:text-white">
            MAITRA
          </p>
          <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            Loading 3D learning studio...
          </p>
        </div>
      </div>
    );
  }

  // Show Login Page if not signed in and not exploring demo mode
  if (!user && !demoMode) {
    return (
      <LoginView
        onGoogleLogin={handleGoogleLogin}
        onExploreDemo={() => setDemoMode(true)}
        authLoading={authLoading}
        authError={authError}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />
    );
  }

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'solver', label: '3D Solver' },
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'paths', label: 'Study Paths' },
    { id: 'quizzes', label: 'Quizzes' },
    { id: 'tutor', label: 'Tutor Chat' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single big & bold wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('solver')}
            className="font-display text-2xl sm:text-3xl font-black tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            MAITRA
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7">
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`py-1 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                      : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setDemoMode(false)}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Workspace Sub-Toolbar (Theme Toggle, Student Stats, Mobile Nav, Quick Chatbot Trigger) */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/50">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
          {/* Mobile Navigation Switcher */}
          <div className="flex md:hidden items-center gap-1 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === item.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            <span className="font-semibold text-slate-900 dark:text-white">
              {user ? profile?.displayName || user.displayName || 'Student' : 'Demo Workspace'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{profile?.xp ?? 0} XP</span>
            <span aria-hidden="true">·</span>
            <span>{profile?.streakDays ?? 1} Day Streak</span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>

            {activeView !== 'tutor' && (
              <button
                type="button"
                onClick={() => setTutorDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Study Chatbot</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1">
        {activeView === 'solver' && (
          <SolverWorkspace
            activeModel={activeModel}
            onChangeModel={setActiveModel}
            solution={solution}
            onSolveQuestion={handleSolveQuestion}
            solving={solving}
            solveError={solveError}
            isDark={isDark}
            onOpenTutorWithPrompt={(prompt) => {
              setTutorDraft(`Help me understand this problem: ${prompt}`);
              setTutorDrawerOpen(true);
            }}
          />
        )}

        {activeView === 'dashboard' && (
          <DashboardView
            profile={profile}
            solvedHistory={solvedHistory}
            quizHistory={quizHistory}
            studyPaths={studyPaths}
            isSignedIn={Boolean(user)}
            onGoogleLogin={handleGoogleLogin}
            onLaunchInSolver={(prompt, model) => handleVisualizeFromAnywhere(model, prompt)}
            onNavigateQuizzes={() => setActiveView('quizzes')}
            onNavigatePaths={() => setActiveView('paths')}
          />
        )}

        {activeView === 'paths' && (
          <StudyPathsView
            paths={studyPaths}
            onCreatePath={handleCreateStudyPath}
            onToggleMilestone={handleToggleMilestone}
            onDeletePath={handleDeletePath}
            onLaunchMilestoneIn3D={(q, model) => handleVisualizeFromAnywhere(model, q)}
            creating={creatingPath}
            createError={pathError}
          />
        )}

        {activeView === 'quizzes' && (
          <QuizView
            onCompleteQuiz={handleCompleteQuiz}
            onVisualizeModel={(model, prompt) => handleVisualizeFromAnywhere(model, prompt)}
          />
        )}

        {activeView === 'tutor' && (
          <TutorChatView
            messages={chatMessages}
            onSendMessage={handleSendChat}
            sending={chatSending}
            chatError={chatError}
            onVisualizeIn3D={handleVisualizeFromAnywhere}
            initialDraft={tutorDraft}
          />
        )}
      </main>

      {/* Slide-over Chatbot Drawer */}
      {tutorDrawerOpen && activeView !== 'tutor' && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40">
          <div className="w-full max-w-md h-full border-l border-slate-200 dark:border-slate-800 shadow-2xl">
            <TutorChatView
              messages={chatMessages}
              onSendMessage={handleSendChat}
              sending={chatSending}
              chatError={chatError}
              onVisualizeIn3D={handleVisualizeFromAnywhere}
              initialDraft={tutorDraft}
              isDrawer
              onCloseDrawer={() => setTutorDrawerOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
