import web from './platform/web.js';

// Boot order: pick the platform (Electron preload, Android app, or plain browser), then app.js, then mobile.js.
async function pickPlatform() {
  if (window.platform) return; // desktop: the Electron preload already defined it
  window.platform = web;
  try {
    const { Capacitor } = await import('@capacitor/core');
    if (Capacitor.isNativePlatform()) {
      const native = await import('./platform/capacitor.js');
      window.platform = await native.default();
    }
  } catch (_) { /* not running inside the Android app */ }
}

pickPlatform().then(() => {
  // app.js is the app itself. It is a classic script (not a module) so its top-level names stay global,
  // and it must run after window.platform exists.
  const s = document.createElement('script');
  s.src = import.meta.env.BASE_URL + 'app.js';
  // mobile.js runs after app.js: bottom tab bar, Trade button, in-app docs pages, no multi-window.
  s.onload = () => {
    const m = document.createElement('script');
    m.src = import.meta.env.BASE_URL + 'mobile.js';
    document.body.appendChild(m);
  };
  document.body.appendChild(s);
});
