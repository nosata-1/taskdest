import type { Task } from "../types";

/** 某日出现在日历上的任务：每日任务 | 计划日 | 截止日为该日（不含已完成过滤） */

export function tasksDisplayOnCalendar(tasks: Task[], dateISO: string): Task[] {
  const seen = new Set<string>();

  const out: Task[] = [];

  for (const t of tasks) {
    const match =
      t.isDaily || t.scheduledDate === dateISO || t.dueDate === dateISO;

    if (!match) continue;

    if (seen.has(t.id)) continue;

    seen.add(t.id);

    out.push(t);
  }

  return out;
}

/** @deprecated 使用 tasksDisplayOnCalendar；保留兼容旧逻辑（仅未完成） */

export function tasksVisibleOnDate(tasks: Task[], dateISO: string): Task[] {
  return tasksDisplayOnCalendar(tasks, dateISO).filter((t) => !t.completed);
}

export function calendarDayTaskCount(tasks: Task[], dateISO: string): number {
  return tasksDisplayOnCalendar(tasks, dateISO).length;
}

export type DayTaskKind = "daily" | "scheduled" | "due";

export function dayTaskKind(task: Task, dateISO: string): DayTaskKind[] {
  const kinds: DayTaskKind[] = [];

  if (task.isDaily) kinds.push("daily");

  if (task.scheduledDate === dateISO) kinds.push("scheduled");

  if (task.dueDate === dateISO) kinds.push("due");

  return kinds;
}

export type CalendarChipTone = "done" | "overdue" | "open";

/** 用于日历格子里任务条的颜色：已完成灰、超时红、未完成蓝 */

export function taskCalendarTone(
  task: Task,
  todayISO: string,
): CalendarChipTone {
  if (task.completed) return "done";

  if (task.dueDate && task.dueDate < todayISO) return "overdue";

  return "open";
}
