import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { Check, Droplets, Flame, Leaf, Trash2 } from 'lucide-react';
import { GlowingSakuraTree } from './GlowingSakuraTree';
import {
  createDailyTask,
  removeDailyTask,
  saveDailyLog,
  updateDailyTask,
} from '../lib/dataService';
import { LIMITS, MOOD_OPTIONS } from '../types/app';
import type {
  DailyLog,
  DailyTask,
  HandleProfile,
  MoodValue,
} from '../types/app';

interface TodayFlowViewProps {
  user: User;
  dateKey: string;
  dailyLog: DailyLog | null;
  tasks: DailyTask[];
  myHandle: HandleProfile | null;
}

export function TodayFlowView({
  user,
  dateKey,
  dailyLog,
  tasks,
  myHandle,
}: TodayFlowViewProps) {
  const waterMl = dailyLog?.waterMl ?? 0;
  const waterGoalMl = dailyLog?.waterGoalMl ?? LIMITS.waterGoalDefault;
  const mood: MoodValue = dailyLog?.mood ?? '';
  const serverNote = dailyLog?.moodNote ?? '';

  const [noteDraft, setNoteDraft] = useState(serverNote);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [savingTask, setSavingTask] = useState(false);
  const [savingError, setSavingError] = useState<string | null>(null);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    setNoteDraft(serverNote);
  }, [dateKey, serverNote]);

  const glassesCount = Math.max(2, Math.min(24, Math.round(waterGoalMl / 250)));
  const waterPercent = Math.min(100, Math.round((waterMl / Math.max(500, waterGoalMl)) * 100));

  const dayTasks = useMemo(() => {
    return tasks
      .filter((task) => task.dateKey === dateKey)
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const aMs = a.createdAt ? a.createdAt.toMillis() : Date.now();
        const bMs = b.createdAt ? b.createdAt.toMillis() : Date.now();
        return aMs - bMs;
      });
  }, [tasks, dateKey]);

  const completedCount = dayTasks.filter((t) => t.completed).length;
  const totalCount = dayTasks.length;
  const taskPercent = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  const selectedMoodOption = MOOD_OPTIONS.find((item) => item.value === mood) || null;

  const persistLog = async (overrides: Partial<{ waterMl: number; waterGoalMl: number; mood: MoodValue; moodNote: string }>) => {
    setSavingError(null);
    try {
      await saveDailyLog(
        user,
        dateKey,
        {
          waterMl: overrides.waterMl ?? waterMl,
          waterGoalMl: overrides.waterGoalMl ?? waterGoalMl,
          mood: overrides.mood !== undefined ? overrides.mood : mood,
          moodNote: overrides.moodNote !== undefined ? overrides.moodNote : noteDraft,
        },
        myHandle
      );
    } catch (err) {
      setSavingError(err instanceof Error ? err.message : 'Unable to save today’s progress.');
    }
  };

  const handleWaterSelect = (ml: number) => {
    const nextMl = waterMl === ml ? Math.max(0, ml - 250) : ml;
    void persistLog({ waterMl: nextMl });
  };

  const handleGoalChange = (delta: number) => {
    const nextGoal = Math.max(500, Math.min(6000, waterGoalMl + delta));
    void persistLog({ waterGoalMl: nextGoal });
  };

  const handleMoodSelect = (nextMood: Exclude<MoodValue, ''>) => {
    void persistLog({ mood: mood === nextMood ? '' : nextMood });
  };

  const handleNoteChange = (nextText: string) => {
    const clipped = nextText.slice(0, LIMITS.moodNoteMax);
    setNoteDraft(clipped);
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
    }
    debounceRef.current = window.setTimeout(() => {
      if (clipped !== serverNote) {
        void persistLog({ moodNote: clipped });
      }
    }, 1000);
  };

  const handleNoteBlur = () => {
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    if (noteDraft !== serverNote) {
      void persistLog({ moodNote: noteDraft });
    }
  };

  const handleAddTask = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    setSavingError(null);
    setSavingTask(true);
    try {
      await createDailyTask(user.uid, {
        title: trimmed,
        dateKey,
        priority: 'medium',
      });
      setNewTaskTitle('');
    } catch (err) {
      setSavingError(err instanceof Error ? err.message : 'Unable to add task.');
    } finally {
      setSavingTask(false);
    }
  };

  const handleToggleTask = async (task: DailyTask) => {
    setSavingError(null);
    try {
      await updateDailyTask(user.uid, task.id, {
        title: task.title,
        dateKey: task.dateKey,
        completed: !task.completed,
        priority: task.priority,
      });
    } catch (err) {
      setSavingError(err instanceof Error ? err.message : 'Unable to update task.');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    setSavingError(null);
    try {
      await removeDailyTask(user.uid, taskId);
    } catch (err) {
      setSavingError(err instanceof Error ? err.message : 'Unable to delete task.');
    }
  };

  return (
    <div className="space-y-6">
      {savingError && (
        <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
          {savingError}
        </div>
      )}

      {/* Top 2-column grid: Water Intake + Mood of the Day */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Water Intake Card */}
        <section className="relative rounded-2xl bg-[#0b1120]/95 border border-slate-800 overflow-hidden p-5 sm:p-6 flex flex-col justify-between">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" aria-hidden="true" />
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
                  <Droplets className="w-4 h-4" />
                </span>
                <h2 className="text-lg font-bold text-slate-100">Water Intake</h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-blue-500/15 border border-blue-500/40 text-sky-300 text-xs font-semibold tabular-nums whitespace-nowrap">
                {(waterMl / 1000).toFixed(2)} L / {(waterGoalMl / 1000).toFixed(2)} L
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-slate-800/90 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-blue-600 transition-all duration-300"
                style={{ width: `${waterPercent}%` }}
              />
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {Array.from({ length: glassesCount }).map((_, idx) => {
                const ml = (idx + 1) * 250;
                const filled = waterMl >= ml;
                return (
                  <button
                    key={ml}
                    type="button"
                    onClick={() => handleWaterSelect(ml)}
                    className={`h-[66px] rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                      filled
                        ? 'bg-sky-500/20 border-sky-400/70 text-sky-200 shadow-[0_0_14px_rgba(56,189,248,0.22)]'
                        : 'bg-[#0f172a] border-slate-700/80 text-slate-400 hover:border-sky-500/50 hover:text-slate-200'
                    }`}
                  >
                    <Droplets className={`w-4 h-4 ${filled ? 'text-sky-300 fill-sky-400/60' : 'text-sky-400/80'}`} />
                    <span className="text-[11px] font-medium tabular-nums">{ml}ml</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-5 mt-5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-400 tabular-nums">
              {waterMl} ml / {waterGoalMl} ml ({glassesCount} × 250 ml glasses)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleGoalChange(-250)}
                disabled={waterGoalMl <= 500}
                className="px-3 py-1.5 rounded-lg bg-[#11192b] border border-slate-700 text-xs font-medium text-slate-200 hover:border-slate-500 disabled:opacity-40 cursor-pointer"
              >
                - Goal
              </button>
              <button
                type="button"
                onClick={() => handleGoalChange(250)}
                disabled={waterGoalMl >= 6000}
                className="px-3 py-1.5 rounded-lg bg-[#11192b] border border-slate-700 text-xs font-medium text-slate-200 hover:border-slate-500 disabled:opacity-40 cursor-pointer"
              >
                + Goal
              </button>
            </div>
          </div>
        </section>

        {/* Mood of the Day Card */}
        <section className="relative rounded-2xl bg-[#0b1120]/95 border border-slate-800 overflow-hidden p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-rose-500 via-orange-500 to-rose-600" aria-hidden="true" />
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                  <Flame className="w-4 h-4" />
                </span>
                <h2 className="text-lg font-bold text-slate-100">Mood of the Day</h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs font-semibold whitespace-nowrap">
                {selectedMoodOption ? `${selectedMoodOption.emoji} ${selectedMoodOption.label}` : 'Not set'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {MOOD_OPTIONS.map((option) => {
                const active = mood === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleMoodSelect(option.value)}
                    className={`h-[76px] rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      active
                        ? option.activeClass
                        : 'bg-[#0f172a] border-slate-700/80 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    <span className="text-xl leading-none" aria-hidden="true">
                      {option.emoji}
                    </span>
                    <span className="text-xs font-semibold">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <textarea
            rows={2}
            maxLength={LIMITS.moodNoteMax}
            value={noteDraft}
            onChange={(e) => handleNoteChange(e.target.value)}
            onBlur={handleNoteBlur}
            placeholder="Optional: How did today feel? Write a quick reflection..."
            aria-label="Daily mood reflection"
            className="w-full rounded-xl bg-[#0f172a] border border-slate-700/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/60 focus:border-rose-400 resize-none"
          />
        </section>
      </div>

      {/* Bottom full-width card: Daily Tasks & Glowing Tree */}
      <section className="relative rounded-2xl bg-[#0b1120]/95 border border-slate-800 overflow-hidden p-5 sm:p-6 space-y-6">
        <div className="absolute inset-x-0 top-0 h-[2px] dailyflow-gradient-bar" aria-hidden="true" />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500/20 to-emerald-500/20 border border-slate-700 flex items-center justify-center text-emerald-300">
              <Leaf className="w-4 h-4" />
            </span>
            <h2 className="text-lg font-bold text-slate-100">Daily Tasks & Glowing Tree</h2>
          </div>
          <span className="px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-200 text-xs font-semibold tabular-nums whitespace-nowrap">
            {completedCount} / {totalCount} done ({taskPercent}%)
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                maxLength={LIMITS.taskTitleMax}
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add a daily task..."
                aria-label="Add a daily task"
                className="flex-1 h-11 px-4 rounded-xl bg-[#0f172a] border border-slate-700/90 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:border-blue-400"
              />
              <button
                type="submit"
                disabled={savingTask || !newTaskTitle.trim()}
                className="h-11 px-5 rounded-xl dailyflow-gradient-btn text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                {savingTask ? 'Adding' : 'Add Task'}
              </button>
            </form>

            {dayTasks.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                No tasks yet today. Add one to grow your glowing leaf tree!
              </div>
            ) : (
              <ul className="space-y-2.5">
                {dayTasks.map((task) => (
                  <li
                    key={task.id}
                    className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border transition-colors ${
                      task.completed
                        ? 'bg-emerald-950/20 border-emerald-500/30'
                        : 'bg-[#0f172a] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void handleToggleTask(task)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          task.completed
                            ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                            : 'border-slate-600 bg-slate-900'
                        }`}
                      >
                        {task.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                      <span
                        className={`text-sm truncate ${
                          task.completed ? 'line-through text-slate-500' : 'text-slate-100'
                        }`}
                      >
                        {task.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteTask(task.id)}
                      className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg cursor-pointer shrink-0"
                      aria-label={`Delete ${task.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="lg:col-span-5">
            <GlowingSakuraTree
              percent={taskPercent}
              completedCount={completedCount}
              totalCount={totalCount}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
