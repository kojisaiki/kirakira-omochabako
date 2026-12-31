import { soundEngine } from '../core/audio';

interface HomeButtonProps {
  onClick: () => void;
}

export function HomeButton({ onClick }: HomeButtonProps) {
  return (
    <button
      type="button"
      className="home-nav-btn"
      aria-label="おへやに もどる"
      onClick={() => {
        soundEngine.playPop(580);
        onClick();
      }}
    >
      <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true">
        <path
          d="M20 6 L6 19 H11 V33 H17 V24 H23 V33 H29 V19 H34 Z"
          fill="#ffffff"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
