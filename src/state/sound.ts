import { preferences } from "./store.ts";

export type Sound = "card" | "draw" | "splash" | "turn" | "wrong" | "tick" | "win" | "lose";

let context: AudioContext | null = null;

/** Browsers allow sound only after a tap or key press, so the first one opens the output. */
export function unlockSound(): void {
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
}

function tone(
  audio: AudioContext,
  frequency: number,
  delay: number,
  length: number,
  volume: number,
  type: OscillatorType = "triangle",
): void {
  const start = audio.currentTime + delay;
  const oscillator = new OscillatorNode(audio, { type, frequency });
  const gain = new GainNode(audio, { gain: 0 });
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + length);
}

/** Filtered noise: paper when high and short, water when low and long. */
function noise(
  audio: AudioContext,
  from: number,
  to: number,
  length: number,
  volume: number,
): void {
  const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * length), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const start = audio.currentTime;
  const source = new AudioBufferSourceNode(audio, { buffer });
  const filter = new BiquadFilterNode(audio, { type: "bandpass", frequency: from, Q: 0.8 });
  filter.frequency.exponentialRampToValueAtTime(to, start + length);
  const gain = new GainNode(audio, { gain: volume });
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(start);
}

const PLAYERS: Record<Sound, (audio: AudioContext) => void> = {
  card: (audio) => noise(audio, 3200, 1400, 0.07, 0.35),
  draw: (audio) => noise(audio, 1800, 3600, 0.12, 0.18),
  splash: (audio) => {
    noise(audio, 2400, 260, 0.75, 0.4);
    [523, 659, 784, 1047].forEach((frequency, i) => {
      tone(audio, frequency, i * 0.07, 0.35, 0.12);
    });
  },
  turn: (audio) => {
    tone(audio, 587, 0, 0.5, 0.14, "sine");
    tone(audio, 880, 0.12, 0.6, 0.12, "sine");
  },
  wrong: (audio) => tone(audio, 150, 0, 0.16, 0.2),
  tick: (audio) => tone(audio, 1100, 0, 0.05, 0.08, "square"),
  win: (audio) => {
    [392, 523, 659, 784, 659, 784, 1047].forEach((frequency, i) => {
      tone(audio, frequency, i * 0.12, 0.45, 0.15);
    });
  },
  lose: (audio) => {
    [440, 392, 330].forEach((frequency, i) => {
      tone(audio, frequency, i * 0.18, 0.5, 0.12);
    });
  },
};

export function playSound(sound: Sound): void {
  if (!preferences.get().sound || context?.state !== "running") return;
  PLAYERS[sound](context);
}

export function vibrate(pattern: number | number[]): void {
  if (!preferences.get().vibration || !navigator.userActivation?.hasBeenActive) return;
  navigator.vibrate?.(pattern);
}
