import { useCallback, useEffect, useRef, useState } from 'react';
import { HomeButton } from '../../components/HomeButton';
import { soundEngine, type NoteVoice } from '../../core/audio';
import type { PianoInstrument, RecordedNoteEvent, SavedPianoMelody } from '../../core/types';
import { BLACK_KEYS, GUIDE_SONGS, KEY_BY_ID, WHITE_KEYS, type GuideSong } from './songs';
import './PianoToy.css';

interface PianoToyProps {
  recordings: SavedPianoMelody[];
  onSaveRecordings: (next: SavedPianoMelody[]) => void;
  onRequestExit: () => void;
}

interface FloatingNoteFx {
  id: number;
  xPercent: number;
  symbol: string;
  color: string;
  drift: number;
  bottomPercent?: number;
  celebration?: boolean;
}

const INSTRUMENTS: Array<{ id: PianoInstrument; label: string; emoji: string }> = [
  { id: 'piano', label: 'ピアノ', emoji: '🎹' },
  { id: 'orgel', label: 'オルゴール', emoji: '✨' },
  { id: 'marimba', label: 'もっきん', emoji: '🎵' },
  { id: 'magic', label: 'まほう', emoji: '🪄' },
];

const NOTE_SYMBOLS = ['♪', '♫', '★', '♥', '✦'];
let fxSeq = 1;

export function PianoToy({ recordings, onSaveRecordings, onRequestExit }: PianoToyProps) {
  const [instrument, setInstrument] = useState<PianoInstrument>('piano');
  const [pressedIds, setPressedIds] = useState<Set<string>>(() => new Set());
  const [selectedSongId, setSelectedSongId] = useState<string | null>('kirakira');
  const [guideStep, setGuideStep] = useState(0);
  const [songCleared, setSongCleared] = useState(false);
  const [showSongModal, setShowSongModal] = useState(false);
  const [showSavedModal, setShowSavedModal] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [recordedEvents, setRecordedEvents] = useState<RecordedNoteEvent[]>([]);
  const [isPlayingBack, setIsPlayingBack] = useState(false);
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);
  const [floatingFx, setFloatingFx] = useState<FloatingNoteFx[]>([]);
  const [princessImgError, setPrincessImgError] = useState(false);

  const instrumentRef = useRef<PianoInstrument>(instrument);
  const isRecordingRef = useRef(false);
  const recordStartRef = useRef(0);
  const pointerNotesRef = useRef<Map<number, { noteId: string; voice: NoteVoice; startMs: number }>>(
    new Map()
  );
  const keyboardVoicesRef = useRef<Map<string, NoteVoice>>(new Map());
  const playbackTimersRef = useRef<number[]>([]);
  const playbackVoicesRef = useRef<Set<NoteVoice>>(new Set());
  const fxTimersRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    ['./sprites/princess-idle.png', './sprites/princess-jump.png', './sprites/princess-happy.png'].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  const scheduleFx = useCallback((callback: () => void, delay: number) => {
    const timer = window.setTimeout(() => {
      fxTimersRef.current.delete(timer);
      callback();
    }, delay);
    fxTimersRef.current.add(timer);
    return timer;
  }, []);

  useEffect(() => () => {
    fxTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    fxTimersRef.current.clear();
  }, []);

  useEffect(() => {
    if (!songCleared) {
      setFloatingFx((prev) => prev.filter((fx) => !fx.celebration));
      return;
    }
    const timers: number[] = [];
    const symbols = ['♪', '♫', '★', '✦', '♥', '✨'];
    const colors = ['#ff84c3', '#ffd166', '#c4a1ff', '#7be4df', '#ffa9b8', '#fff1a6'];
    for (let wave = 0; wave < 3; wave++) {
      timers.push(scheduleFx(() => {
        const batch: FloatingNoteFx[] = Array.from({ length: 18 }, (_, index) => ({
          id: fxSeq++,
          xPercent: 8 + (index / 17) * 84,
          bottomPercent: 26 + Math.random() * 28,
          symbol: symbols[(index + wave) % symbols.length],
          color: colors[(index + wave * 2) % colors.length],
          drift: (Math.random() - 0.5) * 120,
          celebration: true,
        }));
        setFloatingFx((prev) => [...prev, ...batch]);
        timers.push(scheduleFx(() => {
          const ids = new Set(batch.map((fx) => fx.id));
          setFloatingFx((prev) => prev.filter((fx) => !ids.has(fx.id)));
        }, 2400));
      }, wave * 380));
    }
    return () => {
      timers.forEach((timer) => {
        window.clearTimeout(timer);
        fxTimersRef.current.delete(timer);
      });
    };
  }, [songCleared, scheduleFx]);

  useEffect(() => {
    instrumentRef.current = instrument;
  }, [instrument]);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  const stopAllPlayback = useCallback(() => {
    playbackTimersRef.current.forEach((id) => clearTimeout(id));
    playbackTimersRef.current = [];
    playbackVoicesRef.current.forEach((voice) => voice.stop());
    playbackVoicesRef.current.clear();
    setIsPlayingBack(false);
    setIsDemoPlaying(false);
    setPressedIds(new Set());
  }, []);

  useEffect(() => {
    return () => {
      stopAllPlayback();
      for (const entry of pointerNotesRef.current.values()) {
        entry.voice.stop();
      }
      pointerNotesRef.current.clear();
      for (const v of keyboardVoicesRef.current.values()) {
        v.stop();
      }
      keyboardVoicesRef.current.clear();
    };
  }, [stopAllPlayback]);

  const selectedSong: GuideSong | null =
    GUIDE_SONGS.find((s) => s.id === selectedSongId) ?? null;

  const expectedGuideNoteId =
    selectedSong && !songCleared && !isDemoPlaying && !isPlayingBack
      ? selectedSong.notes[guideStep]?.noteId ?? null
      : null;

  const spawnNoteFx = useCallback((noteId: string) => {
    const keyDef = KEY_BY_ID[noteId];
    if (!keyDef) return;
    let xPercent = 50;
    if (keyDef.isBlack && keyDef.blackOffset !== undefined) {
      xPercent = ((keyDef.blackOffset + 0.35) / 8) * 100;
    } else {
      const idx = WHITE_KEYS.findIndex((k) => k.id === noteId);
      xPercent = ((idx + 0.5) / 8) * 100;
    }
    const batch: FloatingNoteFx[] = [0, 1].map(() => ({
      id: fxSeq++,
      xPercent: xPercent + (Math.random() - 0.5) * 4,
      symbol: NOTE_SYMBOLS[Math.floor(Math.random() * NOTE_SYMBOLS.length)],
      color: keyDef.labelColor,
      drift: (Math.random() - 0.5) * 60,
    }));
    setFloatingFx((prev) => [
      ...prev.filter((fx) => fx.celebration),
      ...prev.filter((fx) => !fx.celebration).slice(-18),
      ...batch,
    ]);
    scheduleFx(() => {
      const ids = new Set(batch.map((b) => b.id));
      setFloatingFx((prev) => prev.filter((item) => !ids.has(item.id)));
    }, 1050);
  }, [scheduleFx]);

  const advanceGuideIfMatched = useCallback(
    (noteId: string) => {
      if (!selectedSong || songCleared || isDemoPlaying || isPlayingBack) return;
      const target = selectedSong.notes[guideStep];
      if (target && target.noteId === noteId) {
        const nextStep = guideStep + 1;
        if (nextStep >= selectedSong.notes.length) {
          setGuideStep(nextStep);
          setSongCleared(true);
          scheduleFx(() => {
            soundEngine.playFanfare();
          }, 260);
        } else {
          setGuideStep(nextStep);
        }
      }
    },
    [selectedSong, songCleared, isDemoPlaying, isPlayingBack, guideStep, scheduleFx]
  );

  const pressKey = useCallback(
    (noteId: string): NoteVoice | null => {
      const def = KEY_BY_ID[noteId];
      if (!def) return null;
      soundEngine.unlock();
      const voice = soundEngine.playPianoNote(def.freq, instrumentRef.current);
      setPressedIds((prev) => {
        const next = new Set(prev);
        next.add(noteId);
        return next;
      });
      spawnNoteFx(noteId);
      advanceGuideIfMatched(noteId);
      return voice;
    },
    [spawnNoteFx, advanceGuideIfMatched]
  );

  const releaseKeyVisual = useCallback((noteId: string) => {
    setPressedIds((prev) => {
      // Keep highlighted if another pointer still holds this note
      for (const entry of pointerNotesRef.current.values()) {
        if (entry.noteId === noteId) return prev;
      }
      if (keyboardVoicesRef.current.has(noteId)) return prev;
      const next = new Set(prev);
      next.delete(noteId);
      return next;
    });
  }, []);

  const recordFinishedNote = useCallback((noteId: string, startMs: number) => {
    if (!isRecordingRef.current) return;
    const relTime = Math.max(0, startMs - recordStartRef.current);
    const dur = Math.max(120, Math.min(2000, performance.now() - startMs));
    setRecordedEvents((prev) => [
      ...prev.slice(-120),
      {
        noteId,
        timeMs: relTime,
        durationMs: dur,
        instrument: instrumentRef.current,
      },
    ]);
  }, []);

  useEffect(() => {
    const handleBlur = () => {
      stopAllPlayback();
      for (const entry of pointerNotesRef.current.values()) {
        entry.voice.stop();
        recordFinishedNote(entry.noteId, entry.startMs);
      }
      pointerNotesRef.current.clear();
      keyboardVoicesRef.current.forEach((voice) => voice.stop());
      keyboardVoicesRef.current.clear();
      setPressedIds(new Set());
    };
    window.addEventListener('blur', handleBlur);
    return () => window.removeEventListener('blur', handleBlur);
  }, [recordFinishedNote, stopAllPlayback]);

  const getNoteAtPoint = (clientX: number, clientY: number): string | null => {
    const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
    if (!el) return null;
    const keyEl = el.closest('[data-note-id]') as HTMLElement | null;
    return keyEl?.dataset.noteId ?? null;
  };

  const handleKeysPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (isDemoPlaying || isPlayingBack) {
      stopAllPlayback();
    }
    const noteId = getNoteAtPoint(e.clientX, e.clientY);
    if (!noteId) return;
    const voice = pressKey(noteId);
    if (voice) {
      pointerNotesRef.current.set(e.pointerId, {
        noteId,
        voice,
        startMs: performance.now(),
      });
    }
  };

  const handleKeysPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const active = pointerNotesRef.current.get(e.pointerId);
    if (!active) return;
    const noteId = getNoteAtPoint(e.clientX, e.clientY);
    if (noteId && noteId !== active.noteId) {
      // Glissando slide!
      active.voice.stop();
      recordFinishedNote(active.noteId, active.startMs);
      const prevNote = active.noteId;
      pointerNotesRef.current.delete(e.pointerId);
      releaseKeyVisual(prevNote);

      const newVoice = pressKey(noteId);
      if (newVoice) {
        pointerNotesRef.current.set(e.pointerId, {
          noteId,
          voice: newVoice,
          startMs: performance.now(),
        });
      }
    }
  };

  const handleKeysPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const active = pointerNotesRef.current.get(e.pointerId);
    if (!active) return;
    active.voice.stop();
    recordFinishedNote(active.noteId, active.startMs);
    pointerNotesRef.current.delete(e.pointerId);
    releaseKeyVisual(active.noteId);
  };

  // PC keyboard support (A S D F G H J K + W E T Y U)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      const found = Object.values(KEY_BY_ID).find((k) => k.keyboardKey === key);
      if (!found) return;
      if (keyboardVoicesRef.current.has(found.id)) return;
      const voice = pressKey(found.id);
      if (voice) keyboardVoicesRef.current.set(found.id, voice);
    };
    const up = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const found = Object.values(KEY_BY_ID).find((k) => k.keyboardKey === key);
      if (!found) return;
      const voice = keyboardVoicesRef.current.get(found.id);
      if (voice) {
        voice.stop();
        keyboardVoicesRef.current.delete(found.id);
        releaseKeyVisual(found.id);
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [pressKey, releaseKeyVisual]);

  const handleToggleRecord = () => {
    stopAllPlayback();
    if (!isRecording) {
      soundEngine.playPop(780);
      setRecordedEvents([]);
      recordStartRef.current = performance.now();
      setIsRecording(true);
    } else {
      soundEngine.playPop(520);
      setIsRecording(false);
    }
  };

  const playEvents = (events: RecordedNoteEvent[]) => {
    if (events.length === 0) return;
    stopAllPlayback();
    setIsRecording(false);
    setIsPlayingBack(true);

    const sorted = [...events].sort((a, b) => a.timeMs - b.timeMs);
    const minOffset = sorted[0]?.timeMs ?? 0;
    let maxEnd = 0;

    sorted.forEach((ev) => {
      const startDelay = Math.max(0, ev.timeMs - minOffset);
      const endDelay = startDelay + Math.max(180, ev.durationMs);
      maxEnd = Math.max(maxEnd, endDelay);
      let voice: NoteVoice | null = null;

      const t1 = window.setTimeout(() => {
        const def = KEY_BY_ID[ev.noteId];
        if (!def) return;
        voice = soundEngine.playPianoNote(def.freq, ev.instrument, ev.durationMs / 1000 + 0.15);
        playbackVoicesRef.current.add(voice);
        setPressedIds((prev) => {
          const next = new Set(prev);
          next.add(ev.noteId);
          return next;
        });
        spawnNoteFx(ev.noteId);
      }, startDelay);

      const t2 = window.setTimeout(() => {
        if (voice) {
          voice.stop();
          playbackVoicesRef.current.delete(voice);
        }
        setPressedIds((prev) => {
          const next = new Set(prev);
          next.delete(ev.noteId);
          return next;
        });
      }, endDelay);

      playbackTimersRef.current.push(t1, t2);
    });

    const endTimer = window.setTimeout(() => {
      setIsPlayingBack(false);
      setPressedIds(new Set());
    }, maxEnd + 180);
    playbackTimersRef.current.push(endTimer);
  };

  const handlePlayDemo = () => {
    if (!selectedSong) return;
    if (isDemoPlaying) {
      stopAllPlayback();
      return;
    }
    stopAllPlayback();
    setIsRecording(false);
    setIsDemoPlaying(true);

    const beatMs = (60 / selectedSong.tempoBpm) * 1000;
    let cursorMs = 120;

    selectedSong.notes.forEach((n) => {
      const durMs = n.beats * beatMs;
      const startAt = cursorMs;
      const endAt = startAt + durMs * 0.85;
      let voice: NoteVoice | null = null;

      const t1 = window.setTimeout(() => {
        const def = KEY_BY_ID[n.noteId];
        if (!def) return;
        voice = soundEngine.playPianoNote(def.freq, instrumentRef.current, durMs / 1000);
        playbackVoicesRef.current.add(voice);
        setPressedIds((prev) => {
          const next = new Set(prev);
          next.add(n.noteId);
          return next;
        });
        spawnNoteFx(n.noteId);
      }, startAt);

      const t2 = window.setTimeout(() => {
        if (voice) {
          voice.stop();
          playbackVoicesRef.current.delete(voice);
        }
        setPressedIds((prev) => {
          const next = new Set(prev);
          next.delete(n.noteId);
          return next;
        });
      }, endAt);

      playbackTimersRef.current.push(t1, t2);
      cursorMs += durMs;
    });

    const doneTimer = window.setTimeout(() => {
      setIsDemoPlaying(false);
      setPressedIds(new Set());
    }, cursorMs + 200);
    playbackTimersRef.current.push(doneTimer);
  };

  const handleSelectSong = (songId: string | null) => {
    stopAllPlayback();
    setSelectedSongId(songId);
    setGuideStep(0);
    setSongCleared(false);
    setShowSongModal(false);
    soundEngine.playPop(700);
  };

  const handleSaveRecording = () => {
    if (recordedEvents.length === 0) return;
    const item: SavedPianoMelody = {
      id: `melody-${Date.now()}`,
      name: `わたしの きょく ${recordings.length + 1}`,
      createdAt: Date.now(),
      events: recordedEvents,
    };
    onSaveRecordings([item, ...recordings].slice(0, 15));
    soundEngine.playSparkle();
  };

  const handleDeleteRecording = (id: string) => {
    onSaveRecordings(recordings.filter((r) => r.id !== id));
    soundEngine.playPop(440);
  };

  return (
    <div className="piano-root">
      {/* Floating musical notes overlay */}
      <div className="piano-notes-fx" aria-hidden="true">
        {floatingFx.map((fx) => (
          <span
            key={fx.id}
            className={`floating-note${fx.celebration ? ' floating-note-celebration' : ''}`}
            style={
              {
                left: `${fx.xPercent}%`,
                bottom: `${fx.bottomPercent ?? 44}%`,
                color: fx.color,
                '--drift': `${fx.drift}px`,
              } as React.CSSProperties
            }
          >
            {fx.symbol}
          </span>
        ))}
      </div>

      {/* Upper Stage & Controls */}
      <div className="piano-stage">
        <div className="piano-top-row">
          <HomeButton onClick={() => {
            stopAllPlayback();
            onRequestExit();
          }} />

          <div className="instrument-medals" role="radiogroup" aria-label="おんしょく">
            {INSTRUMENTS.map((inst) => (
              <button
                key={inst.id}
                type="button"
                role="radio"
                aria-checked={instrument === inst.id}
                className={`instrument-btn ${instrument === inst.id ? 'active' : ''}`}
                onClick={() => {
                  setInstrument(inst.id);
                  soundEngine.playPianoNote(523.25, inst.id, 0.35);
                }}
              >
                <span className="instrument-circle">{inst.emoji}</span>
                <span className="instrument-label">{inst.label}</span>
              </button>
            ))}
          </div>

          <div
            className={`piano-princess-wrap ${songCleared ? 'is-celebrating' : pressedIds.size > 0 ? 'is-jumping' : 'is-idle'}`}
            aria-hidden="true"
          >
            {princessImgError ? <span className="piano-princess-fallback">👑</span> : <img
              className="piano-princess-img"
              src={songCleared ? './sprites/princess-happy.png' : pressedIds.size > 0 ? './sprites/princess-jump.png' : './sprites/princess-idle.png'}
              alt=""
              draggable={false}
              onError={() => setPrincessImgError(true)}
            />}
          </div>
        </div>

        <div className="piano-sub-row">
          <div className="piano-song-group">
            <button
              type="button"
              className="piano-pill-btn pill-song"
              onClick={() => {
                soundEngine.playPop(700);
                setShowSongModal(true);
              }}
            >
              <span>🎵</span>
              <span>{selectedSong ? selectedSong.title : 'じゆうに ひく'}</span>
              <span>▾</span>
            </button>

            {selectedSong && (
              <button
                type="button"
                className="piano-pill-btn pill-demo"
                onClick={handlePlayDemo}
              >
                <span>{isDemoPlaying ? '⏹' : '🔊'}</span>
                <span>{isDemoPlaying ? 'とめる' : 'きいてみる'}</span>
              </button>
            )}
          </div>

          <div className="piano-rec-group">
            <button
              type="button"
              className={`piano-pill-btn pill-rec ${isRecording ? 'recording' : ''}`}
              onClick={handleToggleRecord}
            >
              <span>{isRecording ? '■' : '●'}</span>
              <span>{isRecording ? 'おわり' : 'ろくおん'}</span>
            </button>

            <button
              type="button"
              className="piano-pill-btn pill-play"
              disabled={recordedEvents.length === 0 && !isPlayingBack}
              onClick={() => {
                if (isPlayingBack) {
                  stopAllPlayback();
                } else {
                  playEvents(recordedEvents);
                }
              }}
            >
              <span>{isPlayingBack ? '⏹' : '▶'}</span>
              <span>{isPlayingBack ? 'とめる' : 'さいせい'}</span>
            </button>

            <button
              type="button"
              className="piano-pill-btn pill-saved"
              onClick={() => {
                soundEngine.playPop(720);
                setShowSavedModal(true);
              }}
              aria-label="ほぞんした きょく"
            >
              <span>⭐</span>
            </button>
          </div>
        </div>

        {/* Song guide progress indicator */}
        {selectedSong && (
          <div className="guide-progress-bar">
            <span>{songCleared ? '🎉 じょうずに ひけたよ！' : '✨ ひかる けんばんを おしてね'}</span>
            <div className="guide-dots" aria-hidden="true">
              {selectedSong.notes.map((_, idx) => (
                <span
                  key={idx}
                  className={`guide-dot ${
                    idx < guideStep ? 'done' : idx === guideStep ? 'current' : ''
                  }`}
                />
              ))}
            </div>
            {songCleared && (
              <button
                type="button"
                className="piano-pill-btn pill-song"
                style={{ padding: '4px 12px', fontSize: 13 }}
                onClick={() => {
                  setGuideStep(0);
                  setSongCleared(false);
                }}
              >
                🔁 もういっかい
              </button>
            )}
          </div>
        )}
      </div>

      {/* Piano Keyboard */}
      <div className="piano-deck">
        <div
          className="piano-keys-area"
          onPointerDown={handleKeysPointerDown}
          onPointerMove={handleKeysPointerMove}
          onPointerUp={handleKeysPointerEnd}
          onPointerCancel={handleKeysPointerEnd}
          onLostPointerCapture={handleKeysPointerEnd}
        >
          <div className="white-keys-row">
            {WHITE_KEYS.map((k) => {
              const isPressed = pressedIds.has(k.id);
              const isGuided = expectedGuideNoteId === k.id;
              return (
                <div
                  key={k.id}
                  data-note-id={k.id}
                  role="button"
                  aria-label={k.label}
                  className={`white-key ${isPressed ? 'pressed' : ''} ${isGuided ? 'guided' : ''}`}
                  style={{ '--key-tint': k.glowTint } as React.CSSProperties}
                >
                  {isGuided && (
                    <span className="guide-star-badge" aria-hidden="true">
                      ⭐
                    </span>
                  )}
                  <span className="white-key-label" style={{ color: k.labelColor }}>
                    {k.label}
                  </span>
                </div>
              );
            })}
          </div>

          {BLACK_KEYS.map((k) => {
            const isPressed = pressedIds.has(k.id);
            const isGuided = expectedGuideNoteId === k.id;
            const leftPercent = ((k.blackOffset ?? 0) / 8) * 100;
            return (
              <div
                key={k.id}
                data-note-id={k.id}
                role="button"
                aria-label={k.label}
                className={`black-key ${isPressed ? 'pressed' : ''} ${isGuided ? 'guided' : ''}`}
                style={{ left: `${leftPercent}%` }}
              />
            );
          })}
        </div>
      </div>

      {/* Song Selector Modal */}
      {showSongModal && (
        <div className="modal-backdrop" onClick={() => setShowSongModal(false)}>
          <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
            <div className="parent-header">
              <h2>🎵 おてほんの きょく</h2>
              <button
                type="button"
                className="parent-close-btn"
                onClick={() => setShowSongModal(false)}
              >
                とじる
              </button>
            </div>
            <div className="song-choice-list">
              <button
                type="button"
                className={`song-choice-btn ${selectedSongId === null ? 'active' : ''}`}
                onClick={() => handleSelectSong(null)}
              >
                <span>✨ じゆうに ひく（ガイドなし）</span>
                <span className="song-choice-credit">フリー</span>
              </button>
              {GUIDE_SONGS.map((song) => (
                <button
                  key={song.id}
                  type="button"
                  className={`song-choice-btn ${selectedSongId === song.id ? 'active' : ''}`}
                  onClick={() => handleSelectSong(song.id)}
                >
                  <span>🎵 {song.title}</span>
                  <span className="song-choice-credit">{song.credit}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Saved Melodies Modal */}
      {showSavedModal && (
        <div className="modal-backdrop" onClick={() => setShowSavedModal(false)}>
          <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
            <div className="parent-header">
              <h2>⭐ ろくおんした きょく</h2>
              <button
                type="button"
                className="parent-close-btn"
                onClick={() => setShowSavedModal(false)}
              >
                とじる
              </button>
            </div>
            {recordedEvents.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <button
                  type="button"
                  className="glossy-btn btn-confirm-exit"
                  style={{ fontSize: 16, padding: '10px 18px' }}
                  onClick={handleSaveRecording}
                >
                  ✨ いまの ろくおんを ほぞんする（{recordedEvents.length}おん）
                </button>
              </div>
            )}
            {recordings.length === 0 ? (
              <p className="status-note">
                「● ろくおん」で ピアノを ひくと、ここに ほぞんできます！
              </p>
            ) : (
              <div className="song-choice-list">
                {recordings.map((rec) => (
                  <div key={rec.id} className="song-choice-btn">
                    <button
                      type="button"
                      style={{ flex: 1, textAlign: 'left', fontWeight: 900, fontSize: 17 }}
                      onClick={() => {
                        setShowSavedModal(false);
                        playEvents(rec.events);
                      }}
                    >
                      ▶ {rec.name}（{rec.events.length}おん）
                    </button>
                    <button
                      type="button"
                      className="fav-del-btn"
                      aria-label="けす"
                      onClick={() => handleDeleteRecording(rec.id)}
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
