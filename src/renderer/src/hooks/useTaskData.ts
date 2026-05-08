import { useCallback, useEffect, useState } from "react";
import type { Task, TaskDeskData, TaskList } from "../types";

function normalizeTask(t: Task): Task {
  const focusTargetMinutes =
    typeof t.focusTargetMinutes === "number"
      ? Math.min(120, Math.max(5, Math.floor(t.focusTargetMinutes)))
      : null;
  const focusMinutesTotal =
    typeof t.focusMinutesTotal === "number"
      ? Math.max(0, Math.floor(t.focusMinutesTotal))
      : 0;
  const manualRank =
    typeof t.manualRank === "number"
      ? t.manualRank
      : Date.parse(t.createdAt) || 0;

  return {
    ...t,
    note: t.note ?? "",
    scheduledTime: t.scheduledTime ?? null,
    dueTime: t.dueTime ?? null,
    focusTargetMinutes,
    focusMinutesTotal,
    manualRank,
  };
}

const STORAGE_V2 = "taskdesk.data.v2";
const STORAGE_V1 = "taskdesk.tasks.v1";

function createId(): string {
  return crypto.randomUUID();
}

/** v1 扁平任务（无 listId / 计划日 / 每日） */
interface LegacyTask {
  id: string;
  title: string;
  note: string;
  difficulty: Task["difficulty"];
  priority: Task["priority"];
  dueDate: string | null;
  completed: boolean;
  createdAt: string;
}

function loadInitial(): TaskDeskData {
  try {
    const raw2 = localStorage.getItem(STORAGE_V2);
    if (raw2) {
      const data = JSON.parse(raw2) as TaskDeskData;
      if (data && Array.isArray(data.lists) && Array.isArray(data.tasks)) {
        return {
          lists: data.lists,
          tasks: data.tasks.map((x) => normalizeTask(x as Task)),
        };
      }
    }
    const raw1 = localStorage.getItem(STORAGE_V1);
    if (raw1) {
      const legacy = JSON.parse(raw1) as LegacyTask[];
      if (Array.isArray(legacy) && legacy.length > 0) {
        const listId = createId();
        const lists: TaskList[] = [
          { id: listId, name: "默认列表", createdAt: new Date().toISOString() },
        ];
        const tasks: Task[] = legacy.map((t) =>
          normalizeTask({
            ...t,
            listId,
            scheduledDate: null,
            scheduledTime: null,
            dueTime: null,
            isDaily: false,
            focusTargetMinutes: null,
            focusMinutesTotal: 0,
            manualRank: Date.parse(t.createdAt) || 0,
          } as Task),
        );
        const data: TaskDeskData = { lists, tasks };
        localStorage.setItem(STORAGE_V2, JSON.stringify(data));
        return data;
      }
    }
  } catch {
    /* ignore */
  }
  return { lists: [], tasks: [] };
}

export function useTaskData(): {
  lists: TaskList[];
  tasks: Task[];
  addList: (name: string) => string;
  updateList: (id: string, patch: Partial<Pick<TaskList, "name">>) => void;
  removeList: (id: string) => void;
  addTask: (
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
  updateTask: (id: string, patch: Partial<Task>) => void;
  removeTask: (id: string) => void;
  reorderTasksInList: (listId: string, orderedIds: string[]) => void;
} {
  const [data, setData] = useState<TaskDeskData>(loadInitial);

  useEffect(() => {
    localStorage.setItem(STORAGE_V2, JSON.stringify(data));
  }, [data]);

  const addList = useCallback((name: string) => {
    const id = createId();
    const list: TaskList = {
      id,
      name: name.trim() || "新列表",
      createdAt: new Date().toISOString(),
    };
    setData((d) => ({ ...d, lists: [list, ...d.lists] }));
    return id;
  }, []);

  const updateList = useCallback(
    (id: string, patch: Partial<Pick<TaskList, "name">>) => {
      setData((d) => ({
        ...d,
        lists: d.lists.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      }));
    },
    [],
  );

  const removeList = useCallback((id: string) => {
    setData((d) => ({
      lists: d.lists.filter((l) => l.id !== id),
      tasks: d.tasks.filter((t) => t.listId !== id),
    }));
  }, []);

  const addTask = useCallback(
    (
      partial: Omit<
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
    ) => {
      const rank = Date.now();
      const task: Task = normalizeTask({
        ...partial,
        focusTargetMinutes: partial.focusTargetMinutes ?? null,
        focusMinutesTotal: partial.focusMinutesTotal ?? 0,
        id: createId(),
        createdAt: new Date().toISOString(),
        manualRank: rank,
      });
      setData((d) => ({ ...d, tasks: [task, ...d.tasks] }));
    },
    [],
  );

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setData((d) => ({
      ...d,
      tasks: d.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const removeTask = useCallback((id: string) => {
    setData((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) }));
  }, []);

  const reorderTasksInList = useCallback(
    (listId: string, orderedIds: string[]) => {
      const base = Date.now();
      setData((d) => {
        const rankMap = new Map<string, number>();
        orderedIds.forEach((id, i) =>
          rankMap.set(id, base + (orderedIds.length - i)),
        );
        return {
          ...d,
          tasks: d.tasks.map((t) => {
            if (t.listId !== listId) return t;
            const r = rankMap.get(t.id);
            return r !== undefined ? { ...t, manualRank: r } : t;
          }),
        };
      });
    },
    [],
  );

  return {
    lists: data.lists,
    tasks: data.tasks,
    addList,
    updateList,
    removeList,
    addTask,
    updateTask,
    removeTask,
    reorderTasksInList,
  };
}
