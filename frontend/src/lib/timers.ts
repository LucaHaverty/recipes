import { stored } from "./stored";

/** `rang` is set once the alarm has sounded, so reloading does not ring it again. */
type Timer = { id: number; label: string; endsAt: number; rang: boolean };

const timers = stored<Timer[]>("timers", []);
export const useTimers = timers.use;

let audio: AudioContext | undefined;

/** Phones only allow sound that began with a tap, so call this on one, well before the alarm. */
export function prepareAlarm() {
  audio ??= new AudioContext();
  void audio.resume();
}

export function startTimer(label: string, minutes: number) {
  prepareAlarm();
  const id = Math.max(0, ...timers.get().map((t) => t.id)) + 1;
  timers.set([...timers.get(), { id, label, endsAt: Date.now() + minutes * 60_000, rang: false }]);
}

export function stopTimer(id: number) {
  timers.set(timers.get().filter((t) => t.id !== id));
}

/** Sounds the alarm of every timer that just ended. Call it once a second. */
export function ringEnded() {
  const ended = timers.get().filter((t) => !t.rang && t.endsAt <= Date.now());
  if (ended.length === 0) return;
  timers.set(timers.get().map((t) => (ended.includes(t) ? { ...t, rang: true } : t)));
  // Missing on iPhones.
  (navigator as { vibrate?: Navigator["vibrate"] }).vibrate?.([400, 200, 400, 200, 400]);
  if (!audio) return;
  for (let beep = 0; beep < 6; beep++) {
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const at = audio.currentTime + beep * 0.5;
    tone.frequency.value = 880;
    volume.gain.setValueAtTime(0.3, at);
    volume.gain.setValueAtTime(0, at + 0.25);
    tone.connect(volume).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 0.3);
  }
}

/** 95 seconds is "1:35". */
export function clockText(seconds: number) {
  const left = Math.max(0, Math.ceil(seconds));
  const parts = [Math.floor(left / 60) % 60, left % 60].map((n) => String(n).padStart(2, "0"));
  const hours = Math.floor(left / 3600);
  return hours > 0 ? `${hours}:${parts.join(":")}` : `${Math.floor(left / 60)}:${parts[1] ?? ""}`;
}
