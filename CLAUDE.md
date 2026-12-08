# OurWindow — Project Rules

OurWindow is a mobile-first PWA for a long-distance couple: one partner in the UK
(`Europe/London`), the other in China (`Asia/Shanghai`).

## Strict rules (never break these)

1. **No Google or blocked third-party services.** Never import or reference Google Fonts,
   Firebase, Google Analytics / Tag Manager, or any Google APIs (including `gstatic`,
   `googleapis`, reCAPTCHA, Maps). The app must load fast and reliably in mainland China
   without a VPN.
   - Use the system font stack only (see `tailwind` / `src/index.css`). No webfont CDNs.
   - Bundle every dependency locally through npm/Vite. No runtime `<script>`/`<link>` to CDNs.
   - Analytics, auth, or sync backends must be self-hostable and reachable from China.
2. **Timezones are always computed dynamically** using IANA identifiers
   (`Europe/London`, `Asia/Shanghai`) via JavaScript's `Intl.DateTimeFormat`.
   - Never hard-code UTC offsets (e.g. `+0`, `+1`, `+8`) or a "7/8 hour difference".
   - UK Daylight Saving Time (GMT ↔ BST) must update automatically; derive offsets from
     `Intl.DateTimeFormat(...).formatToParts()` for the specific instant in question.
   - All shared time helpers live in `src/lib/time.js`. Reuse them; do not duplicate logic.

## Stack

- React + Vite, Tailwind CSS (v4, via `@tailwindcss/vite`), `lucide-react` icons.
- Hand-written service worker (`public/sw.js`) + `public/manifest.webmanifest` for PWA.
- Optional zero-dependency sync server in `server/` (Node, no external services).

## Commands

- `npm install` — install deps
- `npm run dev` — dev server
- `npm run build` — production build into `dist/`
- `npm run preview` — preview the build
- `npm run sync-server` — run the optional room-PIN sync server (port 8787)
