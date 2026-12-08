// Shared room-document model + conflict-free merge.
// Used by the browser AND by server/sync-server.js, so keep it dependency-free.

export const STATUSES = ['free', 'busy', 'sleeping'];
const TOMBSTONE_TTL = 60 * 86_400_000; // forget deleted proposals after 60 days

export function emptyDoc() {
  return { v: 1, statuses: {}, proposals: {}, reunion: null, settings: null };
}

const newer = (a, b, key = 'updatedAt') => {
  if (!a) return b ?? null;
  if (!b) return a;
  return (b[key] ?? 0) > (a[key] ?? 0) ? b : a;
};

/** Last-writer-wins merge, field by field. Pure and order-independent. */
export function mergeDocs(a, b) {
  const A = sanitizeDoc(a);
  const B = sanitizeDoc(b);
  const out = emptyDoc();
  for (const id of ['uk', 'cn']) {
    const s = newer(A.statuses[id], B.statuses[id], 'at');
    if (s) out.statuses[id] = s;
  }
  const ids = new Set([...Object.keys(A.proposals), ...Object.keys(B.proposals)]);
  const cutoff = Date.now() - TOMBSTONE_TTL;
  for (const id of [...ids].sort()) {
    const p = newer(A.proposals[id], B.proposals[id]);
    if (p && !(p.deleted && p.updatedAt < cutoff)) out.proposals[id] = p;
  }
  out.reunion = newer(A.reunion, B.reunion);
  out.settings = newer(A.settings, B.settings);
  return out;
}

/** Defensive shape check so a bad payload can never crash a client or the server. */
export function sanitizeDoc(doc) {
  const d = emptyDoc();
  if (!doc || typeof doc !== 'object') return d;
  if (doc.statuses && typeof doc.statuses === 'object') {
    for (const id of ['uk', 'cn']) {
      const s = doc.statuses[id];
      if (s && STATUSES.includes(s.status) && Number.isFinite(s.at)) d.statuses[id] = { status: s.status, at: s.at };
    }
  }
  if (doc.proposals && typeof doc.proposals === 'object') {
    for (const [id, p] of Object.entries(doc.proposals).slice(0, 500)) {
      if (p && typeof p === 'object' && typeof id === 'string' && id.length <= 64 && Number.isFinite(p.updatedAt)) {
        d.proposals[id] = p;
      }
    }
  }
  if (doc.reunion && typeof doc.reunion === 'object' && Number.isFinite(doc.reunion.updatedAt)) d.reunion = doc.reunion;
  if (doc.settings && typeof doc.settings === 'object' && Number.isFinite(doc.settings.updatedAt)) d.settings = doc.settings;
  return d;
}

/** Deterministic JSON (sorted keys) so two equal docs always compare equal. */
export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .filter((k) => value[k] !== undefined)
      .map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value ?? null);
}

export const isValidPin = (pin) => typeof pin === 'string' && /^\d{6}$/.test(pin);
