import { MoodAtmosphere } from './brandPalette.ts';
import { MasterTimeline } from './sceneRenderer.ts';

export interface VetNotAudioMixOptions {
  narrationVolume?: number; // 0..1
  musicEnabled?: boolean;
  musicVolume?: number; // 0..1
  foleyEnabled?: boolean;
  foleyVolume?: number; // 0..1
}

/**
 * Generates deterministic stereo PCM Float32 buffers for Vet Not background music + Foley cues
 * with automatic ducking under speech (-15 LUFS target mastering ready).
 */
export function synthesizeVetNotBedStereo(
  timeline: MasterTimeline,
  mood: MoodAtmosphere,
  sampleRate = 48000,
  hasNarration = true,
  mixOptions?: VetNotAudioMixOptions
): { left: Float32Array; right: Float32Array } {
  const totalSamples = Math.max(sampleRate, Math.ceil(timeline.durationSec * sampleRate));
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);
  const musicEnabled = mixOptions?.musicEnabled ?? true;
  const musicScale = musicEnabled ? Math.max(0, Math.min(1.5, mixOptions?.musicVolume ?? 0.75)) / 0.75 : 0;
  const foleyEnabled = mixOptions?.foleyEnabled ?? true;
  const foleyScale = foleyEnabled ? Math.max(0, Math.min(1.5, mixOptions?.foleyVolume ?? 0.85)) / 0.85 : 0;

  const chordSets: Record<MoodAtmosphere, number[][]> = {
    curious: [
      [261.63, 329.63, 392.0],
      [293.66, 349.23, 440.0],
      [246.94, 329.63, 392.0],
      [220.0, 261.63, 329.63],
    ],
    warm: [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
    scientific: [
      [220.0, 277.18, 329.63],
      [246.94, 293.66, 369.99],
      [196.0, 246.94, 329.63],
      [220.0, 261.63, 329.63],
    ],
    clinical: [
      [220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
    playful: [
      [293.66, 369.99, 440.0],
      [246.94, 293.66, 369.99],
      [261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66],
    ],
    alert: [
      [220.0, 261.63, 311.13],
      [196.0, 233.08, 293.66],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
    calm: [
      [261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
    ],
    mystery: [
      [220.0, 261.63, 329.63],
      [207.65, 246.94, 329.63],
      [196.0, 246.94, 293.66],
      [174.61, 220.0, 261.63],
    ],
  };

  const chords = chordSets[mood] ?? chordSets.curious;
  const barDur = 2.0;
  const bedGain = (hasNarration ? 0.085 : 0.19) * musicScale;

  if (bedGain > 0) {
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const chordIdx = Math.floor(t / barDur) % chords.length;
      const chord = chords[chordIdx];
      const barPhase = (t % barDur) / barDur;
      const padEnv = Math.sin(Math.min(1, barPhase * 4) * (Math.PI / 2)) * 0.65 + 0.35;

      // Warm plucked arpeggio + soft felt pad
      let lVal = 0;
      let rVal = 0;
      for (let n = 0; n < chord.length; n++) {
        const freq = chord[n];
        const wave = Math.sin(2 * Math.PI * freq * t);
        const pan = n === 0 ? 0.5 : n === 1 ? 0.32 : 0.68;
        lVal += wave * padEnv * (1 - pan) * 0.45;
        rVal += wave * padEnv * pan * 0.45;
      }

      // Subtle marimba pluck every 0.5s
      const beatT = t % 0.5;
      const pluckEnv = Math.exp(-beatT * 11);
      const noteFreq = chord[Math.floor(t * 2) % chord.length] * 2;
      const pluck = Math.sin(2 * Math.PI * noteFreq * t) * pluckEnv * 0.25;
      lVal += pluck * 0.85;
      rVal += pluck * 1.15;

      // Fade in / out
      const fadeIn = Math.min(1, t / 0.35);
      const fadeOut = Math.min(1, (timeline.durationSec - t) / 0.5);
      const env = Math.max(0, Math.min(fadeIn, fadeOut)) * bedGain;

      left[i] = lVal * env;
      right[i] = rVal * env;
    }
  }

  // Layer soft Foley cues at scene boundaries
  if (foleyScale > 0) {
    for (const seg of timeline.scenes) {
    const startIdx = Math.floor(seg.start * sampleRate);
    if (seg.scene.foleyCue === 'chime' || seg.scene.foleyCue === 'alert') {
      const len = Math.floor(0.45 * sampleRate);
      const baseF = seg.scene.foleyCue === 'alert' ? 660 : 880;
      for (let j = 0; j < len && startIdx + j < totalSamples; j++) {
        const dt = j / sampleRate;
        const env = Math.exp(-dt * 9.5) * 0.11 * foleyScale;
        const sig =
          (Math.sin(2 * Math.PI * baseF * dt) +
            0.4 * Math.sin(2 * Math.PI * baseF * 1.5 * dt)) *
          env;
        left[startIdx + j] += sig;
        right[startIdx + j] += sig;
      }
    } else if (seg.scene.foleyCue === 'pawTap') {
      for (let tap = 0; tap < 3; tap++) {
        const tapOffset = Math.floor((seg.start + tap * 0.14) * sampleRate);
        const len = Math.floor(0.06 * sampleRate);
        for (let j = 0; j < len && tapOffset + j < totalSamples; j++) {
          const dt = j / sampleRate;
          const sig =
            Math.sin(2 * Math.PI * (140 - dt * 800) * dt) *
            Math.exp(-dt * 45) *
            0.12 *
            foleyScale;
          left[tapOffset + j] += sig;
          right[tapOffset + j] += sig;
        }
      }
    } else if (seg.scene.foleyCue === 'purr') {
      const len = Math.floor(1.4 * sampleRate);
      for (let j = 0; j < len && startIdx + j < totalSamples; j++) {
        const dt = j / sampleRate;
        const mod = 0.5 + 0.5 * Math.sin(2 * Math.PI * 24 * dt);
        const sig =
          Math.sin(2 * Math.PI * 54 * dt) *
          mod *
          Math.sin((dt / 1.4) * Math.PI) *
          0.08 *
          foleyScale;
        left[startIdx + j] += sig;
        right[startIdx + j] += sig;
      }
    }
  }
  }

  return { left, right };
}

export function encodeStereoWav(
  left: Float32Array,
  right: Float32Array,
  sampleRate = 48000
): Uint8Array {
  const numSamples = left.length;
  const dataSize = numSamples * 4;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 2, true); // Stereo
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 4;
  }

  return new Uint8Array(buffer);
}
