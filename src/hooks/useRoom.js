import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { canonical, emptyDoc, isValidPin, mergeDocs, sanitizeDoc } from '../lib/merge.js';
import { newId } from '../lib/share.js';
import { useLocalStorage } from './useLocalStorage.js';

export const DEFAULT_SETTINGS = {
  names: { uk: '', cn: '' },
  awake: { uk: { wake: 7, sleep: 23 }, cn: { wake: 8, sleep: 0 } },
  updatedAt: 0,
};

const POLL_MS = 8000;

function syncBase(serverUrl) {
  const base = (serverUrl || import.meta.env.VITE_SYNC_URL || '').trim().replace(/\/+$/, '');
  return `${base}/api`;
}

/**
 * Room state: a single shared document, persisted locally and (optionally) synced to a
 * self-hosted server keyed by a 6-digit PIN. Works fully offline when no server exists.
 */
export function useRoom() {
  const [profile, setProfile] = useLocalStorage('ourwindow:profile', { me: null, pin: null, serverUrl: '' });
  const [stored, setStored] = useLocalStorage('ourwindow:doc', emptyDoc());
  const [sync, setSync] = useState({ state: 'local', lastSync: null, error: null });
  const docRef = useRef(sanitizeDoc(stored));
  const doc = useMemo(() => sanitizeDoc(stored), [stored]);
  docRef.current = doc;

  const applyDoc = useCallback(
    (incoming) => {
      const merged = mergeDocs(docRef.current, incoming);
      if (canonical(merged) !== canonical(docRef.current)) {
        docRef.current = merged;
        setStored(merged);
      }
    },
    [setStored],
  );

  const mutate = useCallback(
    (fn) => {
      const next = fn(structuredClone(docRef.current));
      docRef.current = next;
      setStored(next);
    },
    [setStored],
  );

  // ---- network sync -------------------------------------------------------
  const pin = profile.pin;
  const base = syncBase(profile.serverUrl);
  const hasCustomServer = Boolean((profile.serverUrl || import.meta.env.VITE_SYNC_URL || '').trim());
  const inFlight = useRef(false);

  const syncNow = useCallback(async () => {
    if (!isValidPin(pin)) {
      setSync({ state: 'local', lastSync: null, error: null });
      return;
    }
    if (inFlight.current) return;
    inFlight.current = true;
    setSync((s) => ({ ...s, state: s.state === 'online' ? 'online' : 'syncing' }));
    try {
      const res = await fetch(`${base}/rooms/${pin}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(docRef.current),
      });
      const isJson = (res.headers.get('content-type') || '').includes('application/json');
      if (!res.ok || !isJson) {
        // Static hosts (e.g. GitHub Pages) have no /api: fall back to share-link mode quietly.
        if (!hasCustomServer && (res.status === 404 || res.status === 405 || !isJson)) {
          setSync({ state: 'noserver', lastSync: null, error: null });
          return;
        }
        throw new Error(`Server error ${res.status}`);
      }
      applyDoc(await res.json());
      setSync({ state: 'online', lastSync: Date.now(), error: null });
    } catch (e) {
      setSync((s) => ({ ...s, state: 'offline', error: e.message || 'Unreachable' }));
    } finally {
      inFlight.current = false;
    }
  }, [pin, base, hasCustomServer, applyDoc]);

  // push shortly after any local change
  const docKey = canonical(doc);
  useEffect(() => {
    if (!isValidPin(pin)) return undefined;
    const t = setTimeout(syncNow, 400);
    return () => clearTimeout(t);
  }, [docKey, pin, syncNow]);

  // poll while visible, and resync when coming back online / to the foreground
  useEffect(() => {
    if (!isValidPin(pin)) {
      setSync({ state: 'local', lastSync: null, error: null });
      return undefined;
    }
    const id = setInterval(() => document.visibilityState === 'visible' && syncNow(), POLL_MS);
    const wake = () => document.visibilityState === 'visible' && syncNow();
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('online', wake);
    };
  }, [pin, syncNow]);

  // ---- actions --------------------------------------------------------------
  const settings = doc.settings ?? DEFAULT_SETTINGS;
  const me = profile.me;

  const actions = useMemo(
    () => ({
      setMe: (id) => setProfile({ ...profile, me: id }),
      setPin: (p) => setProfile({ ...profile, pin: p }),
      setServerUrl: (url) => setProfile({ ...profile, serverUrl: url }),
      setStatus: (status) =>
        mutate((d) => {
          if (me) d.statuses[me] = { status, at: Date.now() };
          return d;
        }),
      updateSettings: (patch) =>
        mutate((d) => {
          const cur = d.settings ?? DEFAULT_SETTINGS;
          d.settings = {
            names: { ...cur.names, ...patch.names },
            awake: { uk: { ...cur.awake.uk, ...patch.awake?.uk }, cn: { ...cur.awake.cn, ...patch.awake?.cn } },
            updatedAt: Date.now(),
          };
          return d;
        }),
      addProposal: (p) =>
        mutate((d) => {
          const id = newId();
          const now = Date.now();
          d.proposals[id] = { id, status: 'pending', from: me, createdAt: now, updatedAt: now, ...p };
          return d;
        }),
      updateProposal: (id, patch) =>
        mutate((d) => {
          if (d.proposals[id]) d.proposals[id] = { ...d.proposals[id], ...patch, updatedAt: Date.now() };
          return d;
        }),
      deleteProposal: (id) =>
        mutate((d) => {
          if (d.proposals[id]) d.proposals[id] = { id, deleted: true, updatedAt: Date.now() };
          return d;
        }),
      setReunion: (r) =>
        mutate((d) => {
          d.reunion = r ? { ...r, updatedAt: Date.now() } : { cleared: true, updatedAt: Date.now() };
          return d;
        }),
      importPartial: (partial) => applyDoc(partial),
    }),
    [profile, setProfile, mutate, me, applyDoc],
  );

  return { profile, doc, settings, me, sync, syncNow, actions };
}
