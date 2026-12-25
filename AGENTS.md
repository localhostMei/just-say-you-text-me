# AGENTS.md

## Repo layout & commands
- The real app is `slop/` (React 18 + Vite 6, `"type": "module"`). Run all npm commands from `slop/`: `npm run dev`, `npm run build`, `npm run preview`. There are no test, lint, typecheck, or CI scripts.
- Root `package-lock.json` is an empty stub; root `README.md` and `slop/README.md` are stale marketing/feature docs (native app, E2EE, preview port 4175). Trust `slop/package.json` and the source.
- Root `.gitignore` only ignores Office temp/lock files: `slop/node_modules` (~2309 files) and hashed `slop/dist/` assets are tracked in git. Avoid `npm install` and unnecessary `dist` churn; never delete `node_modules`.

## Architecture & state
- `slop/src/App.jsx` is the single app entrypoint (mounted via `slop/src/main.jsx` inside an `ErrorBoundary` whose "Clear local data and reload" button wipes all localStorage/sessionStorage). UI components are in `slop/src/components/`, helpers/i18n in `slop/src/lib/`.
- `App.jsx` persists state directly through `slop/src/lib/storage.js` under `localStorage['jsytm_state_v1']`, with cross-tab sync via `storage` events on `jsytm_state_v1` and `jsytm_prefs_v1`. `slop/src/lib/db.js` (`jsytm_db_v1`) is an async wrapper that mirrors to that key, but `App.jsx` does not use it — editing `db.js` alone has no runtime effect.
- Login session lives in `sessionStorage['jsytm_session_v1']` (one account per tab). Cross-tab call signaling uses the shared `state.activeCall` object in `jsytm_state_v1`; calls must keep working when `getUserMedia` hangs or is denied (1.5s timeout fallback).
- `slop/src/crypto.js` still wraps messages with an `e2e:` prefix. Call `primeDecryptCache(chatId, text, plain)` from `src/lib/useDecryptedText.js` before adding sent/edited/system messages, or sent messages briefly flash ciphertext.
- Translations live in `I18N.cs` and `I18N.en` in `slop/src/lib/constants.js` (212 keys each); every new `t('key')` must be added to both dicts. Demo logins: `anna@jsytm.cz / heslo123`, `jan@jsytm.cz / heslo123`, `admin@jsytm.cz / admin123` (admin role required for the admin panel).

## Editing pitfalls
- Write Czech diacritics with UTF-8-safe file tools (Edit/Write), never PowerShell here-strings/`Set-Content`: shell-based edits have silently corrupted Czech literals into `?`/`A?` mojibake.
- `npm run build` does not catch missing React hook/component imports or malformed JSX attribute expressions (past crashes: `modal is not defined`, `useRef is not defined`, `Avatar is not defined`). Smoke-test modals in the browser console after component edits.
