import type { AppSaveData, ThemeId } from './types';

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

function sanitizeSaveData(raw: unknown): AppSaveData {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SAVE_DATA };
  const obj = raw as Partial<AppSaveData>;
  const validThemes: ThemeId[] = ['princess', 'unicorn', 'mermaid', 'starry'];
  const themeId: ThemeId =
    obj.themeId && validThemes.includes(obj.themeId) ? obj.themeId : 'princess';
  const volume =
    typeof obj.volume === 'number' && !Number.isNaN(obj.volume)
      ? Math.min(1, Math.max(0, obj.volume))
      : DEFAULT_SAVE_DATA.volume;
  const aiueoFavorites = Array.isArray(obj.aiueoFavorites)
    ? obj.aiueoFavorites.filter((v): v is string => typeof v === 'string').slice(0, 30)
    : [...DEFAULT_SAVE_DATA.aiueoFavorites];
  const platformerProgress =
    obj.platformerProgress && typeof obj.platformerProgress === 'object'
      ? obj.platformerProgress
      : {};
  const pianoRecordings = Array.isArray(obj.pianoRecordings)
    ? obj.pianoRecordings.slice(0, 20)
    : [];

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
