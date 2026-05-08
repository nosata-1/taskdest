import { useEffect, useMemo, useRef, useState } from "react";

import { useTimerHud } from "../contexts/TimerHudContext";

type Phase = "idle" | "work" | "break";

const RING_R = 40;

const CIRC = 2 * Math.PI * RING_R;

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

type FocusProps = { compact?: boolean };

export default function FocusTimer({ compact }: FocusProps): JSX.Element {
  const { setPomodoroLine } = useTimerHud();

  const [workMin, setWorkMin] = useState(25);

  const [breakMin, setBreakMin] = useState(5);

  const [phase, setPhase] = useState<Phase>("idle");

  const [seconds, setSeconds] = useState(25 * 60);

  const [immersive, setImmersive] = useState(false);

  const phaseRef = useRef(phase);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const totalForRing = useMemo(() => {
    if (phase === "work") return workMin * 60;

    if (phase === "break") return breakMin * 60;

    return workMin * 60;
  }, [phase, workMin, breakMin]);

  const ringOffset = useMemo(() => {
    if (phase === "idle") return 0;

    const r = Math.max(0, Math.min(1, seconds / Math.max(1, totalForRing)));

    return CIRC * (1 - r);
  }, [phase, seconds, totalForRing]);

  useEffect(() => {
    if (phase === "idle") {
      setPomodoroLine(null);

      return;
    }

    const label = phase === "work" ? "专注" : "休息";

    setPomodoroLine(`${format(seconds)} · ${label}`);
  }, [phase, seconds, setPomodoroLine]);

  useEffect(() => {
    if (phase === "idle") return;

    const id = window.setInterval(() => {
      setSeconds((s) => {
        if (s > 1) return s - 1;

        const p = phaseRef.current;

        if (p === "work") {
          void ping("专注结束", "休息几分钟，保持节奏。");

          phaseRef.current = "break";

          setPhase("break");

          return breakMin * 60;
        }

        if (p === "break") {
          void ping("休息结束", "可以开始下一轮专注。");

          phaseRef.current = "idle";

          setPhase("idle");

          return workMin * 60;
        }

        return 0;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [phase, workMin, breakMin]);

  useEffect(() => {
    if (phase === "idle") {
      setSeconds(workMin * 60);
    }
  }, [phase, workMin]);

  function startWork(): void {
    phaseRef.current = "work";

    setPhase("work");

    setSeconds(workMin * 60);
  }

  function stop(): void {
    phaseRef.current = "idle";

    setPhase("idle");

    setSeconds(workMin * 60);
  }

  const label =
    phase === "work" ? "专注中" : phase === "break" ? "休息中" : "准备开始";

  const ringClass =
    phase === "work"
      ? "is-work"
      : phase === "break"
        ? "is-break"
        : "is-idle";

  const meta = (
    <div className="focus-timer-meta">
      <div className="focus-timer-meta-row">
        <label className="focus-timer-field">
          <span className="focus-timer-field-label">专注（分钟）</span>

          <input
            type="number"
            min={5}
            max={120}
            value={workMin}
            disabled={phase !== "idle"}
            onChange={(e) =>
              setWorkMin(
                Math.max(5, Math.min(120, Number(e.target.value) || 25)),
              )
            }
          />
        </label>

        <label className="focus-timer-field">
          <span className="focus-timer-field-label">休息（分钟）</span>

          <input
            type="number"
            min={1}
            max={30}
            value={breakMin}
            disabled={phase !== "idle"}
            onChange={(e) =>
              setBreakMin(Math.max(1, Math.min(30, Number(e.target.value) || 5)))
            }
          />
        </label>
      </div>

      <p className="focus-timer-hint muted">
        目标本轮 {workMin} min / 休息 {breakMin} min
      </p>
    </div>
  );

  const ringBlock = (
    <div className={`focus-timer-ring-host ${ringClass}`}>
      <svg className="focus-timer-svg" viewBox="0 0 100 100" aria-hidden="true">
        <circle
          className="focus-timer-ring-bg"
          cx="50"
          cy="50"
          r={RING_R}
          fill="none"
        />

        <circle
          className="focus-timer-ring-prog"
          cx="50"
          cy="50"
          r={RING_R}
          fill="none"
          strokeDasharray={`${CIRC} ${CIRC}`}
          strokeDashoffset={ringOffset}
          transform="rotate(-90 50 50)"
        />
      </svg>

      <div className="focus-timer-hero">
        <div className="focus-timer-hero-time">{format(seconds)}</div>

        <div className="focus-timer-hero-label">{label}</div>
      </div>
    </div>
  );

  const actions = (
    <div className="focus-timer-actions">
      {phase === "idle" ? (
        <button type="button" className="btn-focus btn-focus-primary" onClick={startWork}>
          开始专注
        </button>
      ) : (
        <button type="button" className="btn-focus btn-focus-secondary" onClick={stop}>
          停止并重置
        </button>
      )}

      <button
        type="button"
        className="btn-focus btn-focus-ghost"
        onClick={() => setImmersive((v) => !v)}
        disabled={phase === "idle"}
      >
        {immersive ? "退出沉浸" : "沉浸全屏"}
      </button>
    </div>
  );

  const inner = (
    <div className={`focus-timer-card ${compact ? "focus-timer-card--compact" : ""}`}>
      {!compact ? (
        <p className="focus-timer-lead muted">专注与休息交替；圆环表示本轮剩余比例。</p>
      ) : null}

      {ringBlock}

      {meta}

      {actions}
    </div>
  );

  if (immersive && phase !== "idle") {
    return (
      <>
        <div className="immersive immersive--focus">
          <div className={`focus-timer-ring-host immersive-ring ${ringClass}`}>
            <svg className="focus-timer-svg" viewBox="0 0 100 100" aria-hidden="true">
              <circle className="focus-timer-ring-bg" cx="50" cy="50" r={RING_R} fill="none" />

              <circle
                className="focus-timer-ring-prog"
                cx="50"
                cy="50"
                r={RING_R}
                fill="none"
                strokeDasharray={`${CIRC} ${CIRC}`}
                strokeDashoffset={ringOffset}
                transform="rotate(-90 50 50)"
              />
            </svg>

            <div className="focus-timer-hero focus-timer-hero--lg">
              <div className="focus-timer-hero-time">{format(seconds)}</div>

              <div className="focus-timer-hero-label">{label}</div>
            </div>
          </div>

          <div className="immersive-actions">
            <button type="button" className="btn-focus btn-focus-ghost" onClick={() => setImmersive(false)}>
              退出沉浸
            </button>

            <button type="button" className="btn-focus btn-focus-secondary" onClick={stop}>
              停止
            </button>
          </div>
        </div>

        <div style={{ display: "none" }} aria-hidden>
          {inner}
        </div>
      </>
    );
  }

  if (compact) {
    return <div className="focus-timer-embed">{inner}</div>;
  }

  return (
    <div>
      <h1 className="panel-title">沉浸学习</h1>

      {inner}
    </div>
  );
}
