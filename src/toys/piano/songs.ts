export interface PianoKeyDef {
  id: string;
  label: string;
  freq: number;
  isBlack: boolean;
  labelColor: string;
  glowTint: string;
  /** Position ratio (0..8) for black key placement between white keys */
  blackOffset?: number;
  keyboardKey: string;
}

export const PIANO_KEYS: PianoKeyDef[] = [
  { id: 'C4', label: 'ド', freq: 261.63, isBlack: false, labelColor: '#e84380', glowTint: '#ffd6e8', keyboardKey: 'a' },
  { id: 'C#4', label: 'ド#', freq: 277.18, isBlack: true, labelColor: '#f9a8d4', glowTint: '#f472b6', blackOffset: 0.68, keyboardKey: 'w' },
  { id: 'D4', label: 'レ', freq: 293.66, isBlack: false, labelColor: '#ea7a2a', glowTint: '#ffe4c4', keyboardKey: 's' },
  { id: 'D#4', label: 'レ#', freq: 311.13, isBlack: true, labelColor: '#fed7aa', glowTint: '#fb923c', blackOffset: 1.72, keyboardKey: 'e' },
  { id: 'E4', label: 'ミ', freq: 329.63, isBlack: false, labelColor: '#36a852', glowTint: '#d6f7df', keyboardKey: 'd' },
  { id: 'F4', label: 'ファ', freq: 349.23, isBlack: false, labelColor: '#d95796', glowTint: '#ffd8ee', keyboardKey: 'f' },
  { id: 'F#4', label: 'ファ#', freq: 369.99, isBlack: true, labelColor: '#fbcfe8', glowTint: '#f472b6', blackOffset: 3.66, keyboardKey: 't' },
  { id: 'G4', label: 'ソ', freq: 392.0, isBlack: false, labelColor: '#e09b16', glowTint: '#fff0b3', keyboardKey: 'g' },
  { id: 'G#4', label: 'ソ#', freq: 415.3, isBlack: true, labelColor: '#fde68a', glowTint: '#facc15', blackOffset: 4.7, keyboardKey: 'y' },
  { id: 'A4', label: 'ラ', freq: 440.0, isBlack: false, labelColor: '#7c5ce6', glowTint: '#e3d9ff', keyboardKey: 'h' },
  { id: 'A#4', label: 'ラ#', freq: 466.16, isBlack: true, labelColor: '#ddd6fe', glowTint: '#a78bfa', blackOffset: 5.74, keyboardKey: 'u' },
  { id: 'B4', label: 'シ', freq: 493.88, isBlack: false, labelColor: '#2c9ce0', glowTint: '#d2efff', keyboardKey: 'j' },
  { id: 'C5', label: 'ド', freq: 523.25, isBlack: false, labelColor: '#e84380', glowTint: '#ffd6e8', keyboardKey: 'k' },
];

export const WHITE_KEYS = PIANO_KEYS.filter((k) => !k.isBlack);
export const BLACK_KEYS = PIANO_KEYS.filter((k) => k.isBlack);

export const KEY_BY_ID: Record<string, PianoKeyDef> = Object.fromEntries(
  PIANO_KEYS.map((k) => [k.id, k])
);

export interface GuideNote {
  noteId: string;
  beats: number;
}

export interface GuideSong {
  id: string;
  title: string;
  credit: string;
  tempoBpm: number;
  notes: GuideNote[];
}

// All songs below are verified Public Domain traditional folk songs / classical melodies
export const GUIDE_SONGS: GuideSong[] = [
  {
    id: 'kirakira',
    title: 'きらきらぼし',
    credit: 'フランスみんよう',
    tempoBpm: 112,
    notes: [
      { noteId: 'C4', beats: 1 }, { noteId: 'C4', beats: 1 }, { noteId: 'G4', beats: 1 }, { noteId: 'G4', beats: 1 },
      { noteId: 'A4', beats: 1 }, { noteId: 'A4', beats: 1 }, { noteId: 'G4', beats: 2 },
      { noteId: 'F4', beats: 1 }, { noteId: 'F4', beats: 1 }, { noteId: 'E4', beats: 1 }, { noteId: 'E4', beats: 1 },
      { noteId: 'D4', beats: 1 }, { noteId: 'D4', beats: 1 }, { noteId: 'C4', beats: 2 },
    ],
  },
  {
    id: 'chocho',
    title: 'ちょうちょう',
    credit: 'ドイツみんよう',
    tempoBpm: 118,
    notes: [
      { noteId: 'G4', beats: 1 }, { noteId: 'E4', beats: 1 }, { noteId: 'E4', beats: 2 },
      { noteId: 'F4', beats: 1 }, { noteId: 'D4', beats: 1 }, { noteId: 'D4', beats: 2 },
      { noteId: 'C4', beats: 1 }, { noteId: 'D4', beats: 1 }, { noteId: 'E4', beats: 1 }, { noteId: 'F4', beats: 1 },
      { noteId: 'G4', beats: 1 }, { noteId: 'G4', beats: 1 }, { noteId: 'G4', beats: 2 },
    ],
  },
  {
    id: 'kaeru',
    title: 'かえるのうた',
    credit: 'ドイツみんよう',
    tempoBpm: 120,
    notes: [
      { noteId: 'C4', beats: 1 }, { noteId: 'D4', beats: 1 }, { noteId: 'E4', beats: 1 }, { noteId: 'F4', beats: 1 },
      { noteId: 'E4', beats: 1 }, { noteId: 'D4', beats: 1 }, { noteId: 'C4', beats: 2 },
      { noteId: 'E4', beats: 1 }, { noteId: 'F4', beats: 1 }, { noteId: 'G4', beats: 1 }, { noteId: 'A4', beats: 1 },
      { noteId: 'G4', beats: 1 }, { noteId: 'F4', beats: 1 }, { noteId: 'E4', beats: 2 },
    ],
  },
  {
    id: 'mary',
    title: 'メリーさんのひつじ',
    credit: 'アメリカみんよう',
    tempoBpm: 118,
    notes: [
      { noteId: 'E4', beats: 1 }, { noteId: 'D4', beats: 1 }, { noteId: 'C4', beats: 1 }, { noteId: 'D4', beats: 1 },
      { noteId: 'E4', beats: 1 }, { noteId: 'E4', beats: 1 }, { noteId: 'E4', beats: 2 },
      { noteId: 'D4', beats: 1 }, { noteId: 'D4', beats: 1 }, { noteId: 'D4', beats: 2 },
      { noteId: 'E4', beats: 1 }, { noteId: 'G4', beats: 1 }, { noteId: 'G4', beats: 2 },
    ],
  },
  {
    id: 'musunde',
    title: 'むすんでひらいて',
    credit: 'ルソー',
    tempoBpm: 115,
    notes: [
      { noteId: 'E4', beats: 1 }, { noteId: 'E4', beats: 1 }, { noteId: 'E4', beats: 1 }, { noteId: 'D4', beats: 0.5 }, { noteId: 'C4', beats: 0.5 },
      { noteId: 'D4', beats: 1 }, { noteId: 'D4', beats: 1 }, { noteId: 'C4', beats: 2 },
      { noteId: 'G4', beats: 1 }, { noteId: 'G4', beats: 1 }, { noteId: 'F4', beats: 1 }, { noteId: 'F4', beats: 1 },
      { noteId: 'E4', beats: 1 }, { noteId: 'E4', beats: 1 }, { noteId: 'D4', beats: 2 },
    ],
  },
  {
    id: 'bunbunbun',
    title: 'ぶんぶんぶん',
    credit: 'ボヘミアみんよう',
    tempoBpm: 120,
    notes: [
      { noteId: 'G4', beats: 1 }, { noteId: 'F4', beats: 1 }, { noteId: 'E4', beats: 2 },
      { noteId: 'D4', beats: 0.5 }, { noteId: 'E4', beats: 0.5 }, { noteId: 'F4', beats: 0.5 }, { noteId: 'D4', beats: 0.5 }, { noteId: 'C4', beats: 2 },
      { noteId: 'E4', beats: 0.5 }, { noteId: 'F4', beats: 0.5 }, { noteId: 'G4', beats: 0.5 }, { noteId: 'E4', beats: 0.5 },
      { noteId: 'D4', beats: 0.5 }, { noteId: 'E4', beats: 0.5 }, { noteId: 'F4', beats: 0.5 }, { noteId: 'D4', beats: 0.5 },
      { noteId: 'G4', beats: 1 }, { noteId: 'F4', beats: 1 }, { noteId: 'E4', beats: 2 },
    ],
  },
  {
    id: 'ode',
    title: 'よろこびのうた',
    credit: 'ベートーヴェン',
    tempoBpm: 112,
    notes: [
      { noteId: 'E4', beats: 1 }, { noteId: 'E4', beats: 1 }, { noteId: 'F4', beats: 1 }, { noteId: 'G4', beats: 1 },
      { noteId: 'G4', beats: 1 }, { noteId: 'F4', beats: 1 }, { noteId: 'E4', beats: 1 }, { noteId: 'D4', beats: 1 },
      { noteId: 'C4', beats: 1 }, { noteId: 'C4', beats: 1 }, { noteId: 'D4', beats: 1 }, { noteId: 'E4', beats: 1 },
      { noteId: 'E4', beats: 1.5 }, { noteId: 'D4', beats: 0.5 }, { noteId: 'D4', beats: 2 },
    ],
  },
];
