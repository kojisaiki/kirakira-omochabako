import { useRef, useState } from 'react';

interface SleepOverlayProps {
  onUnlock: () => void;
}

export function SleepOverlay({ onUnlock }: SleepOverlayProps) {
  const [holding, setHolding] = useState(false);
  const timerRef = useRef<number | null>(null);

  const startHold = () => {
    setHolding(true);
    timerRef.current = window.setTimeout(() => {
      setHolding(false);
      onUnlock();
    }, 1500);
  };

  const cancelHold = () => {
    setHolding(false);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  return (
    <div className="sleep-overlay" role="dialog" aria-modal="true">
      <div className="sleep-moon" aria-hidden="true">
        🌙✨
      </div>
      <h1 className="sleep-title">きょうは おしまい！</h1>
      <p className="sleep-sub">たのしかったね。また あそぼうね 🌟</p>
      <button
        type="button"
        className="glossy-btn"
        style={{
          padding: '12px 24px',
          background: holding ? 'rgba(255, 209, 102, 0.45)' : 'rgba(255, 255, 255, 0.18)',
          border: '2px solid rgba(255, 255, 255, 0.5)',
          color: '#ffffff',
          fontSize: '15px',
        }}
        onPointerDown={startHold}
        onPointerUp={cancelHold}
        onPointerLeave={cancelHold}
        onPointerCancel={cancelHold}
      >
        {holding ? 'かいじょ しています…' : 'おうちのひと：ながおしで かいじょ'}
      </button>
    </div>
  );
}
