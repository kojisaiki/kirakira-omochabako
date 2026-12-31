import { soundEngine } from '../core/audio';

interface ExitConfirmModalProps {
  toyName: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ExitConfirmModal({ toyName, onCancel, onConfirm }: ExitConfirmModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-modal-title"
      onClick={onCancel}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="exit-modal-emoji" aria-hidden="true">
          🏠✨
        </div>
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
