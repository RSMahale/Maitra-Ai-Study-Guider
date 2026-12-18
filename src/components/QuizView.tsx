import React, { useState } from 'react';
import {
  Award,
  Box,
  CheckCircle2,
  Flame,
  Loader2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { Model3DType, QuizQuestion, SubjectId } from '../types';

interface QuizViewProps {
  onCompleteQuiz: (result: {
    topic: string;
    subject: SubjectId;
    score: number;
    totalQuestions: number;
    maxCombo: number;
    xpEarned: number;
  }) => Promise<void>;
  onVisualizeModel: (model: Model3DType, prompt: string) => void;
}

const PRESET_QUIZZES: Array<{
  topic: string;
  subject: SubjectId;
  description: string;
  questions: QuizQuestion[];
}> = [
  {
    topic: 'Calculus & 3D Surfaces',
    subject: 'math',
    description: 'Gradients, tangent planes, and quadratic extrema.',
    questions: [
      {
        id: 'c1',
        question: 'What does the gradient vector ∇f(x, y) point toward on a 3D surface?',
        options: [
          'The direction of steepest ascent',
          'The horizontal asymptote',
          'Always parallel to the x-axis',
          'The point of zero curvature',
        ],
        correctIndex: 0,
        explanation: 'The gradient vector combines partial derivatives to point directly uphill in the steepest direction.',
        recommendedModel: 'calculus',
      },
      {
        id: 'c2',
        question: 'For the quadratic equation 2x² - 8x + 6 = 0, what are the roots?',
        options: ['x = 1 and x = 3', 'x = -1 and x = -3', 'x = 2 and x = 4', 'x = 0 and x = 4'],
        correctIndex: 0,
        explanation: 'Factoring out 2 gives 2(x - 1)(x - 3) = 0, so x = 1 and x = 3.',
        recommendedModel: 'calculus',
      },
      {
        id: 'c3',
        question: 'At a local maximum or minimum of a smooth surface z = f(x, y), what is true of the tangent plane?',
        options: [
          'It is horizontal (zero slope)',
          'It is vertical',
          'It disappears',
          'Its normal vector has zero z-component',
        ],
        correctIndex: 0,
        explanation: 'Both partial derivatives ∂z/∂x and ∂z/∂y equal zero at smooth extrema, making the tangent plane flat.',
        recommendedModel: 'calculus',
      },
      {
        id: 'c4',
        question: 'What is the derivative of f(x) = 3x² + 5x - 7?',
        options: ['6x + 5', '3x + 5', '6x² + 5', '6x - 7'],
        correctIndex: 0,
        explanation: 'Applying the power rule gives 2·3x + 5 = 6x + 5.',
        recommendedModel: 'calculus',
      },
    ],
  },
  {
    topic: 'Newtonian Forces & Inclines',
    subject: 'physics',
    description: 'Normal force, friction, and gravity components.',
    questions: [
      {
        id: 'p1',
        question: 'On a frictionless ramp tilted at angle θ, which component of gravity accelerates the block down the slope?',
        options: ['mg sin θ', 'mg cos θ', 'mg tan θ', 'mg'],
        correctIndex: 0,
        explanation: 'Resolving weight mg parallel to the inclined surface yields mg sin θ.',
        recommendedModel: 'physics',
      },
      {
        id: 'p2',
        question: 'As the ramp angle θ increases from 15° to 45°, what happens to the Normal Force N = mg cos θ?',
        options: ['It decreases', 'It increases', 'It stays constant', 'It becomes negative'],
        correctIndex: 0,
        explanation: 'Because cos θ decreases as θ increases from 0° to 90°, the normal force decreases.',
        recommendedModel: 'physics',
      },
      {
        id: 'p3',
        question: 'In which direction does kinetic friction always act?',
        options: [
          'Opposite to the velocity along the surface',
          'Straight downward toward Earth',
          'Perpendicular to the ramp',
          'In the same direction as net acceleration',
        ],
        correctIndex: 0,
        explanation: 'Kinetic friction opposes relative sliding motion parallel to the contact plane.',
        recommendedModel: 'physics',
      },
      {
        id: 'p4',
        question: 'A 4 kg mass experiences a net force of 12 N. What is its acceleration?',
        options: ['3 m/s²', '48 m/s²', '0.33 m/s²', '8 m/s²'],
        correctIndex: 0,
        explanation: 'By Newton’s second law, a = F / m = 12 / 4 = 3 m/s².',
        recommendedModel: 'physics',
      },
    ],
  },
  {
    topic: 'Atomic Orbitals & Solids',
    subject: 'chemistry',
    description: 'Bohr shells, valence electrons, and 3D geometry.',
    questions: [
      {
        id: 'ch1',
        question: 'Which particles reside inside the dense central nucleus of an atom?',
        options: [
          'Protons and neutrons',
          'Electrons and protons',
          'Only neutrons',
          'Electrons and photons',
        ],
        correctIndex: 0,
        explanation: 'Protons (+1) and neutral neutrons form the nucleus, while electrons occupy surrounding orbitals.',
        recommendedModel: 'chemistry',
      },
      {
        id: 'ch2',
        question: 'What is the maximum number of electrons in the n=2 (L) shell?',
        options: ['8 electrons', '2 electrons', '18 electrons', '32 electrons'],
        correctIndex: 0,
        explanation: 'Using 2n², for n=2 the capacity is 2(2)² = 8 electrons.',
        recommendedModel: 'chemistry',
      },
      {
        id: 'ch3',
        question: 'If a sphere is inscribed inside a cube of side length s = 4, what is the sphere’s radius r?',
        options: ['r = 2', 'r = 4', 'r = 1', 'r = 2√2'],
        correctIndex: 0,
        explanation: 'The diameter equals the cube side length s, so r = s / 2 = 2.',
        recommendedModel: 'geometry',
      },
      {
        id: 'ch4',
        question: 'According to Kepler’s Third Law, if a planet orbits closer to its star, its orbital period is:',
        options: ['Shorter', 'Longer', 'Unchanged', 'Infinite'],
        correctIndex: 0,
        explanation: 'Since T² ∝ a³, a smaller orbital radius a gives a shorter orbital period T.',
        recommendedModel: 'astronomy',
      },
    ],
  },
];

export const QuizView: React.FC<QuizViewProps> = ({ onCompleteQuiz, onVisualizeModel }) => {
  const [selectedTopic, setSelectedTopic] = useState(PRESET_QUIZZES[0].topic);
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>(PRESET_QUIZZES[0].subject);
  const [questions, setQuestions] = useState<QuizQuestion[]>(PRESET_QUIZZES[0].questions);

  const [customTopic, setCustomTopic] = useState('');
  const [customSubject, setCustomSubject] = useState<SubjectId>('math');
  const [customDifficulty, setCustomDifficulty] = useState('Intermediate');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [earnedXp, setEarnedXp] = useState(0);
  const [finished, setFinished] = useState(false);

  const startQuiz = (topic: string, subject: SubjectId, qList: QuizQuestion[]) => {
    setSelectedTopic(topic);
    setSelectedSubject(subject);
    setQuestions(qList);
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setEarnedXp(0);
    setFinished(false);
    setGenError(null);
  };

  const handleGenerateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTopic.trim() || generating) return;
    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: customTopic.trim(),
          subject: customSubject,
          difficulty: customDifficulty,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate quiz.');
      }
      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error('Quiz generator returned empty questions.');
      }
      startQuiz(customTopic.trim(), customSubject, data.questions);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate quiz.');
    } finally {
      setGenerating(false);
    }
  };

  const currentQ = questions[currentIndex];

  const handleSelectOption = (idx: number) => {
    if (selectedOption !== null || !currentQ) return;
    setSelectedOption(idx);
    const isCorrect = idx === currentQ.correctIndex;
    if (isCorrect) {
      const nextCombo = combo + 1;
      const multiplier = Math.min(3, nextCombo);
      setScore((s) => s + 1);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setEarnedXp((xp) => xp + 25 * multiplier);
    } else {
      setCombo(0);
    }
  };

  const handleNext = async () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
    } else {
      setFinished(true);
      await onCompleteQuiz({
        topic: selectedTopic,
        subject: selectedSubject,
        score,
        totalQuestions: questions.length,
        maxCombo,
        xpEarned: earnedXp + 20,
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Sidebar: Preset Decks & Custom AI Quiz Builder */}
      <div className="lg:col-span-4 space-y-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
            Quiz Challenges
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Build answer streaks up to 3x XP multiplier
          </p>

          <div className="mt-4 space-y-2.5">
            {PRESET_QUIZZES.map((preset) => {
              const active = selectedTopic === preset.topic && !finished;
              return (
                <button
                  key={preset.topic}
                  type="button"
                  onClick={() => startQuiz(preset.topic, preset.subject, preset.questions)}
                  className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 dark:border-blue-500'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{preset.topic}</p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {preset.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={handleGenerateCustom}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
        >
          <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
            Create Custom Topic Quiz
          </h3>
          <input
            type="text"
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            placeholder="e.g., Quadratic Formula, Chemical Bonds"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />

          <div className="grid grid-cols-2 gap-2">
            <select
              value={customSubject}
              onChange={(e) => setCustomSubject(e.target.value as SubjectId)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              <option value="math">Mathematics</option>
              <option value="physics">Physics</option>
              <option value="chemistry">Chemistry</option>
              <option value="geometry">Geometry</option>
              <option value="astronomy">Astronomy</option>
            </select>

            <select
              value={customDifficulty}
              onChange={(e) => setCustomDifficulty(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={generating || !customTopic.trim()}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            {generating && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{generating ? 'Generating 5 Questions...' : 'Generate Quiz'}</span>
          </button>

          {genError && (
            <p className="text-xs text-red-600 dark:text-red-400">{genError}</p>
          )}
        </form>
      </div>

      {/* Main Quiz Stage */}
      <div className="lg:col-span-8">
        {finished ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Award className="w-7 h-7" />
            </div>
            <h2 className="mt-4 font-display text-3xl font-extrabold text-slate-950 dark:text-white">
              Quiz Complete
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{selectedTopic}</p>

            <div className="mt-6 grid grid-cols-3 gap-4 max-w-md mx-auto">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">Score</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-slate-950 dark:text-white tabular-nums">
                  {score}/{questions.length}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">Max Combo</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-orange-600 dark:text-orange-400 tabular-nums">
                  {maxCombo}x
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">XP Earned</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-blue-600 dark:text-blue-400 tabular-nums">
                  +{earnedXp + 20}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => startQuiz(selectedTopic, selectedSubject, questions)}
              className="mt-7 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>
          </div>
        ) : currentQ ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                <span>
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedTopic}</span>
              </div>

              <div className="flex items-center gap-4 text-xs font-bold tabular-nums">
                <span className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400">
                  <Flame className="w-4 h-4" />
                  <span>{Math.min(3, Math.max(1, combo))}x Multiplier</span>
                </span>
                <span className="text-blue-600 dark:text-blue-400">{earnedXp} XP</span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
              />
            </div>

            <h3 className="mt-6 font-display text-xl sm:text-2xl font-bold text-slate-950 dark:text-white leading-snug text-balance">
              {currentQ.question}
            </h3>

            <div className="mt-6 space-y-3">
              {currentQ.options.map((option, idx) => {
                const isChosen = selectedOption === idx;
                const isRight = idx === currentQ.correctIndex;
                let stateClass =
                  'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-800 dark:text-slate-100';

                if (selectedOption !== null) {
                  if (isRight) {
                    stateClass =
                      'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100';
                  } else if (isChosen) {
                    stateClass =
                      'border-red-600 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-100';
                  } else {
                    stateClass =
                      'border-slate-200 dark:border-slate-800 opacity-60 text-slate-500 dark:text-slate-400';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={selectedOption !== null}
                    onClick={() => handleSelectOption(idx)}
                    className={`w-full text-left rounded-xl border px-4 py-3.5 text-sm font-medium transition-colors flex items-center justify-between gap-3 cursor-pointer ${stateClass}`}
                  >
                    <span>{option}</span>
                    {selectedOption !== null && isRight && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Correct</span>
                      </span>
                    )}
                    {selectedOption !== null && isChosen && !isRight && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 dark:text-red-300 shrink-0">
                        <XCircle className="w-4 h-4" />
                        <span>Incorrect</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="mt-6 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-4">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {selectedOption === currentQ.correctIndex ? 'Correct Answer' : 'Explanation'}
                </p>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {currentQ.explanation}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onVisualizeModel(currentQ.recommendedModel, currentQ.question)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>Explore Concept in 3D</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    {currentIndex + 1 < questions.length ? 'Next Question' : 'Finish Quiz'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
