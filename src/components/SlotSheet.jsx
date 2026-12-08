import { useEffect, useState } from 'react';
import { ArrowRightLeft, Send } from 'lucide-react';
import { ACTIVITIES, DURATIONS, START_MINUTES } from '../lib/activities.js';
import {
  SLOT_KINDS,
  ZONES,
  classifySlot,
  dayDiff,
  formatDate,
  formatOffset,
  formatTime,
  getOffsetMinutes,
  getZoneAbbr,
  hoursAhead,
  isGolden,
} from '../lib/time.js';
import Sheet from './Sheet.jsx';
import { Button, inputClass } from './ui.jsx';

function ZoneTimeCard({ zoneId, start, end, name, awake }) {
  const { tz, flag, city } = ZONES[zoneId];
  return (
    <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
      <div className="flex items-center justify-between text-xs text-white/60">
        <span>
          {flag} {name || city}
        </span>
        <span className={awake ? 'text-emerald-300' : 'text-indigo-300'}>{awake ? 'awake' : 'asleep'}</span>
      </div>
      <div className="mt-1 whitespace-nowrap text-xl font-semibold tabular-nums text-white">
        {formatTime(start, tz)}
        <span className="text-base text-white/40">–{formatTime(end, tz)}</span>
      </div>
      <div className="text-xs text-white/60">{formatDate(start, tz, { long: true })}</div>
      <div className="mt-1 font-mono text-[11px] text-white/40">
        {[...new Set([getZoneAbbr(start, tz), formatOffset(getOffsetMinutes(start, tz))])].join(' · ')}
      </div>
    </div>
  );
}

export default function SlotSheet({ slot, onClose, now, me, settings, proposalsHere, onPropose, onNeedProfile }) {
  const [activity, setActivity] = useState(ACTIVITIES[0].key);
  const [customTitle, setCustomTitle] = useState('');
  const [minute, setMinute] = useState(0);
  const [duration, setDuration] = useState(30);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!slot) return;
    const c = classifySlot(slot.start, settings.awake);
    setActivity(c.kind === 'golden-am' ? 'coffee' : c.kind === 'golden-pm' ? 'show' : 'call');
    setMinute(0);
    setNote('');
    setCustomTitle('');
  }, [slot, settings.awake]);

  if (!slot) return null;
  const c = classifySlot(slot.start, settings.awake);
  const kind = SLOT_KINDS[c.kind];
  const start = new Date(slot.start.getTime() + minute * 60000);
  const end = new Date(start.getTime() + duration * 60000);
  const inPast = end.getTime() < now.getTime();
  const days = dayDiff(slot.start, ZONES.uk.tz, ZONES.cn.tz);
  const act = ACTIVITIES.find((a) => a.key === activity);

  const submit = () => {
    if (!me) return onNeedProfile();
    onPropose({
      start: start.getTime(),
      durationMins: duration,
      activity,
      emoji: act.emoji,
      title: activity === 'custom' ? customTitle.trim() || 'Mini-date' : act.title,
      note: note.trim().slice(0, 280),
    });
    onClose();
  };

  return (
    <Sheet open={!!slot} onClose={onClose} title="Pick a moment">
      <div
        className={`mb-3 flex items-center gap-2 rounded-2xl px-3 py-2 text-sm ring-1 ${
          c.kind === 'golden-am'
            ? 'bg-gold-400/15 text-gold-100 ring-gold-400/30'
            : c.kind === 'golden-pm'
              ? 'bg-rose-400/15 text-rose-100 ring-rose-400/30'
              : 'bg-white/5 text-white/70 ring-white/10'
        }`}
      >
        <span className="text-lg" aria-hidden>{kind.emoji}</span>
        <span>
          <strong className="font-semibold">{isGolden(c.kind) ? `${kind.label} Window` : kind.label}</strong>
          <span className="opacity-70"> · {kind.detail}</span>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <ZoneTimeCard zoneId="uk" start={start} end={end} name={settings.names.uk} awake={c.ukAwake} />
        <ZoneTimeCard zoneId="cn" start={start} end={end} name={settings.names.cn} awake={c.cnAwake} />
      </div>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-white/50">
        <ArrowRightLeft size={12} /> At this moment China is {hoursAhead(start)}h ahead
        {days !== 0 && ` · ${days > 0 ? 'already the next day' : 'still the previous day'} in China`}
      </p>

      {proposalsHere.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {proposalsHere.map((p) => (
            <div key={p.id} className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm text-white/80">
              <span>{p.emoji}</span>
              <span className="flex-1 truncate">{p.title}</span>
              <span className="text-xs capitalize text-white/50">{p.status}</span>
            </div>
          ))}
        </div>
      )}

      <h3 className="mt-5 mb-2 text-sm font-semibold text-white">Propose a mini-date</h3>
      <div className="grid grid-cols-2 gap-2">
        {ACTIVITIES.map((a) => (
          <button
            key={a.key}
            type="button"
            onClick={() => setActivity(a.key)}
            aria-pressed={activity === a.key}
            className={`flex items-center gap-2 rounded-2xl p-2.5 text-left text-xs ring-1 transition ${
              activity === a.key ? 'bg-gold-400/15 text-white ring-gold-400' : 'bg-white/5 text-white/70 ring-white/10 hover:bg-white/10'
            }`}
          >
            <span className="text-xl" aria-hidden>{a.emoji}</span>
            <span className="font-medium leading-tight">{a.title}</span>
          </button>
        ))}
      </div>
      {activity === 'custom' && (
        <input className={`${inputClass} mt-2`} placeholder="What shall we do?" maxLength={60} value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} />
      )}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-white/50">Start</span>
          <div className="grid grid-cols-4 gap-1">
            {START_MINUTES.map((m) => (
              <button key={m} type="button" onClick={() => setMinute(m)} className={`rounded-lg py-1.5 text-xs tabular-nums ring-1 ${minute === m ? 'bg-white text-night-950 ring-white' : 'bg-white/5 text-white/70 ring-white/10'}`}>
                :{String(m).padStart(2, '0')}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-white/50">Length</span>
          <div className="grid grid-cols-4 gap-1">
            {DURATIONS.map((d) => (
              <button key={d} type="button" onClick={() => setDuration(d)} className={`rounded-lg py-1.5 text-xs tabular-nums ring-1 ${duration === d ? 'bg-white text-night-950 ring-white' : 'bg-white/5 text-white/70 ring-white/10'}`}>
                {d < 60 ? `${d}m` : `${d / 60}h`}
              </button>
            ))}
          </div>
        </div>
      </div>

      <textarea className={`${inputClass} mt-3 h-20 resize-none`} placeholder="Add a sweet note (optional)" maxLength={280} value={note} onChange={(e) => setNote(e.target.value)} />

      <Button className="mt-3 mb-1 w-full" onClick={submit} disabled={inPast}>
        <Send size={16} /> {inPast ? 'This time has passed' : `Propose ${formatTime(start, ZONES[me ?? 'uk'].tz)} ${me ? '(your time)' : ''}`}
      </Button>
    </Sheet>
  );
}
