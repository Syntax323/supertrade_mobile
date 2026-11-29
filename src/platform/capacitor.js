// Android platform (Capacitor). API keys are kept in the Android Keystore through the secure-storage
// plugin, never in localStorage. app.js reads keys synchronously, so they are loaded into memory
// once at startup and written back to secure storage whenever they change.
const PFX = 'alpaca';

export default async function nativePlatform() {
  const { SecureStorage } = await import('@aparajita/capacitor-secure-storage');
  const { Browser } = await import('@capacitor/browser');
  const cache = new Map(); // 'main' or a slot id -> { id, secret }
  const name = (slot) => (slot === 'main' ? PFX : PFX + '.' + slot);

  try {
    const keys = await SecureStorage.keys();
    for (const k of keys) {
      if (k !== PFX && !k.startsWith(PFX + '.')) continue;
      try {
        const raw = await SecureStorage.get(k);
        const v = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (v && v.id && v.secret) cache.set(k === PFX ? 'main' : k.slice(PFX.length + 1), v);
      } catch (_) { /* a corrupt entry is ignored */ }
    }
  } catch (_) { /* secure storage unavailable: start with no saved keys */ }

  const put = (slot, v) => {
    if (v && v.id && v.secret) {
      cache.set(slot, v);
      SecureStorage.set(name(slot), JSON.stringify({ id: v.id, secret: v.secret })).catch(() => {});
    } else {
      cache.delete(slot);
      SecureStorage.remove(name(slot)).catch(() => {});
    }
  };

  return {
    name: 'android',
    // Links open in an in-app browser tab (Chrome Custom Tab) that closes back into the app.
    openExternal: (url) => Browser.open({ url, presentationStyle: 'popover' }).catch(() => { window.open(url, '_blank'); }),
    keys: {
      get: () => cache.get('main') || null,
      set: (v) => put('main', v),
      getSlot: (id) => cache.get(String(id)) || null,
      setSlot: (id, v) => put(String(id), v),
    },
  };
}
