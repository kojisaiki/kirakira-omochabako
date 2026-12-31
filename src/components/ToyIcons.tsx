import { useState } from 'react';

export function TiaraSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 84" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tiaraGold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff7b2" />
          <stop offset="55%" stopColor="#ffd166" />
          <stop offset="100%" stopColor="#e69d24" />
        </linearGradient>
      </defs>
      <path
        d="M20 72 L36 34 L64 52 L90 14 L116 52 L144 34 L160 72 Z"
        fill="url(#tiaraGold)"
        stroke="#ffffff"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <rect x="20" y="64" width="140" height="14" rx="7" fill="url(#tiaraGold)" stroke="#ffffff" strokeWidth="4" />
      <polygon points="90,34 100,48 90,62 80,48" fill="#ff74bc" stroke="#ffffff" strokeWidth="3" />
      <circle cx="58" cy="56" r="6" fill="#7dd3fc" stroke="#ffffff" strokeWidth="2.5" />
      <circle cx="122" cy="56" r="6" fill="#7dd3fc" stroke="#ffffff" strokeWidth="2.5" />
      <circle cx="90" cy="10" r="6" fill="#fff7b2" stroke="#ffffff" strokeWidth="2" />
      <circle cx="36" cy="30" r="5" fill="#fff7b2" stroke="#ffffff" strokeWidth="2" />
      <circle cx="144" cy="30" r="5" fill="#fff7b2" stroke="#ffffff" strokeWidth="2" />
    </svg>
  );
}

export function AiueoCardIcon() {
  return (
    <svg viewBox="0 0 240 210" aria-hidden="true">
      {/* Speech bubbles */}
      <ellipse cx="78" cy="48" rx="34" ry="22" fill="#ffffff" stroke="#f472b6" strokeWidth="4" />
      <circle cx="66" cy="48" r="3.5" fill="#f472b6" />
      <circle cx="78" cy="48" r="3.5" fill="#f472b6" />
      <circle cx="90" cy="48" r="3.5" fill="#f472b6" />
      <ellipse cx="174" cy="64" rx="24" ry="16" fill="#fff7d6" stroke="#f59e0b" strokeWidth="3.5" />
      <text x="174" y="70" textAnchor="middle" fontSize="16" fill="#f59e0b" fontWeight="900">
        ♪
      </text>

      {/* Block い (yellow top) */}
      <g transform="translate(96, 58) rotate(8)">
        <rect width="66" height="66" rx="16" fill="#ffe082" stroke="#d97706" strokeWidth="4" />
        <rect x="6" y="6" width="54" height="16" rx="8" fill="rgba(255,255,255,0.45)" />
        <text x="33" y="48" textAnchor="middle" fontSize="34" fontWeight="900" fill="#92400e">
          い
        </text>
      </g>

      {/* Block あ (pink left) */}
      <g transform="translate(42, 112) rotate(-7)">
        <rect width="74" height="74" rx="18" fill="#ff9ecb" stroke="#db2777" strokeWidth="4" />
        <rect x="6" y="6" width="62" height="18" rx="9" fill="rgba(255,255,255,0.45)" />
        <text x="37" y="53" textAnchor="middle" fontSize="38" fontWeight="900" fill="#9d174d">
          あ
        </text>
      </g>

      {/* Block う (blue right) */}
      <g transform="translate(124, 118) rotate(9)">
        <rect width="72" height="72" rx="18" fill="#93c5fd" stroke="#2563eb" strokeWidth="4" />
        <rect x="6" y="6" width="60" height="18" rx="9" fill="rgba(255,255,255,0.45)" />
        <text x="36" y="52" textAnchor="middle" fontSize="36" fontWeight="900" fill="#1e40af">
          う
        </text>
      </g>

      {/* Sparkles */}
      <text x="32" y="96" fontSize="22" fill="#ffe066">✦</text>
      <text x="196" y="114" fontSize="20" fill="#ffffff">★</text>
    </svg>
  );
}

function PrincessCardFallbackSvg() {
  return (
    <svg viewBox="0 0 240 210" aria-hidden="true">
      {/* Castle silhouette */}
      <g opacity="0.72" transform="translate(148, 80)">
        <rect x="12" y="42" width="52" height="58" rx="4" fill="#ffe8f5" stroke="#e89cc8" strokeWidth="3" />
        <rect x="26" y="22" width="24" height="32" fill="#ffe8f5" stroke="#e89cc8" strokeWidth="3" />
        <polygon points="38,2 22,26 54,26" fill="#ff8ec7" />
        <polygon points="18,22 6,44 30,44" fill="#c084fc" />
        <polygon points="58,22 46,44 70,44" fill="#c084fc" />
        <rect x="32" y="76" width="12" height="24" rx="6" fill="#f472b6" />
      </g>

      {/* Floating gems */}
      <polygon points="44,68 58,82 44,96 30,82" fill="#7dd3fc" stroke="#ffffff" strokeWidth="3" />
      <polygon points="178,42 192,56 178,70 164,56" fill="#f472b6" stroke="#ffffff" strokeWidth="3" />
      <text x="198" y="38" fontSize="24" fill="#ffe066">★</text>

      {/* Cute Chibi Princess */}
      <g transform="translate(52, 24)">
        {/* Hair back */}
        <ellipse cx="62" cy="64" rx="42" ry="40" fill="#f6c453" stroke="#b46a20" strokeWidth="3.5" />
        {/* Dress */}
        <path
          d="M38 98 L86 98 L104 152 Q62 168 20 152 Z"
          fill="#ff7ec4"
          stroke="#c22d7c"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path d="M40 124 Q62 134 84 124 L96 150 Q62 162 28 150 Z" fill="#ffb8e0" opacity="0.85" />
        {/* Arms */}
        <path d="M42 104 Q20 100 14 88" fill="none" stroke="#ffe0c8" strokeWidth="11" strokeLinecap="round" />
        <path d="M82 104 Q104 94 112 78" fill="none" stroke="#ffe0c8" strokeWidth="11" strokeLinecap="round" />
        {/* Head */}
        <circle cx="62" cy="62" r="32" fill="#ffe5d0" stroke="#b46a20" strokeWidth="3" />
        {/* Bangs */}
        <path
          d="M30 58 Q36 28 62 28 Q88 28 94 58 Q80 46 62 52 Q44 46 30 58 Z"
          fill="#ffd166"
          stroke="#b46a20"
          strokeWidth="3"
        />
        {/* Eyes & cheeks */}
        <circle cx="50" cy="66" r="5" fill="#5c2d4a" />
        <circle cx="74" cy="66" r="5" fill="#5c2d4a" />
        <circle cx="48.5" cy="64" r="2" fill="#ffffff" />
        <circle cx="72.5" cy="64" r="2" fill="#ffffff" />
        <ellipse cx="42" cy="74" rx="5.5" ry="3.2" fill="#ff9ebb" opacity="0.7" />
        <ellipse cx="82" cy="74" rx="5.5" ry="3.2" fill="#ff9ebb" opacity="0.7" />
        <path d="M55 76 Q62 84 69 76" fill="none" stroke="#c23b68" strokeWidth="3" strokeLinecap="round" />
        {/* Tiara */}
        <path
          d="M42 34 L48 16 L58 26 L62 12 L66 26 L76 16 L82 34 Z"
          fill="#ffe066"
          stroke="#d97706"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="62" cy="26" r="3.5" fill="#ff5ca8" />
        {/* Shoes */}
        <ellipse cx="48" cy="160" rx="8" ry="5" fill="#ec4899" />
        <ellipse cx="76" cy="158" rx="8" ry="5" fill="#ec4899" />
      </g>
    </svg>
  );
}

function PrincessCardBackdropSvg() {
  return (
    <svg
      viewBox="0 0 240 210"
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 0, pointerEvents: 'none' }}
    >
      <defs>
        <radialGradient id="princessCardGlow" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="#fff6fb" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#ffd6ec" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffd6ec" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft glow behind princess */}
      <ellipse cx="120" cy="116" rx="100" ry="88" fill="url(#princessCardGlow)" />

      {/* Fairytale castle (right) */}
      <g opacity="0.78" transform="translate(150, 62)">
        <rect x="12" y="50" width="56" height="70" rx="5" fill="#ffe8f5" stroke="#e89cc8" strokeWidth="3" />
        <rect x="27" y="26" width="26" height="36" fill="#ffe8f5" stroke="#e89cc8" strokeWidth="3" />
        <rect x="0" y="40" width="18" height="40" fill="#fff0f8" stroke="#e89cc8" strokeWidth="3" />
        <rect x="62" y="40" width="18" height="40" fill="#fff0f8" stroke="#e89cc8" strokeWidth="3" />
        <polygon points="40,0 23,30 57,30" fill="#ff8ec7" />
        <polygon points="9,18 -3,44 21,44" fill="#c084fc" />
        <polygon points="71,18 59,44 83,44" fill="#c084fc" />
        <line x1="40" y1="0" x2="40" y2="-10" stroke="#e89cc8" strokeWidth="2" />
        <polygon points="40,-10 52,-6 40,-2" fill="#ffe066" />
        <rect x="33" y="94" width="14" height="26" rx="7" fill="#f472b6" />
        <circle cx="40" cy="44" r="5" fill="#bae6fd" stroke="#e89cc8" strokeWidth="2" />
      </g>

      {/* Little tower (left) */}
      <g opacity="0.6" transform="translate(10, 104)">
        <rect x="6" y="20" width="26" height="56" rx="4" fill="#fff0f8" stroke="#e89cc8" strokeWidth="3" />
        <polygon points="19,-2 2,24 36,24" fill="#c084fc" />
        <rect x="14" y="40" width="10" height="14" rx="5" fill="#f9a8d4" />
      </g>

      {/* Floating gems */}
      <polygon points="40,46 54,60 40,74 26,60" fill="#7dd3fc" stroke="#ffffff" strokeWidth="3" />
      <polygon points="40,52 47,60 40,60 33,60" fill="#e0f2fe" opacity="0.8" />
      <polygon points="186,22 198,34 186,46 174,34" fill="#f472b6" stroke="#ffffff" strokeWidth="3" />
      <polygon points="212,150 222,160 212,170 202,160" fill="#c4b5fd" stroke="#ffffff" strokeWidth="2.5" />

      {/* Stars & sparkles */}
      <text x="204" y="72" fontSize="22" fill="#ffe066">★</text>
      <text x="18" y="34" fontSize="18" fill="#ffe066">✦</text>
      <text x="62" y="28" fontSize="14" fill="#ffffff">✦</text>
      <text x="150" y="30" fontSize="13" fill="#ffffff">★</text>
      <text x="22" y="186" fontSize="16" fill="#ffd1e8">✦</text>
      <circle cx="96" cy="22" r="2.5" fill="#ffffff" />
      <circle cx="226" cy="118" r="2.5" fill="#fff6c2" />
      <circle cx="70" cy="186" r="2" fill="#ffffff" />

      {/* Ground glow */}
      <ellipse cx="120" cy="196" rx="70" ry="8" fill="#f9a8d4" opacity="0.35" />
    </svg>
  );
}

export function PrincessCardIcon() {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return <PrincessCardFallbackSvg />;
  }

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        maxHeight: '220px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <PrincessCardBackdropSvg />
      <img
        src="./sprites/princess-idle.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        onError={() => setImgFailed(true)}
        style={{
          position: 'relative',
          zIndex: 1,
          maxHeight: '220px',
          maxWidth: '100%',
          height: '100%',
          objectFit: 'contain',
          filter: 'drop-shadow(0 8px 14px rgba(130, 55, 115, 0.28))',
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      />
    </div>
  );
}

export function PianoCardIcon() {
  const keyColors = ['#ffb3d9', '#ffd1a9', '#fff0a8', '#b8f2c9', '#b5e2ff', '#d5c2ff'];
  return (
    <svg viewBox="0 0 240 210" aria-hidden="true">
      {/* Rainbow ribbon & musical notes */}
      <path d="M54 92 Q120 26 202 58" fill="none" stroke="#ff99cc" strokeWidth="9" strokeLinecap="round" opacity="0.7" />
      <path d="M58 100 Q124 38 204 68" fill="none" stroke="#ffe066" strokeWidth="8" strokeLinecap="round" opacity="0.7" />
      <path d="M62 108 Q128 50 206 78" fill="none" stroke="#93c5fd" strokeWidth="8" strokeLinecap="round" opacity="0.7" />
      <text x="42" y="72" fontSize="28" fill="#ffe066">★</text>
      <text x="108" y="64" fontSize="28" fill="#ff6fb7" fontWeight="900">♫</text>
      <text x="156" y="54" fontSize="24" fill="#f59e0b" fontWeight="900">♪</text>
      <text x="184" y="76" fontSize="24" fill="#a855f7" fontWeight="900">♪</text>

      {/* Piano base */}
      <rect x="26" y="96" width="188" height="84" rx="18" fill="#7c3aed" stroke="#ffffff" strokeWidth="4" />
      {keyColors.map((col, idx) => (
        <rect
          key={col}
          x={34 + idx * 29}
          y="102"
          width="26"
          height="70"
          rx="8"
          fill={col}
          stroke="#ffffff"
          strokeWidth="2.5"
        />
      ))}
      {/* Black keys */}
      {[52, 81, 139, 168].map((x) => (
        <rect key={x} x={x} y="100" width="18" height="40" rx="6" fill="#581c87" stroke="#e9d5ff" strokeWidth="2" />
      ))}
    </svg>
  );
}
