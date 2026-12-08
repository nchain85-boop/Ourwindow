import { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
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
  'golden-am': 'bg-gradient-to-r from-gold to-peach',
  'golden-pm': 'bg-gradient-to-r from-dusk to-peach',
  awake: 'bg-awake',
  asleep: 'bg-sleep',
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
    <Section title="Our day, side by side" subtitle="Where our waking hours meet">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="-ml-1 flex flex-1 gap-1.5 overflow-x-auto px-1 py-0.5 no-scrollbar">
          {dayChips.map(({ i, label, date }) => (
            <button
              key={i}
              type="button"
              onClick={() => setDayOffset(i)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                dayOffset === i ? 'bg-ink text-card' : 'bg-mist text-ink/60 hover:text-ink'
              }`}
            >
              {label}
              {i > 1 && <span className="ml-1 opacity-60">{new Intl.DateTimeFormat('en-GB', { timeZone: anchorTz, day: 'numeric' }).format(date)}</span>}
            </button>
          ))}
        </div>
      </div>
      <div className="mb-4 flex items-center justify-between gap-2 text-xs text-ink/50">
        <span>Show the day as</span>
        <Segmented
          size="sm"
          value={anchor}
          onChange={setAnchor}
          className="w-40 shrink-0"
          options={[
            { value: 'uk', label: `${ZONES.uk.flag} UK` },
            { value: 'cn', label: `${ZONES.cn.flag} China` },
          ]}
        />
      </div>

      {/* two ribbons — one per life */}
      <div className="relative space-y-1.5">
        {[left, right].map((zid) => (
          <div key={zid} className="flex items-center gap-2">
            <span className="w-6 shrink-0 text-center text-sm" aria-hidden>{ZONES[zid].flag}</span>
            <div className="flex h-4 flex-1 gap-px overflow-hidden rounded-full">
              {slots.map((s) => {
                const c = classifySlot(s.start, settings.awake);
                return (
                  <button
                    key={s.start.getTime()}
                    type="button"
                    onClick={() => onSelectSlot(s)}
                    aria-label={`${formatTime(s.start, ZONES.uk.tz)} UK, ${formatTime(s.start, ZONES.cn.tz)} China`}
                    className={`h-full flex-1 ${barClass(c.kind, zid === 'uk' ? c.ukAwake : c.cnAwake)}`}
                  />
                );
              })}
            </div>
          </div>
        ))}
        {nowInDay && (
          <div className="pointer-events-none absolute -bottom-1 -top-1 left-8 right-0">
            <div className="absolute bottom-0 top-0 w-0.5 rounded bg-rose" style={{ left: `${nowPct}%` }}>
              <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 text-[10px] leading-none text-rose">♥</span>
            </div>
          </div>
        )}
      </div>
      <div className="mt-1 flex justify-between pl-8 text-[10px] tabular-nums text-ink/35">
        <span>midnight</span><span>6am</span><span>noon</span><span>6pm</span><span>midnight</span>
      </div>

      {/* golden windows */}
      <div className="mt-4 grid gap-2.5">
        {windows.length === 0 && <p className="rounded-3xl bg-mist p-4 text-sm text-ink/60">No golden hours line up on this day — maybe a sweet voice note instead? 💌</p>}
        {windows.map((w) => (
          <button
            key={w.start.getTime()}
            type="button"
            onClick={() => onSelectSlot({ start: w.start, end: new Date(Math.min(w.start.getTime() + 3_600_000, w.end.getTime())) })}
            className={`flex items-center gap-3 rounded-3xl p-3.5 text-left transition active:scale-[0.99] ${
              w.kind === 'golden-am' ? 'bg-gradient-to-r from-gold/25 to-peach/10' : 'bg-gradient-to-r from-dusk/20 to-peach/10'
            }`}
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-card text-xl shadow-soft" aria-hidden>
              {SLOT_KINDS[w.kind].emoji}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-serif text-base text-ink">{SLOT_KINDS[w.kind].label}</span>
              <span className="block text-xs text-ink/60">
                {ZONES.uk.flag} {formatTime(w.start, ZONES.uk.tz)}–{formatTime(w.end, ZONES.uk.tz)} · {ZONES.cn.flag} {formatTime(w.start, ZONES.cn.tz)}–
                {formatTime(w.end, ZONES.cn.tz)}
              </span>
            </span>
            <Sparkles size={16} className={w.kind === 'golden-am' ? 'text-amber' : 'text-dusk'} />
          </button>
        ))}
      </div>

      {/* hour by hour */}
      <div className="mt-5 mb-1.5 grid grid-cols-[3.5rem_1fr_1.5rem_1fr_3.5rem] items-center gap-2 px-2 text-[11px] font-medium text-ink/45">
        <span className="whitespace-nowrap">{ZONES[left].flag} {ZONES[left].city}</span>
        <span />
        <span />
        <span />
        <span className="whitespace-nowrap text-right">{ZONES[right].city} {ZONES[right].flag}</span>
      </div>
      <div ref={listRef} className="relative max-h-[24rem] overflow-y-auto rounded-3xl bg-mist/60 p-1.5">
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
              className={`grid w-full grid-cols-[3.5rem_1fr_1.5rem_1fr_3.5rem] items-center gap-2 rounded-2xl px-2 py-1.5 text-left transition hover:bg-card ${
                isNow ? 'bg-card shadow-soft' : ''
              }`}
            >
              <span className="text-sm tabular-nums text-ink">
                {formatTime(s.start, leftTz)}
                {dLeft !== 0 && <sup className="ml-0.5 text-[9px] text-ink/45">{dLeft > 0 ? '+1' : '−1'}</sup>}
              </span>
              <span className={`h-5 rounded-full ${barClass(c.kind, left === 'uk' ? c.ukAwake : c.cnAwake)}`} />
              <span className="flex justify-center text-sm">
                {here.length > 0 ? (
                  <span title={`${here.length} plan(s)`}>{here[0].emoji}</span>
                ) : isNow ? (
                  <span className="animate-beat text-rose">♥</span>
                ) : isGolden(c.kind) ? (
                  <Sparkles size={12} className={c.kind === 'golden-am' ? 'text-amber' : 'text-dusk'} />
                ) : null}
              </span>
              <span className={`h-5 rounded-full ${barClass(c.kind, right === 'uk' ? c.ukAwake : c.cnAwake)}`} />
              <span className="text-right text-sm tabular-nums text-ink/75">
                {formatTime(s.start, rightTz)}
                {dRight !== 0 && <sup className="ml-0.5 text-[9px] text-ink/45">{dRight > 0 ? '+1' : '−1'}</sup>}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-ink/55">
        <Legend className={BAR['golden-am']} label="Coffee & tea" />
        <Legend className={BAR['golden-pm']} label="Evenings" />
        <Legend className={BAR.awake} label="Awake" />
        <Legend className={BAR.asleep} label="Dreaming" />
      </div>
      <p className="mt-2 text-xs text-ink/45">Tap any hour to see both times and plan a little date.</p>
    </Section>
  );
}

function Legend({ className, label }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-5 rounded-full ${className}`} />
      {label}
    </span>
  );
}
