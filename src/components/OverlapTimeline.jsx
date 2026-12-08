import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarHeart, Star } from 'lucide-react';
import {
  SLOT_KINDS,
  ZONES,
  buildDaySlots,
  classifySlot,
  dayDiff,
  formatTime,
  formatWeekday,
  goldenWindows,
  isGolden,
  other,
  zonedCalendarDate,
  zonedToUtc,
} from '../lib/time.js';
import { Section, Segmented } from './ui.jsx';

const BAR = {
  'golden-am': 'bg-gradient-to-r from-gold-400 to-amber-300',
  'golden-pm': 'bg-gradient-to-r from-rose-400 to-orange-300',
  awake: 'bg-sky-400/30',
  asleep: 'bg-indigo-950 ring-1 ring-inset ring-indigo-400/10',
};

function barClass(kind, awake) {
  if (isGolden(kind)) return BAR[kind];
  return awake ? BAR.awake : BAR.asleep;
}

const DAYS = 7;

export default function OverlapTimeline({ now, me, settings, proposals, onSelectSlot }) {
  const [anchor, setAnchor] = useState(me ?? 'uk');
  const [dayOffset, setDayOffset] = useState(0);
  const left = me ?? 'uk';
  const right = other(left);
  const anchorTz = ZONES[anchor].tz;
  const hourKey = Math.floor(now.getTime() / 3_600_000);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const slots = useMemo(() => buildDaySlots(now, anchorTz, dayOffset), [anchorTz, dayOffset, hourKey]);
  const windows = useMemo(() => goldenWindows(slots, settings.awake), [slots, settings.awake]);
  const dayStart = slots[0].start.getTime();
  const dayEnd = slots[slots.length - 1].end.getTime();
  const nowInDay = now.getTime() >= dayStart && now.getTime() < dayEnd;
  const nowPct = ((now.getTime() - dayStart) / (dayEnd - dayStart)) * 100;

  const dayChips = useMemo(
    () =>
      Array.from({ length: DAYS }, (_, i) => {
        const date = zonedToUtc({ ...zonedCalendarDate(now, anchorTz, i), hour: 12 }, anchorTz);
        return { i, label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : formatWeekday(date, anchorTz), date };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [anchorTz, hourKey],
  );

  const bySlot = useMemo(() => {
    const map = new Map();
    for (const p of proposals) {
      const s = slots.find((sl) => p.start >= sl.start.getTime() && p.start < sl.end.getTime());
      if (s) map.set(s.start.getTime(), [...(map.get(s.start.getTime()) ?? []), p]);
    }
    return map;
  }, [proposals, slots]);

  const nowRowRef = useRef(null);
  const listRef = useRef(null);
  useEffect(() => {
    // Scroll the hour list (not the page) so "now" is visible when viewing today.
    const list = listRef.current;
    const row = nowRowRef.current;
    if (list && row) list.scrollTop = row.offsetTop - list.clientHeight / 2 + row.clientHeight / 2;
  }, [dayOffset, anchor]);

  return (
    <Section
      title="Our 24 hours"
      icon={CalendarHeart}
      action={
        <Segmented
          size="sm"
          value={anchor}
          onChange={setAnchor}
          className="w-32"
          options={[
            { value: 'uk', label: `${ZONES.uk.flag} UK` },
            { value: 'cn', label: `${ZONES.cn.flag} CN` },
          ]}
        />
      }
    >
      {/* day picker */}
      <div className="-mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 pb-1 no-scrollbar">
        {dayChips.map(({ i, label, date }) => (
          <button
            key={i}
            type="button"
            onClick={() => setDayOffset(i)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition ${
              dayOffset === i ? 'bg-white text-night-950 ring-white' : 'bg-white/5 text-white/70 ring-white/10 hover:bg-white/10'
            }`}
          >
            {label}
            {i > 1 && <span className="ml-1 opacity-60">{new Intl.DateTimeFormat('en-GB', { timeZone: anchorTz, day: 'numeric' }).format(date)}</span>}
          </button>
        ))}
      </div>

      {/* compact side-by-side day bar */}
      <div className="relative space-y-1">
        {[left, right].map((zid) => (
          <div key={zid} className="flex items-center gap-2">
            <span className="w-6 shrink-0 text-center text-sm" aria-hidden>{ZONES[zid].flag}</span>
            <div className="flex h-5 flex-1 overflow-hidden rounded-md">
              {slots.map((s) => {
                const c = classifySlot(s.start, settings.awake);
                return (
                  <button
                    key={s.start.getTime()}
                    type="button"
                    onClick={() => onSelectSlot(s)}
                    aria-label={`${formatTime(s.start, ZONES.uk.tz)} UK, ${formatTime(s.start, ZONES.cn.tz)} China`}
                    className={`h-full flex-1 border-r border-night-900/60 last:border-r-0 ${barClass(c.kind, zid === 'uk' ? c.ukAwake : c.cnAwake)}`}
                  />
                );
              })}
            </div>
          </div>
        ))}
        {nowInDay && (
          <div className="pointer-events-none absolute -top-1 bottom-[-4px] left-8 right-0">
            <div className="absolute top-0 bottom-0 w-0.5 rounded bg-white shadow-[0_0_8px_white]" style={{ left: `${nowPct}%` }} />
          </div>
        )}
      </div>
      <div className="mt-1 flex justify-between pl-8 text-[10px] text-white/40 tabular-nums">
        <span>00</span><span>06</span><span>12</span><span>18</span><span>24</span>
      </div>

      {/* golden window summary */}
      <div className="mt-3 grid gap-2">
        {windows.length === 0 && <p className="rounded-2xl bg-white/5 p-3 text-sm text-white/60">No golden overlap with your current awake hours on this day.</p>}
        {windows.map((w) => (
          <button
            key={w.start.getTime()}
            type="button"
            onClick={() => onSelectSlot({ start: w.start, end: new Date(Math.min(w.start.getTime() + 3_600_000, w.end.getTime())) })}
            className={`flex items-center gap-3 rounded-2xl p-3 text-left ring-1 transition hover:brightness-110 ${
              w.kind === 'golden-am' ? 'bg-gold-400/10 ring-gold-400/30' : 'bg-rose-400/10 ring-rose-400/30'
            }`}
          >
            <span className="text-2xl" aria-hidden>{SLOT_KINDS[w.kind].emoji}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-white">{SLOT_KINDS[w.kind].label} Window</span>
              <span className="block text-xs text-white/60">
                {ZONES.uk.flag} {formatTime(w.start, ZONES.uk.tz)}–{formatTime(w.end, ZONES.uk.tz)} · {ZONES.cn.flag} {formatTime(w.start, ZONES.cn.tz)}–
                {formatTime(w.end, ZONES.cn.tz)}
              </span>
            </span>
            <Star size={16} className={w.kind === 'golden-am' ? 'text-gold-300' : 'text-rose-300'} />
          </button>
        ))}
      </div>

      {/* hour-by-hour list */}
      <div className="mt-4 mb-2 grid grid-cols-[3.5rem_1fr_1.5rem_1fr_3.5rem] items-center gap-1.5 px-1 text-[11px] font-medium uppercase tracking-wide text-white/40">
        <span className="whitespace-nowrap">{ZONES[left].flag} {ZONES[left].country}</span>
        <span />
        <span />
        <span />
        <span className="whitespace-nowrap text-right">{ZONES[right].country} {ZONES[right].flag}</span>
      </div>
      <div ref={listRef} className="relative max-h-[26rem] overflow-y-auto rounded-2xl bg-night-950/50 p-1 ring-1 ring-white/5">
        {slots.map((s) => {
          const c = classifySlot(s.start, settings.awake);
          const isNow = now.getTime() >= s.start.getTime() && now.getTime() < s.end.getTime();
          const leftTz = ZONES[left].tz;
          const rightTz = ZONES[right].tz;
          const dLeft = dayDiff(s.start, anchorTz, leftTz);
          const dRight = dayDiff(s.start, anchorTz, rightTz);
          const here = bySlot.get(s.start.getTime()) ?? [];
          return (
            <button
              key={s.start.getTime()}
              ref={isNow ? nowRowRef : undefined}
              type="button"
              onClick={() => onSelectSlot(s)}
              className={`grid w-full grid-cols-[3.5rem_1fr_1.5rem_1fr_3.5rem] items-center gap-1.5 rounded-xl px-1 py-1 text-left transition hover:bg-white/5 ${
                isNow ? 'bg-white/10 ring-1 ring-white/30' : ''
              }`}
            >
              <span className="text-sm tabular-nums text-white">
                {formatTime(s.start, leftTz)}
                {dLeft !== 0 && <sup className="ml-0.5 text-[9px] text-white/50">{dLeft > 0 ? '+1' : '−1'}</sup>}
              </span>
              <span className={`h-6 rounded-lg ${barClass(c.kind, left === 'uk' ? c.ukAwake : c.cnAwake)}`} />
              <span className="flex justify-center">
                {here.length > 0 ? (
                  <span className="text-sm" title={`${here.length} plan(s)`}>{here[0].emoji}</span>
                ) : isGolden(c.kind) ? (
                  <Star size={13} className={c.kind === 'golden-am' ? 'fill-gold-300 text-gold-300' : 'fill-rose-300 text-rose-300'} />
                ) : isNow ? (
                  <span className="h-2 w-2 rounded-full bg-white" />
                ) : null}
              </span>
              <span className={`h-6 rounded-lg ${barClass(c.kind, right === 'uk' ? c.ukAwake : c.cnAwake)}`} />
              <span className="text-right text-sm tabular-nums text-white/80">
                {formatTime(s.start, rightTz)}
                {dRight !== 0 && <sup className="ml-0.5 text-[9px] text-white/50">{dRight > 0 ? '+1' : '−1'}</sup>}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-white/60">
        <Legend className={BAR['golden-am']} label="Golden morning" />
        <Legend className={BAR['golden-pm']} label="Golden evening" />
        <Legend className={BAR.awake} label="Awake" />
        <Legend className={BAR.asleep} label="Asleep" />
      </div>
      <p className="mt-2 text-xs text-white/40">Tap any hour to see exact times and propose a mini-date.</p>
    </Section>
  );
}

function Legend({ className, label }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-3 w-5 rounded ${className}`} />
      {label}
    </span>
  );
}
