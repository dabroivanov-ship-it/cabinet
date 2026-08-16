const noopStorage: Storage = {
  get length() {
    return 0;
  },
  clear() {},
  getItem() {
    return null;
  },
  key() {
    return null;
  },
  removeItem() {},
  setItem() {},
};

function probeStorage(storage: Storage | null | undefined): Storage | null {
  if (!storage) return null;

  try {
    const probe = '__cabinet_storage_probe__';
    storage.setItem(probe, probe);
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

export function getSafeLocalStorage(): Storage {
  if (typeof window === 'undefined') return noopStorage;
  return probeStorage(window.localStorage) ?? noopStorage;
}

export function getSafeSessionStorage(): Storage {
  if (typeof window === 'undefined') return noopStorage;
  return probeStorage(window.sessionStorage) ?? noopStorage;
}
