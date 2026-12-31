import type { PianoInstrument } from './types';

export interface NoteVoice {
  stop: () => void;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private volume = 0.8;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setVolume(vol: number): void {
    this.volume = Math.min(1, Math.max(0, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public playPop(pitch = 660): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.45, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playSparkle(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const notes = [1046.5, 1318.5, 1568.0, 2093.0];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.28);
    });
  }

  public playJump(isDouble = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isDouble ? 'triangle' : 'sine';
    const startFreq = isDouble ? 520 : 340;
    const endFreq = isDouble ? 980 : 680;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.16);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playBounce(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playGem(comboIndex = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const base = scale[comboIndex % scale.length];
    const now = ctx.currentTime;

    [base, base * 1.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.05);
      gain.gain.setValueAtTime(0.001, now + i * 0.05);
      gain.gain.linearRampToValueAtTime(0.22, now + i * 0.05 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.26);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.28);
    });
  }

  public playBubble(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.26);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const melody = [
      { f: 523.25, t: 0, d: 0.16 },
      { f: 659.25, t: 0.12, d: 0.16 },
      { f: 783.99, t: 0.24, d: 0.16 },
      { f: 1046.5, t: 0.38, d: 0.55 },
      { f: 1318.5, t: 0.38, d: 0.55 },
    ];
    const base = ctx.currentTime;
    for (const n of melody) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, base + n.t);
      gain.gain.setValueAtTime(0.001, base + n.t);
      gain.gain.linearRampToValueAtTime(0.22, base + n.t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, base + n.t + n.d);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(base + n.t);
      osc.stop(base + n.t + n.d + 0.04);
    }
  }

  public playPianoNote(
    freq: number,
    instrument: PianoInstrument,
    autoStopSec?: number
  ): NoteVoice {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      return { stop: () => {} };
    }
    const now = ctx.currentTime;
    const voiceGain = ctx.createGain();
    voiceGain.connect(this.masterGain);

    const oscs: OscillatorNode[] = [];
    let naturalDecay = 1.4;

    if (instrument === 'piano') {
      naturalDecay = 1.6;
      const partials: Array<[number, OscillatorType, number]> = [
        [1, 'triangle', 0.42],
        [2, 'sine', 0.18],
        [3, 'sine', 0.07],
      ];
      voiceGain.gain.setValueAtTime(0.001, now);
      voiceGain.gain.linearRampToValueAtTime(0.65, now + 0.012);
      voiceGain.gain.exponentialRampToValueAtTime(0.18, now + 0.35);
      voiceGain.gain.exponentialRampToValueAtTime(0.001, now + naturalDecay);

      for (const [mult, type, amp] of partials) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq * mult, now);
        g.gain.value = amp;
        osc.connect(g);
        g.connect(voiceGain);
        osc.start(now);
        oscs.push(osc);
      }
    } else if (instrument === 'orgel') {
      naturalDecay = 2.0;
      const partials: Array<[number, OscillatorType, number]> = [
        [1, 'sine', 0.4],
        [2, 'sine', 0.22],
        [4, 'sine', 0.1],
      ];
      voiceGain.gain.setValueAtTime(0.001, now);
      voiceGain.gain.linearRampToValueAtTime(0.55, now + 0.006);
      voiceGain.gain.exponentialRampToValueAtTime(0.001, now + naturalDecay);

      for (const [mult, type, amp] of partials) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq * mult, now);
        g.gain.value = amp;
        osc.connect(g);
        g.connect(voiceGain);
        osc.start(now);
        oscs.push(osc);
      }
    } else if (instrument === 'marimba') {
      naturalDecay = 0.52;
      const partials: Array<[number, OscillatorType, number]> = [
        [1, 'sine', 0.55],
        [4, 'sine', 0.14],
      ];
      voiceGain.gain.setValueAtTime(0.001, now);
      voiceGain.gain.linearRampToValueAtTime(0.75, now + 0.008);
      voiceGain.gain.exponentialRampToValueAtTime(0.001, now + naturalDecay);

      for (const [mult, type, amp] of partials) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq * mult, now);
        g.gain.value = amp;
        osc.connect(g);
        g.connect(voiceGain);
        osc.start(now);
        oscs.push(osc);
      }
    } else {
      // magic synth
      naturalDecay = 1.5;
      voiceGain.gain.setValueAtTime(0.001, now);
      voiceGain.gain.linearRampToValueAtTime(0.42, now + 0.05);
      voiceGain.gain.exponentialRampToValueAtTime(0.18, now + 0.45);
      voiceGain.gain.exponentialRampToValueAtTime(0.001, now + naturalDecay);

      [-6, 6].forEach((detune) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(detune, now);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(freq * 4.5, now);
        filter.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.7);
        g.gain.value = 0.25;
        osc.connect(filter);
        filter.connect(g);
        g.connect(voiceGain);
        osc.start(now);
        oscs.push(osc);
      });
    }

    let stopped = false;
    const stop = () => {
      if (stopped || !this.ctx) return;
      stopped = true;
      const t = this.ctx.currentTime;
      try {
        voiceGain.gain.cancelScheduledValues(t);
        voiceGain.gain.setValueAtTime(Math.max(0.001, voiceGain.gain.value), t);
        voiceGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        oscs.forEach((o) => {
          try {
            o.stop(t + 0.16);
          } catch {
            // already stopped
          }
        });
      } catch {
        // ignore
      }
    };

    const endSec = autoStopSec ? Math.min(autoStopSec, naturalDecay) : naturalDecay;
    window.setTimeout(() => {
      if (!stopped) {
        oscs.forEach((o) => {
          try {
            o.stop();
          } catch {
            // ignore
          }
        });
        stopped = true;
      }
    }, (endSec + 0.2) * 1000);

    return { stop };
  }
}

export const soundEngine = new SoundEngine();
