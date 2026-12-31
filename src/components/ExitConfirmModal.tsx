import { useState } from 'react';
import { soundEngine } from '../core/audio';

interface ExitConfirmModalProps {
  toyName: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ExitConfirmModal({ toyName, onCancel, onConfirm }: ExitConfirmModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-modal-title"
      onClick={onCancel}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        {imgFailed ? (
          <div className="exit-modal-emoji" aria-hidden="true">🏠✨</div>
        ) : <div aria-hidden="true" style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
          <img
            src="./sprites/princess-idle.png"
            alt=""
            draggable={false}
            onError={() => setImgFailed(true)}
            style={{ height: 108, width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 6px 12px rgba(175, 80, 155, 0.25))', pointerEvents: 'none', userSelect: 'none' }}
          />
        </div>}
        <h2 id="exit-modal-title" className="exit-modal-title">
          おへやに もどる？
        </h2>
        <p className="exit-modal-sub">「{toyName}」を おしまいに するかな？</p>
        <div className="exit-modal-actions">
          <button
            type="button"
            className="glossy-btn btn-stay"
            onClick={() => {
              soundEngine.playPop(720);
              onCancel();
            }}
          >
            ✨ まだ あそぶ
          </button>
          <button
            type="button"
            className="glossy-btn btn-confirm-exit"
            onClick={() => {
              soundEngine.playSparkle();
              onConfirm();
            }}
          >
            🏠 もどる（OK）
          </button>
        </div>
      </div>
    </div>
  );
}
