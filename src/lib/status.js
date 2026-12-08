import { BedDouble, Briefcase, Smile } from 'lucide-react';
import { getZonedParts, isAwakeHour, ZONES } from './time.js';

export const STATUS_META = {
  free: { label: 'Awake & Free', short: 'Free', icon: Smile, dot: 'bg-emerald-400', chip: 'bg-emerald-400/15 text-emerald-300 ring-emerald-400/30', active: 'bg-emerald-400 text-night-950' },
  busy: { label: 'Busy', short: 'Busy', icon: Briefcase, dot: 'bg-amber-400', chip: 'bg-amber-400/15 text-amber-200 ring-amber-400/30', active: 'bg-amber-400 text-night-950' },
  sleeping: { label: 'Sleeping', short: 'Asleep', icon: BedDouble, dot: 'bg-indigo-400', chip: 'bg-indigo-400/15 text-indigo-200 ring-indigo-400/30', active: 'bg-indigo-400 text-night-950' },
};

const STALE_MS = 10 * 3_600_000;

/** A set status, or a best guess from awake hours when it is missing / stale. */
export function effectiveStatus(zoneId, doc, settings, now) {
  const s = doc.statuses[zoneId];
  if (s && now.getTime() - s.at < STALE_MS) return { status: s.status, at: s.at, guessed: false };
  const hour = getZonedParts(now, ZONES[zoneId].tz).hour;
  return { status: isAwakeHour(hour, settings.awake[zoneId]) ? 'free' : 'sleeping', at: s?.at ?? null, guessed: true };
}
