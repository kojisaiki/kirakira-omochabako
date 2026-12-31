import { useCallback, useEffect, useRef, useState } from 'react';
import { ExitConfirmModal } from './components/ExitConfirmModal';
import { ParentMenuModal } from './components/ParentMenuModal';
import { SleepOverlay } from './components/SleepOverlay';
import { SparkleLayer } from './components/SparkleLayer';
import { TiaraSvg } from './components/ToyIcons';
import { soundEngine } from './core/audio';
import { speechEngine } from './core/speech';
import {
  DEFAULT_SAVE_DATA,
  loadInitialSync,
  loadSaveData,
  persistSaveData,
  requestPersistentStorage,
} from './core/storage';
import { applyThemeToDocument } from './core/themes';
import type { AppSaveData, SavedPianoMelody, ThemeId, ToyId } from './core/types';
import { AiueoToy } from './toys/aiueo/AiueoToy';
import { PianoToy } from './toys/piano/PianoToy';
import { PlatformerToy } from './toys/platformer/PlatformerToy';
import { TOY_REGISTRY } from './toys/registry';

/** Push a guard history entry so OS Back / edge back-swipe lands on it instead of leaving the app. */
function pushHistoryGuard(tag: 'boot' | 'armed' | 'pop') {
  try {
    window.history.pushState({ kirakiraGuard: tag }, '');
  } catch {
    // History API unavailable (e.g. sandboxed iframe) — ignore safely.
  }
}

export function App() {
  const [saveData, setSaveData] = useState<AppSaveData>(() => loadInitialSync());
  const [activeToy, setActiveToy] = useState<ToyId | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showParentMenu, setShowParentMenu] = useState(false);
  const [parentHoldRatio, setParentHoldRatio] = useState(0);
  const [timerRemainingSec, setTimerRemainingSec] = useState<number | null>(null);
  const [isSleeping, setIsSleeping] = useState(false);

  const holdRafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);

  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  );
  const [isDisplayFullscreen, setIsDisplayFullscreen] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(display-mode: fullscreen)').matches),
  );
  const canFullscreen =
    typeof document !== 'undefined' &&
    // typeof check: DOM typings claim requestFullscreen always exists, but older iPad Safari lacks it
    Boolean(typeof document.documentElement.requestFullscreen === 'function' && document.fullscreenEnabled);

  // Latest navigation state for the (once-registered) popstate listener
  const navStateRef = useRef({ activeToy, showExitConfirm, showParentMenu, isSleeping });
  useEffect(() => {
    navStateRef.current = { activeToy, showExitConfirm, showParentMenu, isSleeping };
  }, [activeToy, showExitConfirm, showParentMenu, isSleeping]);

  // OS Back button / edge back-swipe guard (History API trap)
  useEffect(() => {
    pushHistoryGuard('boot');
    const handlePopState = () => {
      const nav = navStateRef.current;
      if (nav.isSleeping) {
        // Back must not bypass the sleep overlay
      } else if (nav.showParentMenu) {
        setShowParentMenu(false);
      } else if (nav.showExitConfirm) {
        // Keep the exit confirm open; don't leave the app
      } else if (nav.activeToy !== null) {
        // Ask "おへやに もどる？" instead of closing the PWA
        setShowExitConfirm(true);
      }
      // Always re-push so repeated Back presses stay guarded (also reduces accidental exit on Home)
      pushHistoryGuard('pop');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Re-arm the guard whenever entering a toy
  useEffect(() => {
    // Only push when the current entry isn't already an armed guard, so repeatedly opening toys
    // doesn't grow the history stack without bound.
    if (
      activeToy !== null &&
      (window.history.state as { kirakiraGuard?: string } | null)?.kirakiraGuard !== 'armed'
    ) {
      pushHistoryGuard('armed');
    }
  }, [activeToy]);

  // Track fullscreen state
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Track PWA display-mode fullscreen (e.g. launched as installed fullscreen app)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia?.('(display-mode: fullscreen)');
    if (!mql) return;
    const handleChange = () => setIsDisplayFullscreen(mql.matches);
    handleChange();
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', handleChange);
      return () => mql.removeEventListener('change', handleChange);
    }
    // Older Safari (< 14) only supports the legacy listener API
    mql.addListener(handleChange);
    return () => mql.removeListener(handleChange);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    try {
      if (Boolean(document.fullscreenElement)) {
        void document.exitFullscreen().catch(() => {
          /* ignore */
        });
      } else if (canFullscreen) {
        void document.documentElement.requestFullscreen().catch(() => {
          /* ignore — e.g. not triggered by user gesture */
        });
      }
    } catch {
      // Older engines may throw synchronously — ignore.
    }
  }, [canFullscreen]);

  // Hydrate from IndexedDB & request persistent storage
  useEffect(() => {
    speechEngine.init();
    void requestPersistentStorage();
    void loadSaveData().then((loaded) => {
      setSaveData(loaded);
      applyThemeToDocument(loaded.themeId);
      soundEngine.setVolume(loaded.volume);
    });
  }, []);

  // Apply theme & volume whenever saveData updates
  useEffect(() => {
    applyThemeToDocument(saveData.themeId);
    soundEngine.setVolume(saveData.volume);
  }, [saveData.themeId, saveData.volume]);

  // Sleep timer countdown
  useEffect(() => {
    if (timerRemainingSec === null) return;
    if (timerRemainingSec <= 0) {
      setIsSleeping(true);
      setTimerRemainingSec(null);
      speechEngine.stop();
      return;
    }
    const id = window.setInterval(() => {
      setTimerRemainingSec((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRemainingSec]);

  const updateSaveData = useCallback((updater: (prev: AppSaveData) => AppSaveData) => {
    setSaveData((prev) => {
      const next = updater(prev);
      void persistSaveData(next);
      return next;
    });
  }, []);

  const handleChangeTheme = (themeId: ThemeId) => {
    updateSaveData((prev) => ({ ...prev, themeId }));
  };

  const handleChangeVolume = (volume: number) => {
    updateSaveData((prev) => ({ ...prev, volume }));
  };

  const handleSaveAiueoFavorites = (aiueoFavorites: string[]) => {
    updateSaveData((prev) => ({ ...prev, aiueoFavorites }));
  };

  const handleStageClear = (stageId: number, gemsCollected: number, totalGems: number) => {
    updateSaveData((prev) => {
      const existing = prev.platformerProgress[stageId];
      return {
        ...prev,
        platformerProgress: {
          ...prev.platformerProgress,
          [stageId]: {
            cleared: true,
            bestGems: Math.max(existing?.bestGems ?? 0, gemsCollected),
            totalGems,
          },
        },
      };
    });
  };

  const handleSavePianoRecordings = (pianoRecordings: SavedPianoMelody[]) => {
    updateSaveData((prev) => ({ ...prev, pianoRecordings }));
  };

  // Parent button long-press (1.1s) to avoid accidental kid taps
  const cancelParentHold = () => {
    if (holdRafRef.current) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    setParentHoldRatio(0);
  };

  const startParentHold = () => {
    soundEngine.unlock();
    holdStartRef.current = performance.now();
    const tick = (now: number) => {
      const ratio = Math.min(1, (now - holdStartRef.current) / 1100);
      setParentHoldRatio(ratio);
      if (ratio >= 1) {
        holdRafRef.current = null;
        setParentHoldRatio(0);
        soundEngine.playSparkle();
        setShowParentMenu(true);
      } else {
        holdRafRef.current = requestAnimationFrame(tick);
      }
    };
    holdRafRef.current = requestAnimationFrame(tick);
  };

  const activeToyDef = TOY_REGISTRY.find((t) => t.id === activeToy) ?? null;

  return (
    <div className="app-shell">
      {/* Ambient floating clouds & stars */}
      <div className="ambient-bg" aria-hidden="true">
        <div className="ambient-cloud" style={{ width: 200, height: 70, top: '8%', left: '-30px' }} />
        <div className="ambient-cloud" style={{ width: 240, height: 80, top: '18%', right: '-40px' }} />
        <div className="ambient-cloud" style={{ width: 180, height: 60, bottom: '10%', left: '12%' }} />
        <span className="ambient-star" style={{ top: '10%', left: '14%', fontSize: 28, color: 'var(--sparkle-1)' }}>
          ★
        </span>
        <span className="ambient-star" style={{ top: '16%', right: '18%', fontSize: 24, color: 'var(--sparkle-2)', animationDelay: '0.8s' }}>
          ♥
        </span>
        <span className="ambient-star" style={{ top: '28%', left: '6%', fontSize: 22, color: '#ffffff', animationDelay: '1.5s' }}>
          ✦
        </span>
        <span className="ambient-star" style={{ bottom: '16%', right: '8%', fontSize: 28, color: 'var(--sparkle-1)', animationDelay: '1.1s' }}>
          ★
        </span>
        <span className="ambient-star" style={{ top: '20%', left: '26%', fontSize: 20, color: 'var(--sparkle-2)', animationDelay: '2s' }}>
          ♥
        </span>
      </div>

      {/* Global sparkle tap effect */}
      <SparkleLayer />

      {/* Home Launcher or Active Toy */}
      {activeToy === null ? (
        <main className="home-screen">
          <header className="home-top-bar">
            <div className="home-top-left">
              {canFullscreen && !isFullscreen && !isDisplayFullscreen && (
                <button
                  type="button"
                  className="home-fullscreen-btn"
                  aria-label="ぜんがめん にする"
                  title="ぜんがめん にする"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playPop(720);
                    handleToggleFullscreen();
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 9V6a2 2 0 0 1 2-2h3" />
                    <path d="M15 4h3a2 2 0 0 1 2 2v3" />
                    <path d="M20 15v3a2 2 0 0 1-2 2h-3" />
                    <path d="M9 20H6a2 2 0 0 1-2-2v-3" />
                  </svg>
                </button>
              )}
              {timerRemainingSec !== null && (
                <div className="timer-pill" aria-live="polite">
                  🌙 あと {Math.ceil(timerRemainingSec / 60)} ふん
                </div>
              )}
            </div>

            <div className="title-banner-wrap">
              <TiaraSvg className="title-tiara" />
              <div className="title-ribbon">きらきら おもちゃばこ</div>
            </div>

            <button
              type="button"
              className="parent-hold-btn"
              title="ながおしで おうちのひとメニュー"
              onPointerDown={(e) => {
                e.preventDefault();
                startParentHold();
              }}
              onPointerUp={cancelParentHold}
              onPointerLeave={cancelParentHold}
              onPointerCancel={cancelParentHold}
            >
              <span
                className="parent-hold-progress"
                style={{ transform: `scaleX(${parentHoldRatio})` }}
              />
              <span className="parent-hold-content">
                <span aria-hidden="true">👑</span>
                <span>おうちのひと（ながおし）</span>
              </span>
            </button>
          </header>

          <section className="toy-cards-grid" aria-label="おもちゃを えらぶ">
            {TOY_REGISTRY.map((toy) => (
              <button
                key={toy.id}
                type="button"
                className={`toy-card ${toy.featured ? 'toy-card-featured' : ''}`}
                style={{ background: toy.cardBg }}
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playSparkle();
                  setActiveToy(toy.id);
                }}
              >
                <div className="toy-card-art">{toy.renderIcon()}</div>
                <div className="toy-card-label">{toy.title}</div>
              </button>
            ))}
          </section>
        </main>
      ) : activeToy === 'aiueo' ? (
        <AiueoToy
          favorites={saveData.aiueoFavorites}
          onSaveFavorites={handleSaveAiueoFavorites}
          onRequestExit={() => setShowExitConfirm(true)}
        />
      ) : activeToy === 'platformer' ? (
        <PlatformerToy
          themeId={saveData.themeId}
          progress={saveData.platformerProgress}
          onStageClear={handleStageClear}
          onRequestExit={() => setShowExitConfirm(true)}
        />
      ) : (
        <PianoToy
          recordings={saveData.pianoRecordings}
          onSaveRecordings={handleSavePianoRecordings}
          onRequestExit={() => setShowExitConfirm(true)}
        />
      )}

      {/* Exit Confirmation Modal */}
      {showExitConfirm && activeToyDef && (
        <ExitConfirmModal
          toyName={activeToyDef.title}
          onCancel={() => setShowExitConfirm(false)}
          onConfirm={() => {
            speechEngine.stop();
            setShowExitConfirm(false);
            setActiveToy(null);
          }}
        />
      )}

      {/* Parent Settings Modal (Theme switching lives here!) */}
      {showParentMenu && (
        <ParentMenuModal
          saveData={saveData}
          timerRemainingSec={timerRemainingSec}
          onChangeTheme={handleChangeTheme}
          onChangeVolume={handleChangeVolume}
          onSetTimerMinutes={(mins) => setTimerRemainingSec(mins ? mins * 60 : null)}
          onImportData={(imported) => {
            setSaveData(imported);
            void persistSaveData(imported);
          }}
          onResetAll={() => {
            const fresh = { ...DEFAULT_SAVE_DATA };
            setSaveData(fresh);
            void persistSaveData(fresh);
          }}
          isFullscreen={isFullscreen}
          canFullscreen={canFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onClose={() => setShowParentMenu(false)}
        />
      )}

      {/* Sleep Timer Overlay */}
      {isSleeping && <SleepOverlay onUnlock={() => setIsSleeping(false)} />}
    </div>
  );
}
