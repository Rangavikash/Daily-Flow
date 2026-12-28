import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Droplets } from 'lucide-react';
import { getTodayKey, MOOD_OPTIONS } from '../types/app';
import type { DailyLog, DailyTask } from '../types/app';

interface CalendarFlowViewProps {
  logs: DailyLog[];
  tasks: DailyTask[];
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarFlowView({
  logs,
  tasks,
  selectedDate,
  onSelectDate,
}: CalendarFlowViewProps) {
  const todayKey = getTodayKey();
  const [cursor, setCursor] = useState(() => {
    const [y, m] = selectedDate.split('-').map(Number);
    return new Date(y || new Date().getFullYear(), (m || new Date().getMonth() + 1) - 1, 1);
  });

  const logsByDate = useMemo(() => {
    const map = new Map<string, DailyLog>();
    logs.forEach((log) => map.set(log.dateKey, log));
    return map;
  }, [logs]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, { total: number; done: number }>();
    tasks.forEach((task) => {
      const entry = map.get(task.dateKey) || { total: 0, done: 0 };
      entry.total += 1;
      if (task.completed) entry.done += 1;
      map.set(task.dateKey, entry);
    });
    return map;
  }, [tasks]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(cursor);

  const cells: Array<{ dateKey: string; day: number } | null> = [];
  for (let i = 0; i < firstDayOfWeek; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push({
      dateKey: `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      day: d,
    });
  }

  return (
    <section className="relative rounded-2xl bg-[#0b1120]/95 border border-slate-800 overflow-hidden p-5 sm:p-6 space-y-6">
      <div className="absolute inset-x-0 top-0 h-[2px] dailyflow-gradient-bar" aria-hidden="true" />

      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Calendar History</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Select any day to view or edit water, mood, and tasks.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            className="p-2 rounded-lg bg-[#0f172a] border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-slate-100 min-w-[140px] text-center">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            className="p-2 rounded-lg bg-[#0f172a] border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2 text-center text-xs font-medium text-slate-500">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1">{day}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} />;
          const log = logsByDate.get(cell.dateKey);
          const taskStats = tasksByDate.get(cell.dateKey);
          const moodObj = log?.mood ? MOOD_OPTIONS.find((m) => m.value === log.mood) : null;
          const isSelected = cell.dateKey === selectedDate;
          const isToday = cell.dateKey === todayKey;
          const waterPct = log ? Math.min(100, Math.round((log.waterMl / Math.max(500, log.waterGoalMl)) * 100)) : 0;

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => onSelectDate(cell.dateKey)}
              className={`min-h-[76px] p-2 rounded-xl border flex flex-col justify-between text-left transition-all cursor-pointer ${
                isSelected
                  ? 'bg-blue-500/15 border-blue-400/70'
                  : isToday
                  ? 'bg-slate-800/70 border-slate-600'
                  : 'bg-[#0f172a] border-slate-800 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`text-xs font-semibold tabular-nums ${isToday ? 'text-sky-300' : 'text-slate-200'}`}>
                  {cell.day}
                </span>
                {moodObj && (
                  <span className="text-sm leading-none" aria-label={moodObj.label}>
                    {moodObj.emoji}
                  </span>
                )}
              </div>

              <div className="space-y-1">
                {log && log.waterMl > 0 && (
                  <div className="flex items-center gap-1 text-[10px] text-sky-300 tabular-nums">
                    <Droplets className="w-3 h-3 shrink-0" />
                    <span>{waterPct}%</span>
                  </div>
                )}
                {taskStats && taskStats.total > 0 && (
                  <div className="text-[10px] text-emerald-300 tabular-nums">
                    {taskStats.done}/{taskStats.total} done
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
