import { useCallback, useEffect, useRef, useState } from "react";

import type { Task } from "../types";

function format(sec: number): string {
  const m = Math.floor(sec / 60);

  const s = sec % 60;

  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

async function ping(title: string, body: string): Promise<void> {
  if (window.taskdesk?.notify) {
    await window.taskdesk.notify({ title, body });

    return;
  }

  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, { body });
  }
}

type Props = {
  task: Task;

  onClose: () => void;

  onCompleted: (addedMinutes: number) => void;
};

export default function TaskPomodoroPopover({
  task,
  onClose,
  onCompleted,
}: Props): JSX.Element {
  const targetMin = task.focusTargetMinutes ?? 25;

  const totalSec = Math.max(60, targetMin * 60);

  const [secondsLeft, setSecondsLeft] = useState(totalSec);

  const [running, setRunning] = useState(false);

  const finishedRef = useRef(false);

  useEffect(() => {
    finishedRef.current = false;

    setSecondsLeft(totalSec);

    setRunning(false);
  }, [task.id, totalSec]);

  useEffect(() => {
    if (!running) return;

    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          queueMicrotask(() => {
            setRunning(false);

            if (!finishedRef.current) {
              finishedRef.current = true;

              onCompleted(targetMin);

              const total = task.focusMinutesTotal + targetMin;

              void ping(
                `「${task.title}」专注完成`,
                `本轮 ${targetMin} 分钟已计入任务，累计专注约 ${total} 分钟。`,
              );
            }
          });

          return 0;
        }

        return s - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [running, targetMin, onCompleted, task.focusMinutesTotal, task.title]);

  const reset = useCallback(() => {
    finishedRef.current = false;

    setRunning(false);

    setSecondsLeft(totalSec);
  }, [totalSec]);

  const minimizeToTray = useCallback(() => {
    void window.taskdesk?.minimizeToTray?.();
  }, []);

  return (
    <div
      className="pomodoro-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="pomodoro-pop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pomodoro-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="pomodoro-pop-head">
          <h2 id="pomodoro-title" className="pomodoro-pop-title">
            番茄专注
          </h2>

          <p className="pomodoro-pop-sub">{task.title}</p>
        </div>

        <div className="pomodoro-pop-body">
          <p className="pomodoro-pop-meta">
            目标 {targetMin} 分钟 · 已专注累计 {task.focusMinutesTotal} 分钟
          </p>

          <div className="pomodoro-time">{format(secondsLeft)}</div>

          <div className="pomodoro-actions">
            {!running && secondsLeft === totalSec ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setRunning(true)}
              >
                开始
              </button>
            ) : null}

            {!running && secondsLeft > 0 && secondsLeft < totalSec ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setRunning(true)}
              >
                继续
              </button>
            ) : null}

            {running ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setRunning(false)}
              >
                暂停
              </button>
            ) : null}

            {secondsLeft !== totalSec || running ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={reset}
              >
                重置
              </button>
            ) : null}

            {window.taskdesk?.minimizeToTray ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={minimizeToTray}
                title="隐藏窗口到托盘，计时会继续"
              >
                收到托盘
              </button>
            ) : null}

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onClose}
            >
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
