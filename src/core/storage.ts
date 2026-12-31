import type {
  AppSaveData,
  PianoInstrument,
  RecordedNoteEvent,
  SavedPianoMelody,
  StageProgress,
  ThemeId,
} from './types';

const DB_NAME = 'kirakira-omochabako-db';
const DB_VERSION = 1;
const STORE_NAME = 'appdata';
const DATA_KEY = 'save';
const LS_CACHE_KEY = 'kirakira-omochabako-save-v1';

export const DEFAULT_SAVE_DATA: AppSaveData = {
  version: 1,
  themeId: 'princess',
  volume: 0.8,
  aiueoFavorites: ['ぷりんせす', 'おひめさま', 'だいすき'],
  platformerProgress: {},
  pianoRecordings: [],
};

const VALID_INSTRUMENTS: readonly PianoInstrument[] = ['piano', 'orgel', 'marimba', 'magic'];
const MAX_RECORDINGS = 20;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isFiniteNonNegative(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

function sanitizePlatformerProgress(raw: unknown): Record<number, StageProgress> {
  const out: Record<number, StageProgress> = {};
  if (!isPlainObject(raw)) return out;
  for (const [rawKey, rawVal] of Object.entries(raw)) {
    const stageId = Number(rawKey);
    if (!Number.isInteger(stageId) || stageId <= 0) continue;
    if (!isPlainObject(rawVal)) continue;
    const { cleared, bestGems, totalGems } = rawVal;
    if (typeof cleared !== 'boolean') continue;
    if (!isFiniteNonNegative(bestGems) || !isFiniteNonNegative(totalGems)) continue;
    out[stageId] = {
      cleared,
      bestGems: Math.floor(bestGems),
      totalGems: Math.floor(totalGems),
    };
  }
  return out;
}

function sanitizeNoteEvent(raw: unknown): RecordedNoteEvent | null {
  if (!isPlainObject(raw)) return null;
  const { noteId, timeMs, durationMs, instrument } = raw;
  if (typeof noteId !== 'string' || noteId.length === 0) return null;
  if (!isFiniteNonNegative(timeMs)) return null;
  if (typeof durationMs !== 'number' || !Number.isFinite(durationMs) || durationMs <= 0) return null;
  if (typeof instrument !== 'string' || !VALID_INSTRUMENTS.includes(instrument as PianoInstrument)) {
    return null;
  }
  return { noteId, timeMs, durationMs, instrument: instrument as PianoInstrument };
}

function sanitizePianoRecordings(raw: unknown): SavedPianoMelody[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedPianoMelody[] = [];
  for (const item of raw) {
    if (out.length >= MAX_RECORDINGS) break;
    if (!isPlainObject(item)) continue;
    const { id, name, createdAt, events } = item;
    if (typeof id !== 'string' || id.trim().length === 0) continue;
    if (typeof name !== 'string') continue;
    if (typeof createdAt !== 'number' || !Number.isFinite(createdAt)) continue;
    if (!Array.isArray(events)) continue;
    const cleanEvents: RecordedNoteEvent[] = [];
    for (const ev of events) {
      const clean = sanitizeNoteEvent(ev);
      if (clean) cleanEvents.push(clean);
    }
    out.push({ id, name, createdAt, events: cleanEvents });
  }
  return out;
}

function sanitizeSaveData(raw: unknown): AppSaveData {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SAVE_DATA };
  const obj = raw as Partial<AppSaveData>;
  const validThemes: ThemeId[] = ['princess', 'unicorn', 'mermaid', 'starry'];
  const themeId: ThemeId =
    obj.themeId && validThemes.includes(obj.themeId) ? obj.themeId : 'princess';
  const volume =
    typeof obj.volume === 'number' && Number.isFinite(obj.volume)
      ? Math.min(1, Math.max(0, obj.volume))
      : DEFAULT_SAVE_DATA.volume;
  const aiueoFavorites = Array.isArray(obj.aiueoFavorites)
    ? obj.aiueoFavorites.filter((v): v is string => typeof v === 'string').slice(0, 30)
    : [...DEFAULT_SAVE_DATA.aiueoFavorites];
  const platformerProgress = sanitizePlatformerProgress(obj.platformerProgress);
  const pianoRecordings = sanitizePianoRecordings(obj.pianoRecordings);

  return {
    version: 1,
    themeId,
    volume,
    aiueoFavorites,
    platformerProgress,
    pianoRecordings,
  };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not available'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function loadInitialSync(): AppSaveData {
  try {
    const str = localStorage.getItem(LS_CACHE_KEY);
    if (str) {
      return sanitizeSaveData(JSON.parse(str));
    }
  } catch {
    // Ignore storage read error
  }
  return { ...DEFAULT_SAVE_DATA };
}

export async function loadSaveData(): Promise<AppSaveData> {
  try {
    const db = await openDB();
    const data = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(DATA_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (data) {
      const clean = sanitizeSaveData(data);
      try {
        localStorage.setItem(LS_CACHE_KEY, JSON.stringify(clean));
      } catch {
        // ignore quota
      }
      return clean;
    }
  } catch {
    // Fallback to localStorage
  }
  return loadInitialSync();
}

export async function persistSaveData(data: AppSaveData): Promise<void> {
  const clean = sanitizeSaveData(data);
  try {
    localStorage.setItem(LS_CACHE_KEY, JSON.stringify(clean));
  } catch {
    // ignore
  }
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(clean, DATA_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // IndexedDB unavailable; localStorage already saved
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage && navigator.storage.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    // ignore
  }
  return false;
}

export function exportBackupJson(data: AppSaveData): string {
  return JSON.stringify(data, null, 2);
}

export function parseBackupJson(jsonText: string): AppSaveData {
  const parsed = JSON.parse(jsonText);
  return sanitizeSaveData(parsed);
}
