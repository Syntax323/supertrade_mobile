# Stock Monitor: phone version

The vertical (phone) layout of the Alpaca stock monitor. It is the same app as the desktop version, copied from
`trading/` and reshaped for a phone: one column, a bottom tab bar, a bottom-sheet trading panel and touch charts.
It is a plain web build, so you can test it on your PC (phone-sized window) before it is wrapped as an Android app.

## Run it on the PC

```
npm install
npm run dev
```

Open http://localhost:5173 and make the window phone-shaped: in Chrome or Edge press F12, then Ctrl+Shift+M
(device toolbar) and pick a phone such as Pixel 7. Use the device toolbar's touch mode so mouse drags act like finger drags.
Two-finger pinch: hold Shift while dragging in the device toolbar.

Then press the menu button (top right), paste your Alpaca **paper** key ID and secret under "Alpaca API keys" and press Save keys.
Keys are kept in this browser's storage only. They are never written into the built files.

## What changed from the desktop app

- **Layout:** one column, bottom tab bar (Holdings, Charts, Heatmap, News, Screener), menu as a full screen, trading panel as a bottom sheet (the chart stays visible above it; the expand button makes the sheet taller), floating **$ Trade** button on paper accounts.
- **Charts:** one finger pans, two fingers pinch to zoom, double-tap resets. Drawing tools, indicators and the draggable stop loss / take profit / stop / limit lines work with a finger (bigger touch targets).
- **Removed:** every hotkey, split view, "open in a new window", multichart, and the keyboard-only documentation.
- **Documentation and Learning guide:** open as normal pages from the menu, with a Back button.
- **Accounts:** the app opens on the account you used last.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server (also reachable from a phone on the same Wi-Fi) |
| `npm run build:web` | Static build in `dist/` |
| `npm test` | Checks that no keys are in the source and `.env` is ignored |

## Where things live

```
index.html         page markup (plus the bottom tab bar)
src/style.css      desktop styles (shared)
src/mobile.css     phone layout, loaded after style.css
public/app.js      the app (shared with desktop, hotkeys removed, touch added to the chart)
public/mobile.js   runs after app.js: tab bar, Trade button, in-app docs pages
public/docs.html   documentation (no keyboard sections)
public/learn.html  learning guide
```

## Android app (Capacitor)

The phone build is wrapped with [Capacitor](https://capacitorjs.com): the Android app is this same web build running in a WebView.

- **Keys:** inside the app, API keys are stored in the Android Keystore (secure-storage plugin), not in localStorage. In a normal browser they stay in browser storage as before. Nothing is bundled into the APK; you enter your keys on the phone.
- **Build in the cloud (no Android Studio needed):** first move `android-workflow.yml` to `.github/workflows/android.yml` (create those folders; I can't write into `.github`). Then push to GitHub, open the repo's **Actions** tab, choose **Build Android APK**, press **Run workflow**. When it finishes, download the `stock-monitor-debug-apk` artifact, unzip it, and install `app-debug.apk` on the phone (allow "install unknown apps" for the app you open it from). The workflow also runs on every push to `main`.
- **Build locally (optional, needs Android Studio):** `npm install`, `npm run build:web`, `npx cap add android` (first time only), `npm run android:sync`, then `npx cap open android` and press Run.
- **App icon:** `assets/icon-only.png`, `icon-foreground.png` and `icon-background.png` (1024 x 1024) are turned into every Android icon size during the build (`npx capacitor-assets generate --android`).
- The generated `android/` folder is git-ignored; the workflow recreates it each time.
- This is a debug build for your own phone. A signed release build (and the Play Store) would need a signing key, which is not set up.
