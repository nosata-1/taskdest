export type Difficulty = "easy" | "medium" | "hard";

export type Priority = "low" | "normal" | "high" | "urgent";

export interface TaskList {
  id: string;

  name: string;

  createdAt: string;
}

export interface Task {
  id: string;

  listId: string;

  title: string;

  note: string;

  difficulty: Difficulty;

  priority: Priority;

  /** 截止日期 */

  dueDate: string | null;

  /** 截止日当天具体时间 HH:mm */

  dueTime: string | null;

  /** 计划在哪一天做（与日历联动） */

  scheduledDate: string | null;

  /** 计划日当天具体时间 HH:mm */

  scheduledTime: string | null;

  /** 每日任务：在日历的每一天都会显示 */

  isDaily: boolean;

  completed: boolean;

  createdAt: string;

  /** 番茄目标时长（分钟），null 表示默认 25 */

  focusTargetMinutes: number | null;

  /** 已累计专注时长（分钟） */

  focusMinutesTotal: number;

  /** 同列表内手动排序权重，越大越靠前 */

  manualRank: number;
}

export type TabId = "tasks" | "calendar" | "timer";

export interface TaskDeskData {
  lists: TaskList[];

  tasks: Task[];
}
