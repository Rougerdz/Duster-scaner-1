import type { WarningSoundId } from '../types';

let sharedCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtor();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
): void {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.002, gainPeak), now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playWarningSound(soundId: WarningSoundId, volume = 0.75): void {
  const ctx = getCtx();
  if (!ctx) return;
  const v = Math.min(1, Math.max(0.05, volume)) * 0.35;

  switch (soundId) {
    case 1:
      // Classic European Dashboard Gong (warm two-note chime)
      playTone(ctx, 659.25, 0, 0.28, 'sine', v);
      playTone(ctx, 880, 0.14, 0.36, 'triangle', v * 0.85);
      break;
    case 2:
      // Dual Diagnostic Beep
      playTone(ctx, 1046.5, 0, 0.12, 'square', v * 0.55);
      playTone(ctx, 1318.5, 0.16, 0.16, 'square', v * 0.55);
      break;
    case 3:
      // Critical Overheat / Voltage Siren Pulse
      playTone(ctx, 980, 0, 0.12, 'sawtooth', v * 0.5);
      playTone(ctx, 1380, 0.13, 0.12, 'sawtooth', v * 0.55);
      playTone(ctx, 980, 0.26, 0.14, 'sawtooth', v * 0.5);
      break;
    case 4:
      // Soft Digital Cockpit Telemetry Pulse
      playTone(ctx, 523.25, 0, 0.14, 'sine', v * 0.8);
      playTone(ctx, 783.99, 0.11, 0.22, 'sine', v * 0.75);
      break;
  }
}
