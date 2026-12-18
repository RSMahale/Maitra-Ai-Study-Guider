import React, { useState } from 'react';
import { CheckCircle2, Circle, Clock, Loader2, Play, Trash2 } from 'lucide-react';
import type {
  Model3DType,
  StudyLevel,
  StudyPathRecord,
  SubjectId,
} from '../types';

interface StudyPathsViewProps {
  paths: StudyPathRecord[];
  onCreatePath: (input: {
    subject: SubjectId;
    level: StudyLevel;
    goal: string;
  }) => Promise<void>;
  onToggleMilestone: (pathId: string, milestoneId: string) => Promise<void>;
  onDeletePath: (pathId: string) => Promise<void>;
  onLaunchMilestoneIn3D: (sampleQuestion: string, model: Model3DType) => void;
  creating: boolean;
  createError: string | null;
}

const STARTER_PATHS: StudyPathRecord[] = [
  {
    id: 'starter-calculus-3d',
    ownerId: 'starter',
    title: '3D Multivariable & Tangent Plane Foundations',
    subject: 'math',
    level: 'Intermediate',
    goal: 'Visualize derivatives, gradients, and quadratic surfaces in 3D space.',
    completedMilestoneIds: [],
    milestones: [
      {
        id: 'm1',
        stageNumber: 1,
        title: 'Quadratic Roots & Parabola Curvature',
        description: 'Connect algebraic factoring to geometric intercepts and vertex extrema.',
        recommendedModel: 'calculus',
        sampleQuestion: 'Solve 2x^2 - 8x + 6 = 0 and explain the vertex of the parabola.',
        estimatedMinutes: 12,
      },
      {
        id: 'm2',
        stageNumber: 2,
        title: 'Partial Derivatives Along X and Y',
        description: 'Understand how holding one variable constant slices a 3D surface into a 2D slope.',
        recommendedModel: 'calculus',
        sampleQuestion: 'Find the partial derivatives of f(x, y) = x^2 + 3xy - y^2.',
        estimatedMinutes: 15,
      },
      {
        id: 'm3',
        stageNumber: 3,
        title: 'Tangent Planes & Normal Vectors',
        description: 'Build linear approximations of curved surfaces using surface normals.',
        recommendedModel: 'calculus',
        sampleQuestion: 'Explain how a tangent plane approximates z = sin(x)cos(y) near (0,0).',
        estimatedMinutes: 18,
      },
    ],
  },
];

export const StudyPathsView: React.FC<StudyPathsViewProps> = ({
  paths,
  onCreatePath,
  onToggleMilestone,
  onDeletePath,
  onLaunchMilestoneIn3D,
  creating,
  createError,
}) => {
  const [subject, setSubject] = useState<SubjectId>('physics');
  const [level, setLevel] = useState<StudyLevel>('Intermediate');
  const [goal, setGoal] = useState('Master Newton’s laws, inclined planes, and force vectors');
  const [starterCompleted, setStarterCompleted] = useState<string[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal.trim() || creating) return;
    await onCreatePath({ subject, level, goal: goal.trim() });
  };

  const displayPaths = paths.length > 0 ? paths : STARTER_PATHS;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Form: Personalized Study Path Builder */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
      >
        <div>
          <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
            Build Personalized Study Path
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Tell MAITRA your target subject and goal to generate a custom 5-stage interactive 3D roadmap.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
            Subject
          </label>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value as SubjectId)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100"
          >
            <option value="math">Mathematics & Calculus</option>
            <option value="physics">Physics & Mechanics</option>
            <option value="chemistry">Chemistry & Orbitals</option>
            <option value="geometry">3D Solid Geometry</option>
            <option value="astronomy">Planetary Astronomy</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
            Current Level
          </label>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(['Beginner', 'Intermediate', 'Advanced'] as StudyLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevel(lvl)}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  level === lvl
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
            Learning Goal
          </label>
          <textarea
            rows={3}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="e.g., Prepare for my kinematics and force vectors exam"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <button
          type="submit"
          disabled={creating || !goal.trim()}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
        >
          {creating && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{creating ? 'Designing Study Path...' : 'Create Study Path'}</span>
        </button>

        {createError && (
          <p className="text-xs text-red-600 dark:text-red-400">{createError}</p>
        )}
      </form>

      {/* Right Column: Active Study Paths & Interactive Milestones */}
      <div className="lg:col-span-8 space-y-6">
        {displayPaths.map((path) => {
          const isStarter = path.id === 'starter-calculus-3d';
          const completedIds = isStarter ? starterCompleted : path.completedMilestoneIds;
          const total = path.milestones.length;
          const doneCount = completedIds.filter((id) =>
            path.milestones.some((m) => m.id === id)
          ).length;
          const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

          return (
            <div
              key={path.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="capitalize font-semibold text-blue-600 dark:text-blue-400">
                      {path.subject}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{path.level}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{pct}% complete</span>
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold text-slate-950 dark:text-white">
                    {path.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{path.goal}</p>
                </div>

                {!isStarter && (
                  <button
                    type="button"
                    onClick={() => onDeletePath(path.id)}
                    title="Delete study path"
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="mt-4 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="mt-6 space-y-3">
                {path.milestones.map((m) => {
                  const isDone = completedIds.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-4 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        isDone
                          ? 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (isStarter) {
                              setStarterCompleted((prev) =>
                                prev.includes(m.id) ? prev.filter((x) => x !== m.id) : [...prev, m.id]
                              );
                            } else {
                              onToggleMilestone(path.id, m.id);
                            }
                          }}
                          className="mt-0.5 text-slate-400 hover:text-emerald-600 transition-colors cursor-pointer shrink-0"
                          aria-label={isDone ? 'Mark milestone incomplete' : 'Mark milestone complete'}
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                              {m.stageNumber}. {m.title}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              <Clock className="w-3 h-3" />
                              {m.estimatedMinutes} min
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {m.description}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onLaunchMilestoneIn3D(m.sampleQuestion, m.recommendedModel)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Launch 3D Lesson</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
