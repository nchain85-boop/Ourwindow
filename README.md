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

### Option A — your own VPS (recommended for China)
Use a small Ubuntu/Debian server reachable from both countries. Hong Kong, Singapore or Tokyo regions work well and need no ICP licence (a server *inside* mainland China requires an ICP-filed domain).

1. Point a domain (or subdomain) at the server's IP with an `A` record, and open ports 80 and 443.
2. On the server:

   ```bash
   sudo git clone -b claude/ourwindow-pwa-couples-944yy7 https://github.com/nchain85-boop/Ourwindow.git /opt/ourwindow
   cd /opt/ourwindow
   sudo DOMAIN=ourwindow.example.com ./deploy/install.sh
   ```

   (For a private repo, `git clone` will ask for your GitHub username and a personal access token.)

This installs Node.js 22 and Caddy (automatic HTTPS), builds the app, and runs it with the PIN sync server as the `ourwindow` systemd service. Room data is kept in `/var/lib/ourwindow/rooms.json`.

- Update after new commits: `cd /opt/ourwindow && sudo ./deploy/update.sh`
- Logs: `journalctl -u ourwindow -f`

### Option B — static hosting only
`npm run build` and upload `dist/` to any static host. Without a sync server the app works fully offline on each phone, and plans and the reunion can be sent as **share links** (e.g. over WeChat). To add live sync later, run the sync server elsewhere and either set `VITE_SYNC_URL=https://your-sync-host` at build time or enter it under *Settings → Advanced*. Set `ALLOW_ORIGIN` on the server to your app's origin.

> Pick a host that is reachable from mainland China. Many popular free hosts (Vercel, Netlify, GitHub Pages, Cloudflare) are slow or blocked there.

## Privacy note
The 6-digit PIN is a convenience code, not strong authentication. Anyone who learns it can read and edit the room. The server rate-limits requests to slow down guessing.
