// Zero-server fallback: encode room data into a link that can be pasted into WeChat etc.

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64) {
  const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

const baseUrl = () => `${location.origin}${location.pathname}`;

export function buildShareLink({ pin, partial }) {
  const params = new URLSearchParams();
  if (pin) params.set('room', pin);
  if (partial) params.set('import', toBase64Url(JSON.stringify(partial)));
  return `${baseUrl()}#${params.toString()}`;
}

/** Reads (and clears) #room=… / #import=… from the URL. */
export function consumeShareHash() {
  if (!location.hash || location.hash.length < 2) return null;
  const params = new URLSearchParams(location.hash.slice(1));
  const result = { pin: params.get('room'), partial: null };
  const data = params.get('import');
  if (data) {
    try {
      result.partial = JSON.parse(fromBase64Url(data));
    } catch {
      /* ignore malformed links */
    }
  }
  if (!result.pin && !result.partial) return null;
  history.replaceState(null, '', baseUrl());
  return result;
}

export async function shareOrCopy({ title, text, url }) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return 'shared';
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return 'copied';
  } catch {
    window.prompt('Copy this link:', url);
    return 'prompted';
  }
}

export function generatePin() {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(buf[0] % 1_000_000).padStart(6, '0');
}

export function newId() {
  const buf = new Uint8Array(9);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
}
