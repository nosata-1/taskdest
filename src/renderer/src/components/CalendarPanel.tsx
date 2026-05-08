import { useMemo, useState } from "react";

import { tasksDisplayOnCalendar, taskCalendarTone } from "../lib/calendarTasks";

import type { Task } from "../types";

import DayTasksModal from "./DayTasksModal";

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"] as const;

const MAX_DOTS = 5;

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function addMonths(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

function toISO(d: Date): string {
  const y = d.getFullYear();

  const m = String(d.getMonth() + 1).padStart(2, "0");

  const day = String(d.getDate()).padStart(2, "0");

  return `${y}-${m}-${day}`;
}

function todayISO(): string {
  return toISO(new Date());
}

function buildCalendarCells(
  year: number,
  month: number,
): { dateISO: string; day: number; inMonth: boolean }[] {
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;

  const cells: { dateISO: string; day: number; inMonth: boolean }[] = [];

  for (let i = 0; i < 42; i++) {
    const d = new Date(year, month, 1 - offset + i);

    cells.push({
      dateISO: toISO(d),
      day: d.getDate(),
      inMonth: d.getMonth() === month && d.getFullYear() === year,
    });
  }

  return cells;
}

function tooltipForTasks(titles: string[]): string {
  if (titles.length === 0) return "";

  const max = 8;

  const slice = titles.slice(0, max);

  let s = slice.join(" · ");

  if (titles.length > max) s += ` · +${titles.length - max}`;

  return s;
}

type Props = {
  tasks: Task[];

  activeListId: string | null;

  onAddTaskForDay: (dateISO: string, title: string) => void;

  onEditTask: (task: Task) => void;

  onDeleteTask: (id: string) => void;

  onToggleDone: (id: string, completed: boolean) => void;
};

export default function CalendarPanel({
  tasks,

  activeListId,

  onAddTaskForDay,

  onEditTask,

  onDeleteTask,

  onToggleDone,
}: Props): JSX.Element {
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));

  const [dayOpen, setDayOpen] = useState<string | null>(null);

  const todayKey = todayISO();

  const year = cursor.getFullYear();

  const monthIndex = cursor.getMonth();

  const calendarCells = useMemo(
    () => buildCalendarCells(year, monthIndex),
    [year, monthIndex],
  );

  function goToday(): void {
    setCursor(startOfMonth(new Date()));
  }

  return (
    <section className="cal-month" aria-label="月历">
      <header className="cal-month-toolbar">
        <button
          type="button"
          className="cal-month-nav"
          onClick={() => setCursor((c) => addMonths(c, -1))}
          aria-label="上个月"
        >
          ‹
        </button>

        <div className="cal-month-toolbar-mid">
          <span className="cal-month-title">
            {year} 年 {monthIndex + 1} 月
          </span>

          <button type="button" className="cal-month-today" onClick={goToday}>
            今天
          </button>
        </div>

        <button
          type="button"
          className="cal-month-nav"
          onClick={() => setCursor((c) => addMonths(c, 1))}
          aria-label="下个月"
        >
          ›
        </button>
      </header>

      <div className="cal-grid-wrap">
        <div className="cal-grid" role="group" aria-label="日期格子">
          {WEEKDAYS.map((w) => (
            <div key={w} className="cal-grid-head">
              {w}
            </div>
          ))}

          {calendarCells.map(({ dateISO, day, inMonth }) => {
            const dayTasks = tasksDisplayOnCalendar(tasks, dateISO);

            const isToday = dateISO === todayKey;

            const tip = tooltipForTasks(dayTasks.map((t) => t.title));

            const showMore = dayTasks.length > MAX_DOTS;

            return (
              <div
                key={dateISO}
                role="button"
                tabIndex={0}
                aria-label={`${dateISO}${dayTasks.length ? `，${dayTasks.length} 项任务` : ""}${!inMonth ? "（相邻月份）" : ""}`}
                className={`cal-cell ${isToday ? "is-today" : ""} ${inMonth ? "in-month" : "muted"}`}
                title={tip || undefined}
                onClick={() => setDayOpen(dateISO)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();

                    setDayOpen(dateISO);
                  }
                }}
              >
                <span className="cal-cell-num">{day}</span>

                <div className="cal-cell-dots" aria-hidden={dayTasks.length === 0}>
                  {dayTasks.slice(0, MAX_DOTS).map((t) => (
                    <span
                      key={t.id}
                      className={`cal-marker tone-${taskCalendarTone(t, todayKey)}`}
                    />
                  ))}

                  {showMore ? <span className="cal-more">+</span> : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {dayOpen ? (
        <DayTasksModal
          dateISO={dayOpen}
          tasks={tasksDisplayOnCalendar(tasks, dayOpen)}
          activeListId={activeListId}
          onClose={() => setDayOpen(null)}
          onAddTask={(title) => {
            onAddTaskForDay(dayOpen, title);
          }}
          onEdit={(t) => {
            setDayOpen(null);

            onEditTask(t);
          }}
          onDelete={onDeleteTask}
          onToggleDone={onToggleDone}
        />
      ) : null}
    </section>
  );
}
