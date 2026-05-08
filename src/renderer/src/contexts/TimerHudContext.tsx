import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type TimerHudContextValue = {
  setPomodoroLine: (s: string | null) => void;

  setCountdownLine: (s: string | null) => void;

  peekLine: string;
};

const TimerHudContext = createContext<TimerHudContextValue | null>(null);

export function TimerHudProvider({ children }: { children: ReactNode }): JSX.Element {
  const [pomodoroLine, setPomodoroLineState] = useState<string | null>(null);

  const [countdownLine, setCountdownLineState] = useState<string | null>(null);

  const setPomodoroLine = useCallback((s: string | null) => {
    setPomodoroLineState(s);
  }, []);

  const setCountdownLine = useCallback((s: string | null) => {
    setCountdownLineState(s);
  }, []);

  const peekLine = useMemo(() => {
    if (pomodoroLine) return pomodoroLine;

    if (countdownLine) return countdownLine;

    return "TaskDesk";
  }, [pomodoroLine, countdownLine]);

  const value = useMemo(
    () => ({
      setPomodoroLine,

      setCountdownLine,

      peekLine,
    }),

    [setPomodoroLine, setCountdownLine, peekLine],
  );

  return (
    <TimerHudContext.Provider value={value}>{children}</TimerHudContext.Provider>
  );
}

export function useTimerHud(): TimerHudContextValue {
  const v = useContext(TimerHudContext);

  if (!v) {
    throw new Error("useTimerHud must be used within TimerHudProvider");
  }

  return v;
}

/** 贴顶细条：根据窗口高度判断（与主进程 peek 高度配合） */
export function useWindowPeek(threshold = 36): boolean {
  const [peek, setPeek] = useState(false);

  useEffect(() => {
    function measure(): void {
      setPeek(window.innerHeight <= threshold);
    }

    measure();

    window.addEventListener("resize", measure);

    return () => window.removeEventListener("resize", measure);
  }, [threshold]);

  return peek;
}
