import { useCallback, useEffect, useState } from "react";

import CalendarPanel from "./components/CalendarPanel";

import CountdownPanel from "./components/CountdownPanel";

import FocusTimer from "./components/FocusTimer";

import SettingsMenu from "./components/SettingsMenu";

import TaskBoard from "./components/TaskBoard";

import TaskEditModal from "./components/TaskEditModal";

import { useTimerHud } from "./contexts/TimerHudContext";

import { useDueReminders } from "./hooks/useDueReminders";

import { useTaskData } from "./hooks/useTaskData";

import type { TabId, Task } from "./types";

const ACTIVE_LIST_KEY = "taskdesk.activeListId.v1";

export default function App(): JSX.Element {
  const {
    lists,
    tasks,
    addList,
    updateList,
    removeList,
    addTask,
    updateTask,
    removeTask,
    reorderTasksInList,
  } = useTaskData();

  const { peekLine } = useTimerHud();

  const [tab, setTab] = useState<TabId>("tasks");

  const [dockTop, setDockTop] = useState(false);

  const [dockExpanded, setDockExpanded] = useState(true);

  const [activeListId, setActiveListId] = useState<string | null>(null);

  const [editTask, setEditTask] = useState<Task | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);

  const peekMode = dockTop && !dockExpanded;

  useDueReminders(tasks);

  useEffect(() => {
    void window.taskdesk?.getTopDock?.().then((s) => {
      if (s) {
        setDockTop(s.enabled);

        setDockExpanded(s.expanded);
      }
    });
  }, []);

  useEffect(() => {
    const off = window.taskdesk?.onDockState?.((s) => {
      setDockTop(s.enabled);

      setDockExpanded(s.expanded);
    });

    return () => {
      if (typeof off === "function") off();
    };
  }, []);

  useEffect(() => {
    if (peekMode) setSettingsOpen(false);
  }, [peekMode]);

  useEffect(() => {
    if (lists.length === 0) {
      setActiveListId(null);

      return;
    }

    setActiveListId((cur) => {
      if (cur && lists.some((l) => l.id === cur)) return cur;

      try {
        const raw = localStorage.getItem(ACTIVE_LIST_KEY);

        if (raw && lists.some((l) => l.id === raw)) return raw;
      } catch {
        /* ignore */
      }

      return lists[0].id;
    });
  }, [lists]);

  useEffect(() => {
    if (activeListId) localStorage.setItem(ACTIVE_LIST_KEY, activeListId);
  }, [activeListId]);

  const onNav = useCallback((id: TabId) => () => setTab(id), []);

  async function toggleTopDock(): Promise<void> {
    if (!window.taskdesk?.setTopDock) return;

    const next = !dockTop;

    const res = await window.taskdesk.setTopDock({ enabled: next });

    setDockTop(res.enabled);

    setDockExpanded(res.expanded);
  }

  const editListName = editTask
    ? (lists.find((l) => l.id === editTask.listId)?.name ?? "")
    : "";

  const onAddTaskForDay = useCallback(
    (dateISO: string, title: string) => {
      if (!activeListId) return;

      const t = title.trim();

      if (!t) return;

      addTask({
        listId: activeListId,

        title: t,

        note: "",

        difficulty: "medium",

        priority: "normal",

        dueDate: null,

        dueTime: null,

        scheduledDate: dateISO,

        scheduledTime: null,

        isDaily: false,

        completed: false,
      });
    },

    [activeListId, addTask],
  );

  return (
    <div className={`app-window ${peekMode ? "app-window--peek" : ""}`}>
      {peekMode ? null : (
        <header className="titlebar-drag">
          <span className="titlebar-drag-fill" aria-hidden="true" />

          <div className="titlebar-actions">
            <SettingsMenu
              lists={lists}
              activeListId={activeListId}
              onSelectList={setActiveListId}
              onAddList={addList}
              onRenameList={(id, name) => updateList(id, { name })}
              onRemoveList={removeList}
              dockTop={dockTop}
              onToggleDock={() => void toggleTopDock()}
              open={settingsOpen}
              onOpenChange={setSettingsOpen}
            />

            {window.taskdesk?.minimizeWindow && window.taskdesk?.closeWindow ? (
              <div className="window-chrome" role="group" aria-label="窗口">
                <button
                  type="button"
                  className="window-chrome-btn"
                  title="最小化"
                  onClick={() => void window.taskdesk!.minimizeWindow!()}
                >
                  ─
                </button>

                <button
                  type="button"
                  className="window-chrome-btn window-chrome-close"
                  title="关闭"
                  onClick={() => void window.taskdesk!.closeWindow!()}
                >
                  ✕
                </button>
              </div>
            ) : null}
          </div>
        </header>
      )}

      <div className="app-shell" style={{ display: peekMode ? "none" : undefined }}>
        <aside className="sidebar">
          <div className="brand">
            Task<span>Desk</span>
          </div>

          <nav className="sidebar-nav" aria-label="主导航">
            <button
              type="button"
              className={`nav-btn ${tab === "tasks" ? "active" : ""}`}
              onClick={onNav("tasks")}
            >
              任务
            </button>

            <button
              type="button"
              className={`nav-btn ${tab === "calendar" ? "active" : ""}`}
              onClick={onNav("calendar")}
            >
              日历
            </button>

            <button
              type="button"
              className={`nav-btn ${tab === "timer" ? "active" : ""}`}
              onClick={onNav("timer")}
            >
              计时
            </button>
          </nav>
        </aside>

        <main className="main main-tight">
          {tab === "tasks" ? (
            <TaskBoard
              lists={lists}
              tasks={tasks}
              activeListId={activeListId}
              addTask={addTask}
              updateTask={updateTask}
              removeTask={removeTask}
              reorderTasksInList={reorderTasksInList}
              onEditTask={setEditTask}
            />
          ) : null}

          {tab === "calendar" ? (
            <CalendarPanel
              tasks={tasks}
              activeListId={activeListId}
              onAddTaskForDay={onAddTaskForDay}
              onEditTask={setEditTask}
              onDeleteTask={removeTask}
              onToggleDone={(id, completed) => updateTask(id, { completed })}
            />
          ) : null}

          <div
            className={`timer-hub ${tab === "timer" ? "" : "timer-hub--offscreen"}`}
            aria-hidden={tab !== "timer"}
          >
            <FocusTimer compact />

            <CountdownPanel compact />
          </div>
        </main>
      </div>

      {peekMode ? (
        <div className="dock-peek-strip titlebar-drag" title={peekLine}>
          <SettingsMenu
            lists={lists}
            activeListId={activeListId}
            onSelectList={setActiveListId}
            onAddList={addList}
            onRenameList={(id, name) => updateList(id, { name })}
            onRemoveList={removeList}
            dockTop={dockTop}
            onToggleDock={() => void toggleTopDock()}
            open={settingsOpen}
            onOpenChange={setSettingsOpen}
            dockStripMode
          />
          <span className="dock-peek-text font-tabular">{peekLine}</span>
          <div className="dock-peek-chrome" role="group" aria-label="窗口">
            {window.taskdesk?.minimizeWindow && window.taskdesk?.closeWindow ? (
              <>
                <button
                  type="button"
                  className="window-chrome-btn dock-peek-chrome-btn"
                  title="最小化"
                  onClick={() => void window.taskdesk!.minimizeWindow!()}
                >
                  ─
                </button>
                <button
                  type="button"
                  className="window-chrome-btn window-chrome-close dock-peek-chrome-btn"
                  title="关闭"
                  onClick={() => void window.taskdesk!.closeWindow!()}
                >
                  ✕
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}

      {!peekMode && editTask ? (
        <TaskEditModal
          task={editTask}
          listName={editListName}
          onSave={(patch) => updateTask(editTask.id, patch)}
          onClose={() => setEditTask(null)}
          onDelete={() => {
            removeTask(editTask.id);

            setEditTask(null);
          }}
        />
      ) : null}
    </div>
  );
}
