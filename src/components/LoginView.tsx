import React, { useState } from 'react';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import type { Model3DType } from '../types';
import { Maitra3DViewport } from './Maitra3DViewport';

interface LoginViewProps {
  onGoogleLogin: () => Promise<void>;
  onExploreDemo: () => void;
  authLoading: boolean;
  authError: string | null;
  isDark: boolean;
  onToggleTheme: () => void;
}

const PREVIEW_MODELS: Array<{ id: Model3DType; label: string }> = [
  { id: 'calculus', label: 'Calculus Surface' },
  { id: 'chemistry', label: 'Bohr Atom' },
  { id: 'physics', label: 'Force Vectors' },
  { id: 'geometry', label: 'Solid Geometry' },
  { id: 'astronomy', label: 'Planetary Orbits' },
];

export const LoginView: React.FC<LoginViewProps> = ({
  onGoogleLogin,
  onExploreDemo,
  authLoading,
  authError,
  isDark,
  onToggleTheme,
}) => {
  const [previewModel, setPreviewModel] = useState<Model3DType>('geometry');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <div className="max-w-7xl w-full mx-auto px-6 py-5 flex items-center justify-between gap-8">
        <span className="font-display text-3xl sm:text-4xl font-black tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0">
          MAITRA
        </span>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Column: Big Bold MAITRA Identity & Student Sign-In */}
        <div className="lg:col-span-5 flex flex-col justify-center">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-10 shadow-sm">
            <h1 className="font-display text-5xl sm:text-6xl font-black tracking-tight text-slate-950 dark:text-white leading-none">
              MAITRA
            </h1>
            <p className="mt-4 font-display text-xl sm:text-2xl font-bold text-slate-800 dark:text-slate-100 text-balance leading-snug">
              Solve equations and master STEM concepts with interactive 3D models.
            </p>
            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Sign in to save every solved equation, track your mastery across subjects, earn quiz combo XP, and follow personalized study paths with your AI tutor.
            </p>

            {authError && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300"
              >
                {authError}
              </div>
            )}

            <div className="mt-7 flex flex-col gap-3">
              <button
                type="button"
                onClick={onGoogleLogin}
                disabled={authLoading}
                className="w-full inline-flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold transition-colors whitespace-nowrap cursor-pointer shadow-xs"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                <span>{authLoading ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>

              <button
                type="button"
                onClick={onExploreDemo}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Explore 3D Solver First</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-7 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>5 Interactive 3D Labs</span>
              <span aria-hidden="true">·</span>
              <span>Step-by-Step Solver</span>
              <span aria-hidden="true">·</span>
              <span>Gamified Quizzes</span>
              <span aria-hidden="true">·</span>
              <span>AI Study Tutor</span>
            </div>
          </div>
        </div>

        {/* Right Column: Live Interactive 3D Showcase */}
        <div className="lg:col-span-7 flex flex-col gap-3 min-h-[440px] lg:min-h-[580px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              {PREVIEW_MODELS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPreviewModel(m.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    previewModel === m.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Drag to orbit · Scroll to zoom
            </span>
          </div>

          <div className="flex-1 min-h-[400px]">
            <Maitra3DViewport
              modelType={previewModel}
              paramA={1.0}
              paramB={1.0}
              explode={0}
              activeStep={0}
              isDark={isDark}
              compact
            />
          </div>
        </div>
      </main>
    </div>
  );
};
