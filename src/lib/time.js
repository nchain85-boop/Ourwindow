// All timezone maths for OurWindow.
// RULE (see CLAUDE.md): never hard-code UTC offsets. Everything here derives offsets
// from IANA identifiers via Intl.DateTimeFormat, so UK GMT <-> BST switches automatically.

export const ZONES = {
  uk: { id: 'uk', tz: 'Europe/London', country: 'UK', city: 'Preston', flag: '🇬🇧' },
  // Beijing shares the Asia/Shanghai IANA zone (all of mainland China uses it).
  cn: { id: 'cn', tz: 'Asia/Shanghai', country: 'China', city: 'Beijing', flag: '🇨🇳' },
};
export const ZONE_IDS = ['uk', 'cn'];
export const other = (id) => (id === 'uk' ? 'cn' : 'uk');

const HOUR_MS = 3_600_000;
const fmtCache = new Map();

function fmt(tz, options, locale = 'en-GB') {
  const key = `${locale}|${tz}|${JSON.stringify(options)}`;
  let f = fmtCache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, { timeZone: tz, ...options });
    fmtCache.set(key, f);
  }
  return f;
}

/** Wall-clock parts of `date` as seen in `tz`. */
export function getZonedParts(date, tz) {
  const parts = fmt(tz, {
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'short',
  }).formatToParts(date);
  const out = {};
  for (const p of parts) if (p.type !== 'literal') out[p.type] = p.value;
  return {
    year: Number(out.year),
    month: Number(out.month),
    day: Number(out.day),
    hour: Number(out.hour) % 24,
    minute: Number(out.minute),
    second: Number(out.second),
    weekday: out.weekday,
  };
}

/** Offset of `tz` from UTC in minutes at instant `date` (e.g. 60 for BST, 480 for China). */
export function getOffsetMinutes(date, tz) {
  const p = getZonedParts(date, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const actual = Math.floor(date.getTime() / 1000) * 1000;
  return Math.round((asUtc - actual) / 60000);
}

export function formatOffset(minutes) {
  const sign = minutes >= 0 ? '+' : '−';
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `UTC${sign}${h}${m ? `:${String(m).padStart(2, '0')}` : ''}`;
}

/** Short zone label: "GMT" / "BST" for London, "UTC+8" style where no common abbreviation exists. */
export function getZoneAbbr(date, tz) {
  const name = fmt(tz, { timeZoneName: 'short' })
    .formatToParts(date)
    .find((p) => p.type === 'timeZoneName')?.value;
  if (!name || /^(GMT|UTC)[+−-]/.test(name)) return formatOffset(getOffsetMinutes(date, tz));
  return name;
}

/** True when the UK is on British Summer Time at `date`. */
export function isUkSummerTime(date) {
  return getOffsetMinutes(date, ZONES.uk.tz) !== getOffsetMinutes(new Date(Date.UTC(date.getUTCFullYear(), 0, 15)), ZONES.uk.tz);
}

/** Convert a wall-clock time in `tz` to the real instant (handles DST gaps/overlaps). */
export function zonedToUtc({ year, month, day, hour = 0, minute = 0 }, tz) {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  let ts = guess - getOffsetMinutes(new Date(guess), tz) * 60000;
  // Second pass corrects the rare case where the offset differs at the true instant.
  const off2 = getOffsetMinutes(new Date(ts), tz);
  ts = guess - off2 * 60000;
  return new Date(ts);
}

/** Calendar date (y/m/d) in `tz` that is `addDays` after the date of `date` in `tz`. */
export function zonedCalendarDate(date, tz, addDays = 0) {
  const p = getZonedParts(date, tz);
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day + addDays));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

export function startOfZonedDay(date, tz, addDays = 0) {
  return zonedToUtc({ ...zonedCalendarDate(date, tz, addDays), hour: 0, minute: 0 }, tz);
}

export function formatTime(date, tz, { seconds = false } = {}) {
  return fmt(tz, {
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    ...(seconds ? { second: '2-digit' } : {}),
  }).format(date);
}

export function formatDate(date, tz, { long = false } = {}) {
  return fmt(tz, long
    ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
    : { weekday: 'short', day: 'numeric', month: 'short' }).format(date);
}

export function formatWeekday(date, tz) {
  return fmt(tz, { weekday: 'short' }).format(date);
}

/** Calendar-day difference of `tzB` relative to `tzA` at `date` (-1, 0 or +1). */
export function dayDiff(date, tzA, tzB) {
  const a = getZonedParts(date, tzA);
  const b = getZonedParts(date, tzB);
  return Math.round((Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86_400_000);
}

/** How many hours China is ahead of the UK at `date` (8 in GMT, 7 in BST). */
export function hoursAhead(date) {
  return (getOffsetMinutes(date, ZONES.cn.tz) - getOffsetMinutes(date, ZONES.uk.tz)) / 60;
}

/**
 * One slot per real hour from local midnight to the next local midnight in `anchorTz`.
 * DST change days naturally produce 23 or 25 slots.
 */
export function buildDaySlots(now, anchorTz, dayOffset = 0) {
  const start = startOfZonedDay(now, anchorTz, dayOffset);
  const end = startOfZonedDay(now, anchorTz, dayOffset + 1);
  const slots = [];
  for (let t = start.getTime(); t < end.getTime(); t += HOUR_MS) {
    slots.push({ start: new Date(t), end: new Date(Math.min(t + HOUR_MS, end.getTime())) });
  }
  return slots;
}

/** Hour-of-day awake test; supports windows that wrap past midnight (e.g. wake 8, sleep 1). */
export function isAwakeHour(hour, { wake, sleep }) {
  if (wake === sleep) return true;
  return wake < sleep ? hour >= wake && hour < sleep : hour >= wake || hour < sleep;
}

export function partOfDay(hour) {
  if (hour < 6) return 'night';
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

export const SLOT_KINDS = {
  'golden-am': { label: 'Coffee & tea hours', detail: 'UK morning · China late afternoon', emoji: '☕' },
  'golden-pm': { label: 'Evenings together', detail: 'UK afternoon · China evening', emoji: '🌇' },
  overlap: { label: 'Both awake', detail: 'You’re both up', emoji: '💬' },
  'uk-only': { label: 'China is sleeping', detail: 'Only the UK is awake', emoji: '🌙' },
  'cn-only': { label: 'UK is sleeping', detail: 'Only China is awake', emoji: '🌙' },
  sleep: { label: 'Both dreaming', detail: 'Sweet dreams, both of you', emoji: '😴' },
};

/** Classify an instant using each person's awake hours. */
export function classifySlot(date, awake) {
  const uk = getZonedParts(date, ZONES.uk.tz).hour;
  const cn = getZonedParts(date, ZONES.cn.tz).hour;
  const ukAwake = isAwakeHour(uk, awake.uk);
  const cnAwake = isAwakeHour(cn, awake.cn);
  let kind = 'sleep';
  if (ukAwake && cnAwake) {
    const ukPart = partOfDay(uk);
    const cnPart = partOfDay(cn);
    if (ukPart === 'morning' && (cnPart === 'afternoon' || cnPart === 'evening')) kind = 'golden-am';
    else if (ukPart === 'afternoon' && cnPart === 'evening') kind = 'golden-pm';
    else kind = 'overlap';
  } else if (ukAwake) kind = 'uk-only';
  else if (cnAwake) kind = 'cn-only';
  return { kind, ukHour: uk, cnHour: cn, ukAwake, cnAwake };
}

export function isGolden(kind) {
  return kind === 'golden-am' || kind === 'golden-pm';
}

/** Group consecutive slots of the same golden kind into windows. */
export function goldenWindows(slots, awake) {
  const windows = [];
  for (const slot of slots) {
    const { kind } = classifySlot(slot.start, awake);
    if (!isGolden(kind)) continue;
    const last = windows[windows.length - 1];
    if (last && last.kind === kind && last.end.getTime() === slot.start.getTime()) last.end = slot.end;
    else windows.push({ kind, start: slot.start, end: slot.end });
  }
  return windows;
}

export function formatDuration(ms) {
  const totalMin = Math.max(0, Math.round(ms / 60000));
  const d = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  if (d) return `${d}d ${h}h`;
  if (h) return m ? `${h}h ${m}m` : `${h}h`;
  return `${m}m`;
}

export function formatRelative(target, now) {
  const diff = target.getTime() - now.getTime();
  if (Math.abs(diff) < 60000) return 'now';
  return diff > 0 ? `in ${formatDuration(diff)}` : `${formatDuration(-diff)} ago`;
}
