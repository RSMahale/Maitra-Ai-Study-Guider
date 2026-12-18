import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  MessageSquare,
  Send,
} from 'lucide-react';
import type { Model3DType, SolvedSolution } from '../types';
import { Maitra3DViewport } from './Maitra3DViewport';

interface SolverWorkspaceProps {
  activeModel: Model3DType;
  onChangeModel: (model: Model3DType) => void;
  solution: SolvedSolution | null;
  onSolveQuestion: (prompt: string) => Promise<void>;
  solving: boolean;
  solveError: string | null;
  isDark: boolean;
  onOpenTutorWithPrompt: (contextPrompt: string) => void;
}

const SAMPLE_QUESTIONS: Array<{ label: string; prompt: string }> = [
  {
    label: 'Calculus Saddle & Tangent',
    prompt: 'Explain partial derivatives and tangent planes for z = sin(x)cos(y) at an arbitrary point.',
  },
  {
    label: 'Inclined Plane Forces',
    prompt: 'A 5 kg block rests on a 30 degree inclined plane with friction coefficient 0.2. Find its net acceleration.',
  },
  {
    label: 'Bohr Atomic Orbitals',
    prompt: 'How do electrons jump between K, L, and M energy shells in the Bohr atomic model?',
  },
  {
    label: 'Inscribed Cube & Sphere',
    prompt: 'A sphere is inscribed inside a cube of side length 6 cm. Find the volume of the cube outside the sphere.',
  },
];

export const SolverWorkspace: React.FC<SolverWorkspaceProps> = ({
  activeModel,
  onChangeModel,
  solution,
  onSolveQuestion,
  solving,
  solveError,
  isDark,
  onOpenTutorWithPrompt,
}) => {
  const [questionInput, setQuestionInput] = useState(
    solution?.prompt || 'A 5 kg block rests on a 30 degree inclined plane with friction coefficient 0.2. Find its net acceleration.'
  );
  const [paramA, setParamA] = useState(1.0);
  const [paramB, setParamB] = useState(1.0);
  const [explode, setExplode] = useState(0);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (solution) {
      setQuestionInput(solution.prompt);
      setParamA(Math.min(2.0, Math.max(0.3, solution.visualConfig?.paramA ?? 1.0)));
      setParamB(Math.min(2.0, Math.max(0.2, solution.visualConfig?.paramB ?? 1.0)));
      setExplode(Math.min(1.0, Math.max(0, solution.visualConfig?.explode ?? 0)));
      setActiveStep(0);
    }
  }, [solution]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionInput.trim() || solving) return;
    await onSolveQuestion(questionInput.trim());
  };

  const steps = solution?.steps || [];
  const currentStep = steps[activeStep];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left Zone: Interactive 3D Stage (~62%) */}
      <div className="lg:col-span-7 xl:col-span-8 min-h-[480px] lg:min-h-[650px]">
        <Maitra3DViewport
          modelType={activeModel}
          onSelectModel={onChangeModel}
          paramA={paramA}
          paramB={paramB}
          explode={explode}
          activeStep={activeStep}
          onChangeParamA={setParamA}
          onChangeParamB={setParamB}
          onChangeExplode={setExplode}
          isDark={isDark}
          caption={
            currentStep
              ? `Step ${currentStep.stepNumber}: ${currentStep.visualFocus}`
              : solution?.visualConfig?.caption || 'Click any 3D component to inspect its scientific role.'
          }
        />
      </div>

      {/* Right Zone: Question Input & Step-by-Step Solution Deck (~38%) */}
      <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-5">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              Ask Any Question or Equation
            </h2>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              3D Visual Solver
            </span>
          </div>

          <textarea
            rows={3}
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            placeholder="e.g., Solve 2x^2 - 8x + 6 = 0, or explain Kepler's second law..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={solving || !questionInput.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {solving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>{solving ? 'Solving in 3D...' : 'Solve & Animate'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenTutorWithPrompt(questionInput)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Ask Chatbot</span>
            </button>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Try a sample problem:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_QUESTIONS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    setQuestionInput(sample.prompt);
                    onSolveQuestion(sample.prompt);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          {solveError && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300"
            >
              {solveError}
            </div>
          )}
        </form>

        {/* Solution Breakdown Card */}
        {solution ? (
          <div className="flex-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="capitalize font-semibold text-blue-600 dark:text-blue-400">
                    {solution.subject}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">+{solution.xpEarned} XP</span>
                </div>
                <h3 className="mt-1 font-display text-lg font-bold text-slate-950 dark:text-white leading-snug">
                  {solution.title}
                </h3>
              </div>
            </div>

            {/* Final Answer Box */}
            <div className="mt-4 rounded-xl bg-slate-100 dark:bg-slate-800/80 p-3.5">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Final Answer
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-slate-950 dark:text-white break-words">
                {solution.finalAnswer}
              </p>
            </div>

            {/* Step-by-Step Interactive Walkthrough */}
            {steps.length > 0 && (
              <div className="mt-4 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                    Step {activeStep + 1} of {steps.length}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={activeStep === 0}
                      onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      aria-label="Previous step"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={activeStep >= steps.length - 1}
                      onClick={() => setActiveStep((s) => Math.min(steps.length - 1, s + 1))}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      aria-label="Next step"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {steps.map((step, idx) => {
                    const isActive = idx === activeStep;
                    return (
                      <button
                        key={step.stepNumber}
                        type="button"
                        onClick={() => setActiveStep(idx)}
                        className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                          isActive
                            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 dark:border-blue-500'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {step.stepNumber}. {step.title}
                          </span>
                        </div>
                        {step.formula && (
                          <p className="mt-1.5 font-mono text-xs text-blue-700 dark:text-blue-300 bg-white/80 dark:bg-slate-950/60 rounded px-2 py-1">
                            {step.formula}
                          </p>
                        )}
                        {isActive && (
                          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {step.explanation}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong className="text-slate-900 dark:text-white">Key Takeaway:</strong>{' '}
              {solution.keyTakeaway}
            </p>
          </div>
        ) : (
          <div className="flex-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-center text-center">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Ready to Solve in 3D
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Enter any math equation, physics mechanics problem, chemistry concept, or geometry question above—or pick a sample problem to watch MAITRA animate the solution.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
