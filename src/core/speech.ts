import { soundEngine } from './audio';

class SpeechEngine {
  private jaVoice: SpeechSynthesisVoice | null = null;
  private initialized = false;
  private generationId = 0;
  private activeTimeoutId: number | null = null;

  private clearActiveTimeout(): void {
    if (this.activeTimeoutId !== null) {
      window.clearTimeout(this.activeTimeoutId);
      this.activeTimeoutId = null;
    }
  }

  private loadVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return;
    this.initialized = true;

    const jaVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ja'));
    if (jaVoices.length === 0) {
      this.jaVoice = null;
      return;
    }

    // Prefer friendly female / high-clarity Japanese voices when available
    const preferred =
      jaVoices.find((v) => /nanami|kyoko|haruka|ayumi|o-ren|google/i.test(v.name)) ??
      jaVoices.find((v) => v.localService) ??
      jaVoices[0];
    this.jaVoice = preferred;
  }

  public init(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this.loadVoices();
    window.speechSynthesis.onvoiceschanged = () => {
      this.loadVoices();
    };
  }

  public getStatus(): { supported: boolean; hasJapaneseVoice: boolean; voiceName: string } {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return { supported: false, hasJapaneseVoice: false, voiceName: 'みたいおう' };
    }
    if (!this.initialized) this.loadVoices();
    return {
      supported: true,
      hasJapaneseVoice: Boolean(this.jaVoice),
      voiceName: this.jaVoice ? this.jaVoice.name : 'たんまつにおんせいなし',
    };
  }

  public stop(): void {
    ++this.generationId;
    this.clearActiveTimeout();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public speakChar(char: string, pitchHint = 660): void {
    soundEngine.playPop(pitchHint);
    if (char === 'ー') {
      return;
    }
    // Map small kana to speakable sound for single-key taps
    const smallMap: Record<string, string> = {
      ぁ: 'あ',
      ぃ: 'い',
      ぅ: 'う',
      ぇ: 'え',
      ぉ: 'お',
      ゃ: 'や',
      ゅ: 'ゆ',
      ょ: 'よ',
      っ: 'つ',
    };
    const spoken = smallMap[char] ?? char;
    this.speakRaw(spoken, { rate: 1.05, pitch: 1.18 });
  }

  public speakWord(
    word: string,
    callbacks?: { onStart?: () => void; onEnd?: () => void }
  ): void {
    if (!word.trim()) {
      this.stop();
      callbacks?.onEnd?.();
      return;
    }
    const started = this.speakRaw(word, {
      rate: 0.92,
      pitch: 1.12,
      onStart: callbacks?.onStart,
      onEnd: callbacks?.onEnd,
    });
    if (!started) {
      // Fallback chime if TTS unavailable
      const gen = this.generationId;
      callbacks?.onStart?.();
      if (gen !== this.generationId) return;
      soundEngine.playSparkle();
      this.activeTimeoutId = window.setTimeout(() => {
        if (gen !== this.generationId) return;
        this.clearActiveTimeout();
        callbacks?.onEnd?.();
      }, 500);
    }
  }

  private speakRaw(
    text: string,
    opts: {
      rate: number;
      pitch: number;
      onStart?: () => void;
      onEnd?: () => void;
    }
  ): boolean {
    const gen = ++this.generationId;
    this.clearActiveTimeout();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    if (soundEngine.getVolume() <= 0) {
      opts.onStart?.();
      if (gen !== this.generationId) return true;
      this.activeTimeoutId = window.setTimeout(() => {
        if (gen !== this.generationId) return;
        this.clearActiveTimeout();
        opts.onEnd?.();
      }, 220);
      return true;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }
    if (!this.initialized) this.loadVoices();

    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ja-JP';
      if (this.jaVoice) {
        utter.voice = this.jaVoice;
      }
      utter.rate = opts.rate;
      utter.pitch = opts.pitch;
      utter.volume = Math.min(1, soundEngine.getVolume());

      let finished = false;
      const done = () => {
        if (gen !== this.generationId) return;
        if (finished) return;
        finished = true;
        this.clearActiveTimeout();
        opts.onEnd?.();
      };

      utter.onstart = () => {
        if (gen !== this.generationId || finished) return;
        opts.onStart?.();
      };
      utter.onend = done;
      utter.onerror = done;

      // Safety timeout in case Chromium fails to fire onend
      this.activeTimeoutId = window.setTimeout(done, Math.max(2500, text.length * 420));
      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      this.clearActiveTimeout();
      return false;
    }
  }
}

export const speechEngine = new SpeechEngine();
