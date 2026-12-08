import { BedDouble, Briefcase, Smile } from 'lucide-react';
import { getZonedParts, isAwakeHour, ZONES } from './time.js';

export const STATUS_META = {
  free: { label: 'Awake & Free', short: 'free', icon: Smile, dot: 'bg-leaf', chip: 'bg-leaf/12 text-leaf', active: 'bg-leaf text-card' },
  busy: { label: 'Busy', short: 'busy', icon: Briefcase, dot: 'bg-amber', chip: 'bg-amber/12 text-amber', active: 'bg-amber text-card' },
  sleeping: { label: 'Sleeping', short: 'asleep', icon: BedDouble, dot: 'bg-lilac', chip: 'bg-lilac/12 text-lilac', active: 'bg-lilac text-card' },
};

const STALE_MS = 10 * 3_600_000;

/** A set status, or a best guess from awake hours when it is missing / stale. */
export function effectiveStatus(zoneId, doc, settings, now) {
  const s = doc.statuses[zoneId];
  if (s && now.getTime() - s.at < STALE_MS) return { status: s.status, at: s.at, guessed: false };
  const hour = getZonedParts(now, ZONES[zoneId].tz).hour;
  return { status: isAwakeHour(hour, settings.awake[zoneId]) ? 'free' : 'sleeping', at: s?.at ?? null, guessed: true };
}
