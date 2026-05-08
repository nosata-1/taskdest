import { useCallback, useMemo, useState } from "react";

import type { Difficulty, Priority, Task, TaskList } from "../types";

import TaskPomodoroPopover from "./TaskPomodoroPopover";

const difficultyLabel: Record<Difficulty, string> = {
  easy: "简单",

  medium: "中等",

  hard: "困难",
};

const priorityLabel: Record<Priority, string> = {
  low: "低",

  normal: "普通",

  high: "高",

  urgent: "紧急",
};

function formatDue(d: string | null): string {
  if (!d) return "";

  return d.replace(/-/g, "/");
}

type AddTaskFn = (
  t: Omit<
    Task,
    | "id"
    | "createdAt"
    | "manualRank"
    | "focusTargetMinutes"
    | "focusMinutesTotal"
  > & {
    focusTargetMinutes?: number | null;

    focusMinutesTotal?: number;
  },
) => void;

type Props = {
  lists: TaskList[];

  tasks: Task[];

  activeListId: string | null;

  addTask: AddTaskFn;

  updateTask: (id: string, patch: Partial<Task>) => void;

  removeTask: (id: string) => void;

  reorderTasksInList: (listId: string, orderedIds: string[]) => void;

  onEditTask: (task: Task) => void;
};

export default function TaskBoard({
  lists,

  tasks,

  activeListId,

  addTask,

  updateTask,

  removeTask,

  reorderTasksInList,

  onEditTask,
}: Props): JSX.Element {
  const [filter, setFilter] = useState<"all" | "active" | "done">("active");

  const [sort, setSort] = useState<"due" | "priority" | "created" | "manual">(
    "due",
  );

  const [pomodoroTask, setPomodoroTask] = useState<Task | null>(null);

  const [quickTitle, setQuickTitle] = useState("");

  const [dragId, setDragId] = useState<string | null>(null);

  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  const listTasks = useMemo(() => {
    if (!activeListId) return [];

    return tasks.filter((t) => t.listId === activeListId);
  }, [tasks, activeListId]);

  const visible = useMemo(() => {
    let list = [...listTasks];

    if (filter === "active") list = list.filter((t) => !t.completed);

    if (filter === "done") list = list.filter((t) => t.completed);

    const prioOrder: Record<Priority, number> = {
      urgent: 0,

      high: 1,

      normal: 2,

      low: 3,
    };

    list.sort((a, b) => {
      if (sort === "created") return b.createdAt.localeCompare(a.createdAt);

      if (sort === "priority") {
        const pr = prioOrder[a.priority] - prioOrder[b.priority];

        if (pr !== 0) return pr;

        return b.manualRank - a.manualRank;
      }

      if (sort === "manual") return b.manualRank - a.manualRank;

      const ad = a.dueDate ?? a.scheduledDate ?? "9999-12-31";

      const bd = b.dueDate ?? b.scheduledDate ?? "9999-12-31";

      const dr = ad.localeCompare(bd);

      if (dr !== 0) return dr;

      return prioOrder[a.priority] - prioOrder[b.priority];
    });

    return list;
  }, [listTasks, filter, sort]);

  const activeList = lists.find((l) => l.id === activeListId);

  const onPomodoroComplete = useCallback(
    (taskId: string, added: number) => {
      const cur = tasks.find((t) => t.id === taskId);

      if (!cur) return;

      updateTask(taskId, { focusMinutesTotal: cur.focusMinutesTotal + added });
    },

    [tasks, updateTask],
  );

  function submitQuick(e: React.FormEvent): void {
    e.preventDefault();

    if (!activeListId) return;

    const t = quickTitle.trim();

    if (!t) return;

    addTask({
      listId: activeListId,

      title: t,

      note: "",

      difficulty: "medium",

      priority: "normal",

      dueDate: null,

      dueTime: null,

      scheduledDate: null,

      scheduledTime: null,

      isDaily: false,

      completed: false,
    });

    setQuickTitle("");
  }

  function onDropRow(targetId: string): void {
    if (!activeListId || !dragId || dragId === targetId || sort !== "manual")
      return;

    const ids = visible.map((t) => t.id);

    const from = ids.indexOf(dragId);

    const to = ids.indexOf(targetId);

    if (from < 0 || to < 0) return;

    const next = [...ids];

    next.splice(from, 1);

    next.splice(to, 0, dragId);

    reorderTasksInList(activeListId, next);

    setDragId(null);
  }

  function toggleExpand(taskId: string): void {
    setExpandedTaskId((cur) => (cur === taskId ? null : taskId));
  }

  if (lists.length === 0) {
    return (
      <div className="task-board">
        <div className="board-empty-card">
          <p className="board-empty-title">还没有任务列表</p>

          <p className="board-empty-hint">
            点击右上角 <strong>⋮</strong> 打开设置，新建列表后即可添加任务。
          </p>
        </div>
      </div>
    );
  }

  if (!activeListId || !activeList) {
    return (
      <div className="task-board">
        <div className="board-empty-card">
          <p className="board-empty-title">请先选择列表</p>

          <p className="board-empty-hint">在设置中为当前视图选一个列表。</p>
        </div>
      </div>
    );
  }

  return (
    <div className="task-board">
      <div className="task-toolbar">
        <select
          className="task-toolbar-select"
          value={filter}
          onChange={(e) => setFilter(e.target.value as typeof filter)}
          aria-label="筛选"
        >
          <option value="active">未完成</option>

          <option value="all">全部</option>

          <option value="done">已完成</option>
        </select>

        <select
          className="task-toolbar-select"
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          aria-label="排序"
        >
          <option value="due">按日期</option>

          <option value="priority">按优先级</option>

          <option value="created">按创建时间</option>

          <option value="manual">自定义（拖拽）</option>
        </select>
      </div>

      <form onSubmit={submitQuick} className="task-quick-add">
        <input
          placeholder="输入标题，回车添加"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          aria-label="快速添加任务"
        />
      </form>

      <div
        className="task-list-minimal"
        onDragOver={(e) => {
          if (sort === "manual") e.preventDefault();
        }}
      >
        {visible.length === 0 ? (
          <div className="board-empty-card board-empty-inline">
            <p className="board-empty-title">暂无任务</p>

            <p className="board-empty-hint">在上方输入标题并按下回车，即可快速创建。</p>
          </div>
        ) : (
          visible.map((task) => (
            <div
              key={task.id}
              className={`task-row-min ${task.completed ? "done" : ""} ${expandedTaskId === task.id ? "is-expanded" : ""}`}
              draggable={sort === "manual"}
              onDragStart={() => setDragId(task.id)}
              onDragEnd={() => setDragId(null)}
              onDragOver={(e) => {
                if (sort !== "manual") return;

                e.preventDefault();
              }}
              onDrop={() => onDropRow(task.id)}
            >
              <label className="task-row-check">
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={(e) =>
                    updateTask(task.id, { completed: e.target.checked })
                  }
                  aria-label="完成"
                />
              </label>

              <div className="task-row-body">
                <div className="task-row-main">
                  <button
                    type="button"
                    className="task-row-title-btn"
                    onClick={() => toggleExpand(task.id)}
                    aria-expanded={expandedTaskId === task.id}
                    title="展开或收起详情"
                  >
                    <span
                      className={`prio-dot prio-${task.priority}`}
                      aria-label={priorityLabel[task.priority]}
                    />

                    <span className={`task-row-title ${task.completed ? "struck" : ""}`}>
                      {task.title}
                    </span>
                  </button>
                </div>

                <div className="task-row-extra">
                  <span className={`pill pill-${task.priority}`}>
                    {priorityLabel[task.priority]}
                  </span>

                  <span className={`pill pill-${task.difficulty}`}>
                    {difficultyLabel[task.difficulty]}
                  </span>

                  {task.dueDate ? (
                    <span className="task-row-meta-item">截止 {formatDue(task.dueDate)}</span>
                  ) : null}

                  {!task.dueDate && task.scheduledDate ? (
                    <span className="task-row-meta-item subtle">
                      计划 {formatDue(task.scheduledDate)}
                    </span>
                  ) : null}

                  {task.note?.trim() ? (
                    <p className="task-row-note muted small">{task.note.trim()}</p>
                  ) : null}

                  {task.focusMinutesTotal > 0 ? (
                    <p className="task-focus-total muted small">
                      已专注 {task.focusMinutesTotal} 分钟
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="task-row-hover-actions">
                <button
                  type="button"
                  className="icon-btn"
                  title="番茄计时"
                  onClick={() => setPomodoroTask(task)}
                >
                  ⏱
                </button>

                <button
                  type="button"
                  className="icon-btn"
                  title="编辑"
                  onClick={() => onEditTask(task)}
                >
                  编
                </button>

                <button
                  type="button"
                  className="icon-btn danger"
                  title="删除"
                  onClick={() => {
                    if (window.confirm("删除该任务？")) removeTask(task.id);
                  }}
                >
                  删
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {pomodoroTask ? (
        <TaskPomodoroPopover
          key={pomodoroTask.id}
          task={pomodoroTask}
          onClose={() => setPomodoroTask(null)}
          onCompleted={(added) => onPomodoroComplete(pomodoroTask.id, added)}
        />
      ) : null}
    </div>
  );
}
