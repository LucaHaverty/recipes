import { BellRing, Timer as TimerIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { clockText, prepareAlarm, ringEnded, startTimer, stopTimer, useTimers } from "@/lib/timers";

/** Every running timer, on every page. Renders nothing when there are none. */
export function TimerBar() {
  const timers = useTimers();
  const [now, setNow] = useState(Date.now);
  const running = timers.length > 0;
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      setNow(Date.now());
      ringEnded();
    };
    tick();
    const interval = setInterval(tick, 500);
    // A reload loses the sound that starting the timer prepared, so the next tap does it again.
    window.addEventListener("pointerup", prepareAlarm);
    return () => {
      clearInterval(interval);
      window.removeEventListener("pointerup", prepareAlarm);
    };
  }, [running]);
  if (!running) return null;
  return (
    <section aria-label="Timers" className="border-t border-line bg-raised print:hidden">
      <ul className="mx-auto flex max-w-7xl flex-col px-4 lg:px-8">
        {timers.map((timer) => {
          const done = timer.endsAt <= now;
          return (
            <li key={timer.id} className="flex min-h-12 items-center gap-3">
              {done && <BellRing aria-hidden className="size-5 shrink-0 text-warn" />}
              <span className="min-w-0 flex-1 truncate">{timer.label}</span>
              <span role={done ? "alert" : "timer"} className="font-semibold tabular-nums">
                {done ? "Time is up" : clockText((timer.endsAt - now) / 1000)}
              </span>
              <Button
                variant="ghost"
                onClick={() => {
                  stopTimer(timer.id);
                }}
              >
                {done ? "Dismiss" : "Stop"}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Starts a timer for a step. Several can run at once. */
export function TimerButton({ label, minutes }: { label: string; minutes: number }) {
  return (
    <Button
      onClick={() => {
        startTimer(label, minutes);
      }}
    >
      <TimerIcon aria-hidden className="size-4" />
      Start {Number(minutes.toFixed(1))} min timer
    </Button>
  );
}
