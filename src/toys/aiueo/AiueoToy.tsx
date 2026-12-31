import { useEffect, useRef, useState } from 'react';
import { HomeButton } from '../../components/HomeButton';
import { soundEngine } from '../../core/audio';
import { speechEngine } from '../../core/speech';
import { COLUMN_STYLES, KANA_TABS, WORD_TILE_COLORS, type KanaTabId } from './aiueoData';
import './AiueoToy.css';

interface AiueoToyProps {
  favorites: string[];
  onSaveFavorites: (next: string[]) => void;
  onRequestExit: () => void;
}

const MAX_WORD_LENGTH = 16;

export function AiueoToy({ favorites, onSaveFavorites, onRequestExit }: AiueoToyProps) {
  const [activeTab, setActiveTab] = useState<KanaTabId>('seion');
  const [isRecording, setIsRecording] = useState(false);
  const [wordChars, setWordChars] = useState<string[]>(['ぷ', 'り', 'ん', 'せ', 'す']);
  const [isPlaying, setIsPlaying] = useState(false);
  const [flashingChar, setFlashingChar] = useState<string | null>(null);
  const [showFavorites, setShowFavorites] = useState(false);
  const [princessImgError, setPrincessImgError] = useState(false);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    speechEngine.init();
    return () => {
      speechEngine.stop();
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  const currentTab = KANA_TABS.find((t) => t.id === activeTab) ?? KANA_TABS[0];

  const handleKeyPress = (char: string, colIdx: number, rowIdx: number) => {
    soundEngine.unlock();
    const pitch = 520 + (9 - colIdx) * 24 + (4 - rowIdx) * 18;
    speechEngine.speakChar(char, pitch);
    setIsPlaying(false);

    setFlashingChar(char);
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setFlashingChar(null), 260);

    if (isRecording) {
      setWordChars((prev) => {
        if (prev.length >= MAX_WORD_LENGTH) return prev;
        return [...prev, char];
      });
    }
  };

  const handleToggleRecord = () => {
    soundEngine.playPop(isRecording ? 520 : 780);
    const next = !isRecording;
    setIsRecording(next);
    if (next && wordChars.join('') === 'ぷりんせす') {
      // Clear initial sample word automatically when user starts recording fresh
      setWordChars([]);
    }
  };

  const handlePlayWord = () => {
    const word = wordChars.join('');
    if (!word) return;
    soundEngine.unlock();
    setIsPlaying(true);
    speechEngine.speakWord(word, {
      onEnd: () => setIsPlaying(false),
    });
  };

  const handleBackspace = () => {
    soundEngine.playPop(460);
    setWordChars((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    soundEngine.playPop(400);
    speechEngine.stop();
    setIsPlaying(false);
    setWordChars([]);
  };

  const handleSaveCurrentFavorite = () => {
    const word = wordChars.join('');
    if (!word) return;
    if (!favorites.includes(word)) {
      onSaveFavorites([word, ...favorites].slice(0, 24));
      soundEngine.playSparkle();
    } else {
      soundEngine.playPop(700);
    }
  };

  const handleLoadFavorite = (word: string) => {
    setWordChars(Array.from(word).slice(0, MAX_WORD_LENGTH));
    setShowFavorites(false);
    setIsPlaying(true);
    speechEngine.speakWord(word, {
      onEnd: () => setIsPlaying(false),
    });
  };

  const handleDeleteFavorite = (word: string) => {
    onSaveFavorites(favorites.filter((w) => w !== word));
    soundEngine.playPop(420);
  };

  return (
    <div className="aiueo-root">
      {isPlaying && (
        <div className="aiueo-princess-sticker" aria-hidden="true">
          {princessImgError ? (
            <span className="aiueo-princess-fallback">👑</span>
          ) : (
            <img src="./sprites/princess-happy.png" alt="" draggable={false} onError={() => setPrincessImgError(true)} />
          )}
          <span className="aiueo-princess-note">♪</span>
          <span className="aiueo-princess-sparkle">✨</span>
        </div>
      )}
      {/* Top Bar */}
      <div className="aiueo-topbar">
        <HomeButton onClick={onRequestExit} />

        <div
          className={`word-bar ${isRecording ? 'recording' : ''}`}
          role="region"
          aria-label="ことばバー"
          onClick={() => {
            if (wordChars.length > 0) handlePlayWord();
          }}
        >
          {wordChars.length === 0 ? (
            <span className="word-bar-placeholder">
              {isRecording
                ? '✨ すきな もじを おしてね！'
                : '● ろくおん を おして ことばを つくろう ✨'}
            </span>
          ) : (
            wordChars.map((ch, idx) => (
              <span
                key={`${idx}-${ch}`}
                className={`word-tile ${isPlaying ? 'playing' : ''}`}
                style={{
                  background: WORD_TILE_COLORS[idx % WORD_TILE_COLORS.length],
                  animationDelay: isPlaying ? `${idx * 0.08}s` : undefined,
                }}
              >
                {ch}
              </span>
            ))
          )}
        </div>

        <div className="aiueo-controls">
          <button
            type="button"
            className={`ctrl-circle ctrl-rec ${isRecording ? 'active' : ''}`}
            onClick={handleToggleRecord}
            aria-pressed={isRecording}
            title="ことばを ろくおん"
          >
            <span className="ctrl-circle-icon">{isRecording ? '■' : '●'}</span>
            <span className="ctrl-circle-label">{isRecording ? 'おわり' : 'ろくおん'}</span>
          </button>

          <button
            type="button"
            className="ctrl-circle ctrl-play"
            onClick={handlePlayWord}
            disabled={wordChars.length === 0}
            title="つなげて さいせい"
          >
            <span className="ctrl-circle-icon">▶</span>
            <span className="ctrl-circle-label">さいせい</span>
          </button>

          <button
            type="button"
            className="ctrl-circle ctrl-back"
            onClick={handleBackspace}
            disabled={wordChars.length === 0}
            aria-label="1もじけす"
          >
            <span className="ctrl-circle-icon">⌫</span>
            <span className="ctrl-circle-label">1もじ</span>
          </button>

          <button
            type="button"
            className="ctrl-circle ctrl-clear"
            onClick={handleClear}
            disabled={wordChars.length === 0}
            aria-label="ぜんぶけす"
          >
            <span className="ctrl-circle-icon">🗑️</span>
            <span className="ctrl-circle-label">けす</span>
          </button>

          <button
            type="button"
            className="ctrl-circle ctrl-fav"
            onClick={() => {
              soundEngine.playPop(740);
              setShowFavorites(true);
            }}
            aria-label="おきにいり"
          >
            <span className="ctrl-circle-icon">⭐</span>
            <span className="ctrl-circle-label">ほぞん</span>
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="aiueo-tabs" role="tablist" aria-label="もじの しゅるい">
        {KANA_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`kana-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => {
              soundEngine.playPop(680);
              setActiveTab(tab.id);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Kana Keyboard */}
      <div className="kana-grid-wrap">
        <div
          className="kana-grid"
          style={{
            gridTemplateColumns: `repeat(${currentTab.columns}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${currentTab.rows.length}, minmax(0, 1fr))`,
          }}
        >
          {currentTab.rows.map((row, rowIdx) =>
            row.map((char, colIdx) => {
              if (!char) {
                return <div key={`empty-${rowIdx}-${colIdx}`} className="kana-empty" aria-hidden="true" />;
              }
              const colStyle = COLUMN_STYLES[colIdx % COLUMN_STYLES.length];
              const isFlashing = flashingChar === char;
              return (
                <button
                  key={`${activeTab}-${rowIdx}-${colIdx}-${char}`}
                  type="button"
                  className={`kana-key ${isFlashing ? 'active-flash' : ''} ${
                    activeTab === 'komoji' ? 'komoji-big' : ''
                  }`}
                  style={{
                    background: colStyle.bg,
                    borderColor: isFlashing ? '#ffe066' : colStyle.border,
                    color: colStyle.text,
                  }}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleKeyPress(char, colIdx, rowIdx);
                  }}
                >
                  {char}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Favorites Modal */}
      {showFavorites && (
        <div className="modal-backdrop" onClick={() => setShowFavorites(false)}>
          <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
            <div className="parent-header">
              <h2>⭐ おきにいりの ことば</h2>
              <button
                type="button"
                className="parent-close-btn"
                onClick={() => setShowFavorites(false)}
              >
                とじる
              </button>
            </div>

            {wordChars.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <button
                  type="button"
                  className="glossy-btn btn-confirm-exit"
                  style={{ fontSize: 16, padding: '10px 18px' }}
                  onClick={handleSaveCurrentFavorite}
                >
                  ✨「{wordChars.join('')}」を おきにいりに いれる
                </button>
              </div>
            )}

            {favorites.length === 0 ? (
              <p className="status-note">まだ おきにいりが ありません。</p>
            ) : (
              <div className="fav-list">
                {favorites.map((w) => (
                  <div key={w} className="fav-chip">
                    <button
                      type="button"
                      onClick={() => handleLoadFavorite(w)}
                      style={{ fontWeight: 900, fontSize: 19 }}
                    >
                      ▶ {w}
                    </button>
                    <button
                      type="button"
                      className="fav-del-btn"
                      aria-label={`${w} を けす`}
                      onClick={() => handleDeleteFavorite(w)}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
