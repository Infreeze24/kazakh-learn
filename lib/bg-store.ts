// Свой фон (фото, GIF или видео) хранится в IndexedDB — встроенной базе
// браузера. В отличие от localStorage, она вмещает большие файлы.
// Файл остаётся только на этом устройстве и никуда не отправляется.

const DB_NAME = "kl-store";
const STORE = "files";
const KEY = "custom-bg";

export const BG_EVENT = "kl-bg-changed";
export const MAX_BG_SIZE = 30 * 1024 * 1024; // 30 МБ

export type StoredBg = { blob: Blob; type: string; name: string };

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = action(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function saveCustomBg(file: File): Promise<void> {
  const value: StoredBg = { blob: file, type: file.type, name: file.name };
  await run("readwrite", (store) => store.put(value, KEY));
  window.dispatchEvent(new Event(BG_EVENT));
}

export async function loadCustomBg(): Promise<StoredBg | null> {
  const value = await run<StoredBg | undefined>("readonly", (store) =>
    store.get(KEY),
  );
  return value ?? null;
}

export async function clearCustomBg(): Promise<void> {
  await run("readwrite", (store) => store.delete(KEY));
  window.dispatchEvent(new Event(BG_EVENT));
}
