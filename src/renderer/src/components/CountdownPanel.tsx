import { useEffect, useRef, useState } from "react";

import { useTimerHud } from "../contexts/TimerHudContext";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function diffParts(
  target: number,
  now: number,
): { d: number; h: number; m: number; s: number; ended: boolean } {
  const ms = target - now;

  if (ms <= 0) return { d: 0, h: 0, m: 0, s: 0, ended: true };

  const total = Math.floor(ms / 1000);

  const d = Math.floor(total / 86400);

  const h = Math.floor((total % 86400) / 3600);

  const m = Math.floor((total % 3600) / 60);

  const s = total % 60;

  return { d, h, m, s, ended: false };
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

type CountdownProps = { compact?: boolean };

export default function CountdownPanel({ compact }: CountdownProps): JSX.Element {
  const { setCountdownLine } = useTimerHud();

  const defaultTarget = (): string => {
    const t = new Date();

    t.setHours(t.getHours() + 1, 0, 0, 0);

    const y = t.getFullYear();

    const mo = String(t.getMonth() + 1).padStart(2, "0");

    const da = String(t.getDate()).padStart(2, "0");

    const hh = String(t.getHours()).padStart(2, "0");

    const mm = String(t.getMinutes()).padStart(2, "0");

    return `${y}-${mo}-${da}T${hh}:${mm}`;
  };

  const [iso, setIso] = useState(defaultTarget);

  const [targetMs, setTargetMs] = useState(() => new Date(defaultTarget()).getTime());

  const [now, setNow] = useState(() => Date.now());

  const [hudArmed, setHudArmed] = useState(false);

  const [showReached, setShowReached] = useState(false);

  const notifiedRef = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);

    return () => window.clearInterval(id);
  }, []);

  const parts = diffParts(targetMs, now);

  useEffect(() => {
    if (!hudArmed || !parts.ended) return;

    if (notifiedRef.current) return;

    notifiedRef.current = true;

    setHudArmed(false);

    setShowReached(true);

    void ping("倒计时结束", "设定的时间已到。");
  }, [hudArmed, parts.ended]);

  useEffect(() => {
    if (!hudArmed || parts.ended) {
      setCountdownLine(null);

      return;
    }

    const { d, h, m, s } = parts;

    const line =
      d > 0
        ? `${d}天 ${pad(h)}:${pad(m)}:${pad(s)} · 倒计时`
        : `${pad(h)}:${pad(m)}:${pad(s)} · 倒计时`;

    setCountdownLine(line);
  }, [hudArmed, parts, setCountdownLine]);

  function apply(): void {
    const ms = new Date(iso).getTime();

    if (!Number.isFinite(ms)) return;

    notifiedRef.current = false;

    setShowReached(false);

    setHudArmed(true);

    setTargetMs(ms);
  }

  const d = parts.d;

  const h = parts.h;

  const m = parts.m;

  const s = parts.s;

  const mainReadout = showReached ? (
    <div className="countdown-hero-ended">已到达</div>
  ) : (
    <div className="countdown-hero-readout">
      {d > 0 ? (
        <span className="countdown-hero-days">
          {d}

          <span className="countdown-hero-unit">天</span>
        </span>
      ) : null}

      <span className="countdown-hero-clock font-tabular">
        {pad(h)}:{pad(m)}:{pad(s)}
      </span>
    </div>
  );

  const card = (
    <div className="countdown-card card">
      <div className="countdown-controls">
        <label className="countdown-field">
          <span className="muted">目标时间</span>

          <input type="datetime-local" value={iso} onChange={(e) => setIso(e.target.value)} />
        </label>

        <button type="button" className="btn-focus btn-focus-primary" onClick={apply}>
          开始倒计时
        </button>
      </div>

      {mainReadout}

      <p className="countdown-foot muted">到达目标时刻时将弹出系统通知。</p>
    </div>
  );

  if (compact) {
    return <div className="countdown-embed">{card}</div>;
  }

  return (
    <div>
      <h1 className="panel-title">倒计时</h1>

      <p className="panel-sub">设定日期与时间；主区域为大号剩余时钟。</p>

      {card}
    </div>
  );
}
