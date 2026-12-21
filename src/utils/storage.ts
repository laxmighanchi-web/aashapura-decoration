import type {PhotoItem} from '../types/portfolio';
import {BRAND_INFO} from '../types/portfolio';

const DB_NAME = 'aashapura_decoration_lookbook';
const DB_VERSION = 1;
const PHOTOS_STORE = 'custom_photos';
const META_STORE = 'meta';

const LS_HIDDEN_KEY = 'aashapura_hidden_defaults_v1';
const LS_PIN_KEY = 'aashapura_admin_pin_v2';
const LS_LOGO_KEY = 'aashapura_custom_logo_v1';
const LS_PHOTOS_FALLBACK_KEY = 'aashapura_custom_photos_v1';
const LS_CATEGORIES_KEY = 'aashapura_custom_categories_v1';
const LS_OVERRIDES_KEY = 'aashapura_photo_overrides_v1';

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(PHOTOS_STORE)) {
          db.createObjectStore(PHOTOS_STORE, {keyPath: 'id'});
        }
        if (!db.objectStoreNames.contains(META_STORE)) {
          db.createObjectStore(META_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadCustomPhotos(): Promise<PhotoItem[]> {
  const db = await openDatabase();
  if (!db) {
    try {
      const raw = window.localStorage.getItem(LS_PHOTOS_FALLBACK_KEY);
      return raw ? (JSON.parse(raw) as PhotoItem[]) : [];
    } catch {
      return [];
    }
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(PHOTOS_STORE, 'readonly');
      const store = tx.objectStore(PHOTOS_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as PhotoItem[]) || [];
        items.sort((a, b) => b.createdAt - a.createdAt);
        resolve(items);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function saveCustomPhoto(photo: PhotoItem): Promise<void> {
  const db = await openDatabase();
  if (!db) {
    try {
      const existing = await loadCustomPhotos();
      window.localStorage.setItem(
        LS_PHOTOS_FALLBACK_KEY,
        JSON.stringify([photo, ...existing]),
      );
    } catch {
      // Storage full fallback ignored gracefully
    }
    return;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTOS_STORE, 'readwrite');
    tx.objectStore(PHOTOS_STORE).put(photo);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteCustomPhoto(id: string): Promise<void> {
  const db = await openDatabase();
  if (!db) {
    try {
      const existing = await loadCustomPhotos();
      window.localStorage.setItem(
        LS_PHOTOS_FALLBACK_KEY,
        JSON.stringify(existing.filter((p) => p.id !== id)),
      );
    } catch {
      // Ignore
    }
    return;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTOS_STORE, 'readwrite');
    tx.objectStore(PHOTOS_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function loadHiddenDefaultIds(): string[] {
  try {
    const raw = window.localStorage.getItem(LS_HIDDEN_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function saveHiddenDefaultIds(ids: string[]): void {
  try {
    window.localStorage.setItem(LS_HIDDEN_KEY, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

export function loadAdminPin(): string {
  try {
    return window.localStorage.getItem(LS_PIN_KEY) || BRAND_INFO.defaultPin;
  } catch {
    return BRAND_INFO.defaultPin;
  }
}

export function saveAdminPin(pin: string): void {
  try {
    window.localStorage.setItem(LS_PIN_KEY, pin);
  } catch {
    // Ignore
  }
}

export function loadCustomCategories(): string[] {
  try {
    const raw = window.localStorage.getItem(LS_CATEGORIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set(
      ['Wedding', 'Haldi', 'Mehndi', 'Reception', 'Birthday'].map((c) =>
        c.toLowerCase(),
      ),
    );
    const unique: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const trimmed = item.trim().replace(/\s+/g, ' ');
      const lower = trimmed.toLowerCase();
      if (!trimmed || lower === 'all' || seen.has(lower)) continue;
      seen.add(lower);
      unique.push(trimmed);
    }
    return unique;
  } catch {
    return [];
  }
}

export function saveCustomCategories(categories: string[]): void {
  try {
    window.localStorage.setItem(LS_CATEGORIES_KEY, JSON.stringify(categories));
  } catch {
    // Ignore
  }
}

export interface PhotoOverride {
  title?: string;
  category?: string;
}

export function loadPhotoOverrides(): Record<string, PhotoOverride> {
  try {
    const raw = window.localStorage.getItem(LS_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, PhotoOverride>) : {};
  } catch {
    return {};
  }
}

export function savePhotoOverrides(overrides: Record<string, PhotoOverride>): void {
  try {
    window.localStorage.setItem(LS_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {
    // Ignore
  }
}

export async function loadCustomLogo(): Promise<string | null> {
  const db = await openDatabase();
  if (!db) {
    try {
      return window.localStorage.getItem(LS_LOGO_KEY);
    } catch {
      return null;
    }
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(META_STORE, 'readonly');
      const req = tx.objectStore(META_STORE).get('custom_logo');
      req.onsuccess = () => resolve((req.result as string | undefined) || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCustomLogo(dataUrl: string | null): Promise<void> {
  const db = await openDatabase();
  if (!db) {
    try {
      if (dataUrl) {
        window.localStorage.setItem(LS_LOGO_KEY, dataUrl);
      } else {
        window.localStorage.removeItem(LS_LOGO_KEY);
      }
    } catch {
      // Ignore
    }
    return;
  }
  return new Promise((resolve) => {
    const tx = db.transaction(META_STORE, 'readwrite');
    const store = tx.objectStore(META_STORE);
    if (dataUrl) {
      store.put(dataUrl, 'custom_logo');
    } else {
      store.delete('custom_logo');
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export interface CompressedImageResult {
  dataUrl: string;
  aspect: 'portrait' | 'landscape' | 'square';
}

export function compressImageFile(
  file: File,
  maxDimension = 1440,
  quality = 0.84,
): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode image'));
      img.onload = () => {
        const naturalWidth = img.naturalWidth || 1000;
        const naturalHeight = img.naturalHeight || 1000;
        const ratio = naturalWidth / naturalHeight;

        let aspect: 'portrait' | 'landscape' | 'square' = 'square';
        if (ratio > 1.15) aspect = 'landscape';
        else if (ratio < 0.88) aspect = 'portrait';

        let width = naturalWidth;
        let height = naturalHeight;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({dataUrl: String(reader.result), aspect});
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({dataUrl, aspect});
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function titleFromFilename(filename: string): string {
  const withoutExt = filename.replace(/\.[^.]+$/, '');
  const cleaned = withoutExt
    .replace(/[_-]+/g, ' ')
    .replace(/\b(IMG|DSC|WA|PHOTO|IMAGE|COPY|FINAL|\d+)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'Event Decor Setup';
  const words = cleaned.split(' ').slice(0, 3);
  return words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}
