export type ThemeId = 'princess' | 'unicorn' | 'mermaid' | 'starry';

export type ToyId = 'aiueo' | 'platformer' | 'piano';

export type PianoInstrument = 'piano' | 'orgel' | 'marimba' | 'magic';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  emoji: string;
  description: string;
  themeColor: string;
  cssVars: Record<string, string>;
  gameColors: {
    skyTop: string;
    skyBottom: string;
    hillFar: string;
    hillNear: string;
    grassTop: string;
    dirt: string;
    dressMain: string;
    dressLight: string;
    castleWall: string;
    castleRoof: string;
    accentSparkle: string;
  };
}

export interface StageProgress {
  cleared: boolean;
  bestGems: number;
  totalGems: number;
}

export interface RecordedNoteEvent {
  noteId: string;
  timeMs: number;
  durationMs: number;
  instrument: PianoInstrument;
}

export interface SavedPianoMelody {
  id: string;
  name: string;
  createdAt: number;
  events: RecordedNoteEvent[];
}

export interface AppSaveData {
  version: number;
  themeId: ThemeId;
  volume: number;
  aiueoFavorites: string[];
  platformerProgress: Record<number, StageProgress>;
  pianoRecordings: SavedPianoMelody[];
}
