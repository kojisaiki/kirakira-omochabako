import { soundEngine } from './audio';

class SpeechEngine {
  private jaVoice: SpeechSynthesisVoice | null = null;
  private initialized = false;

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
      callbacks?.onStart?.();
      soundEngine.playSparkle();
      window.setTimeout(() => callbacks?.onEnd?.(), 500);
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
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }
    if (!this.initialized) this.loadVoices();

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ja-JP';
      if (this.jaVoice) {
        utter.voice = this.jaVoice;
      }
      utter.rate = opts.rate;
      utter.pitch = opts.pitch;
      utter.volume = Math.max(0.1, soundEngine.getVolume());

      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        opts.onEnd?.();
      };

      utter.onstart = () => opts.onStart?.();
      utter.onend = done;
      utter.onerror = done;

      window.speechSynthesis.speak(utter);

      // Safety timeout in case Chromium fails to fire onend
      window.setTimeout(done, Math.max(2500, text.length * 420));
      return true;
    } catch {
      return false;
    }
  }
}

export const speechEngine = new SpeechEngine();
