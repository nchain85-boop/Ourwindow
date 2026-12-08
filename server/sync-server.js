// OurWindow sync server — zero dependencies, self-hostable anywhere reachable from
// both the UK and mainland China (e.g. a Hong Kong / Singapore / Alibaba Cloud VPS).
//
//   npm run build && npm run sync-server      → serves the app + /api on one port
//
// Env: PORT (8787), HOST (0.0.0.0), DATA_DIR (./data), ALLOW_ORIGIN (*), STATIC_DIR (./dist)
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync, renameSync, createReadStream } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonical, emptyDoc, isValidPin, mergeDocs } from '../src/lib/merge.js';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PORT = Number(process.env.PORT) || 8787;
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = resolve(process.env.DATA_DIR || join(ROOT, 'data'));
const STATIC_DIR = resolve(process.env.STATIC_DIR || join(ROOT, 'dist'));
const ALLOW_ORIGIN = process.env.ALLOW_ORIGIN || '*';
const DB_FILE = join(DATA_DIR, 'rooms.json');
const MAX_BODY = 256 * 1024;

mkdirSync(DATA_DIR, { recursive: true });
let rooms = {};
try {
  rooms = JSON.parse(readFileSync(DB_FILE, 'utf8'));
} catch {
  rooms = {};
}

let saveTimer = null;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = `${DB_FILE}.tmp`;
    writeFileSync(tmp, JSON.stringify(rooms));
    renameSync(tmp, DB_FILE);
  }, 500);
}

// Simple per-IP rate limit to slow down PIN guessing.
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const entry = hits.get(ip) ?? { count: 0, reset: now + 60_000 };
  if (now > entry.reset) Object.assign(entry, { count: 0, reset: now + 60_000 });
  entry.count += 1;
  hits.set(ip, entry);
  return entry.count > 120;
}
setInterval(() => {
  const now = Date.now();
  for (const [ip, e] of hits) if (now > e.reset) hits.delete(ip);
}, 60_000).unref();

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Access-Control-Allow-Origin': ALLOW_ORIGIN,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
    ...(typeof body === 'string' ? {} : { 'Content-Type': 'application/json' }),
    ...headers,
  });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

function readBody(req) {
  return new Promise((ok, fail) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        fail(new Error('too large'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => ok(Buffer.concat(chunks).toString('utf8')));
    req.on('error', fail);
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
};

function serveStatic(req, res, pathname) {
  if (!existsSync(STATIC_DIR)) return send(res, 404, { error: 'not found' });
  let file = normalize(join(STATIC_DIR, decodeURIComponent(pathname)));
  if (!file.startsWith(STATIC_DIR)) return send(res, 403, { error: 'forbidden' });
  if (!existsSync(file) || statSync(file).isDirectory()) file = join(STATIC_DIR, 'index.html'); // SPA fallback
  const immutable = file.includes(`${join(STATIC_DIR, 'assets')}`);
  res.writeHead(200, {
    'Content-Type': MIME[extname(file)] || 'application/octet-stream',
    'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  createReadStream(file).pipe(res);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://local');
  const { pathname } = url;

  if (!pathname.startsWith('/api/')) return serveStatic(req, res, pathname);
  if (req.method === 'OPTIONS') return send(res, 204, '');
  if (pathname === '/api/health') return send(res, 200, { ok: true });

  const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress;
  if (rateLimited(ip)) return send(res, 429, { error: 'slow down' });

  const m = pathname.match(/^\/api\/rooms\/([^/]+)$/);
  if (!m || !isValidPin(m[1])) return send(res, 404, { error: 'not found' });
  const pin = m[1];

  if (req.method === 'GET') return send(res, 200, rooms[pin]?.doc ?? emptyDoc());

  if (req.method === 'POST') {
    let incoming;
    try {
      incoming = JSON.parse(await readBody(req));
    } catch {
      return send(res, 400, { error: 'bad request' });
    }
    const current = rooms[pin]?.doc ?? emptyDoc();
    const merged = mergeDocs(current, incoming);
    if (canonical(merged) !== canonical(current)) {
      rooms[pin] = { doc: merged, touched: Date.now() };
      scheduleSave();
    }
    return send(res, 200, merged);
  }

  return send(res, 405, { error: 'method not allowed' });
});

server.listen(PORT, HOST, () => {
  console.log(`OurWindow sync server on http://${HOST}:${PORT}  (data: ${DB_FILE})`);
});
