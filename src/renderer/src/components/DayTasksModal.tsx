import { useState } from "react";

import type { Task } from "../types";

import { taskCalendarTone } from "../lib/calendarTasks";

type Props = {
  dateISO: string;

  tasks: Task[];

  activeListId: string | null;

  onClose: () => void;

  onAddTask: (title: string) => void;

  onEdit: (task: Task) => void;

  onDelete: (id: string) => void;

  onToggleDone: (id: string, completed: boolean) => void;
};

function todayISO(): string {
  const d = new Date();

  const y = d.getFullYear();

  const m = String(d.getMonth() + 1).padStart(2, "0");

  const day = String(d.getDate()).padStart(2, "0");

  return `${y}-${m}-${day}`;
}

function formatDayHeading(dateISO: string): string {
  const [y, m, d] = dateISO.split("-").map(Number);

  if (!y || !m || !d) return dateISO;

  const dt = new Date(y, m - 1, d);

  if (Number.isNaN(dt.getTime())) return dateISO;

  return dt.toLocaleDateString("zh-CN", {
    weekday: "long",

    year: "numeric",

    month: "long",

    day: "numeric",
  });
}

export default function DayTasksModal({
  dateISO,

  tasks,

  activeListId,

  onClose,

  onAddTask,

  onEdit,

  onDelete,

  onToggleDone,
}: Props): JSX.Element {
  const [title, setTitle] = useState("");

  const today = todayISO();

  function submitQuick(e: React.FormEvent): void {
    e.preventDefault();

    const t = title.trim();

    if (!t || !activeListId) return;

    onAddTask(t);

    setTitle("");
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal modal-compact"
        role="dialog"
        aria-modal="true"
        onClick={(ev) => ev.stopPropagation()}
      >
        <div className="modal-head">
          <h2 className="modal-title">{formatDayHeading(dateISO)}</h2>

          <p className="modal-sub">{dateISO} · {tasks.length} 个任务 · 点标题编辑</p>
        </div>

        <div className="modal-body">
          {activeListId ? (
            <form onSubmit={submitQuick} className="day-quick-add">
              <input
                placeholder="添加任务，计划日已设为当天"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              <button type="submit" className="btn btn-primary btn-sm">
                添加
              </button>
            </form>
          ) : (
            <p className="muted small">请先在设置里选择或创建一个列表。</p>
          )}

          <ul className="day-task-list">
            {tasks.map((task) => {
              const tone = taskCalendarTone(task, today);

              return (
                <li key={task.id} className={`day-task-item tone-${tone}`}>
                  <label className="day-task-check">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={(e) => onToggleDone(task.id, e.target.checked)}
                    />
                  </label>

                  <button
                    type="button"
                    className="day-task-title-btn"
                    onClick={() => onEdit(task)}
                  >
                    {task.title}
                  </button>

                  <button
                    type="button"
                    className="day-task-del muted"
                    onClick={() => {
                      if (window.confirm("删除该任务？")) onDelete(task.id);
                    }}
                    aria-label="删除"
                  >
                    删
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
