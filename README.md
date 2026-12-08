# OurWindow 💞

A mobile-first PWA for a long-distance couple — one in the UK (`Europe/London`), one in China (`Asia/Shanghai`).

- **Live dual clocks** with an *Awake & Free / Busy / Sleeping* status toggle (synced to your partner).
- **24-hour overlap timeline** with highlighted *Golden Windows* (UK morning ↔ China late afternoon, UK afternoon ↔ China evening). Tap any hour for exact converted times.
- **Mini-date proposal cards** (Morning Coffee & Evening Tea, Watch a Show, …) shared via a **6-digit room PIN**; accept/decline, add to calendar (.ics), or share as a link.
- **Reunion countdown** banner with optional goodbye→hello progress bar.

All times are computed live with `Intl.DateTimeFormat` and IANA zones, so GMT ↔ BST changes are automatic. No Google Fonts/Firebase/Analytics/Google APIs, and no CDNs. Everything is bundled, so the app loads in mainland China without a VPN. See `CLAUDE.md`.

## Develop

```bash
npm install
npm run sync-server   # terminal 1 – optional, enables live PIN sync (port 8787)
npm run dev           # terminal 2 – Vite proxies /api to the sync server
```

## Deploy

### Option A — one server for app + sync (recommended for China)
On any VPS reachable from both countries (e.g. Hong Kong, Singapore, Tokyo, or an Alibaba/Tencent Cloud region):

```bash
npm ci && npm run build
PORT=8787 DATA_DIR=/var/lib/ourwindow npm run sync-server
```

Put it behind HTTPS (Caddy/nginx). PWAs and service workers need HTTPS. Room data is stored in `DATA_DIR/rooms.json`.

### Option B — static hosting only
`npm run build` and upload `dist/` to any static host. Without a sync server the app works fully offline on each phone, and plans and the reunion can be sent as **share links** (e.g. over WeChat). To add live sync later, run the sync server elsewhere and either set `VITE_SYNC_URL=https://your-sync-host` at build time or enter it under *Settings → Advanced*. Set `ALLOW_ORIGIN` on the server to your app's origin.

> Pick a host that is reachable from mainland China. Many popular free hosts (Vercel, Netlify, GitHub Pages, Cloudflare) are slow or blocked there.

## Privacy note
The 6-digit PIN is a convenience code, not strong authentication. Anyone who learns it can read and edit the room. The server rate-limits requests to slow down guessing.
