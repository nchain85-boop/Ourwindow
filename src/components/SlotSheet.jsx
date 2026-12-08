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
} from '../lib/time.js';
import Sheet from './Sheet.jsx';
import { Button, inputClass } from './ui.jsx';

function ZoneTimeCard({ zoneId, start, end, name, awake }) {
  const { tz, flag, city } = ZONES[zoneId];
  return (
    <div className="rounded-3xl bg-mist/70 p-3.5">
      <div className="flex items-center justify-between gap-1 text-xs text-ink/60">
        <span className="truncate">
          {flag} {name || city}
        </span>
        <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${awake ? 'bg-leaf/12 text-leaf' : 'bg-lilac/12 text-lilac'}`}>
          {awake ? 'awake' : 'asleep'}
        </span>
      </div>
      <div className="mt-1.5 whitespace-nowrap font-serif text-2xl tabular-nums text-ink">
        {formatTime(start, tz)}
        <span className="text-base text-ink/40">–{formatTime(end, tz)}</span>
      </div>
      <div className="text-xs text-ink/60">{formatDate(start, tz, { long: true })}</div>
      <div className="mt-1 text-[11px] text-ink/40">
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
    <Sheet open={!!slot} onClose={onClose} title="Plan a little date">
      <div
        className={`mb-4 flex items-center gap-3 rounded-3xl px-4 py-3 text-sm ${
          c.kind === 'golden-am'
            ? 'bg-gradient-to-r from-gold/25 to-peach/10'
            : c.kind === 'golden-pm'
              ? 'bg-gradient-to-r from-dusk/20 to-peach/10'
              : 'bg-mist'
        }`}
      >
        <span className="text-2xl" aria-hidden>{kind.emoji}</span>
        <span className="text-ink">
          <strong className="block font-serif text-base font-normal">{kind.label}</strong>
          <span className="text-xs text-ink/60">{kind.detail}</span>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <ZoneTimeCard zoneId="uk" start={start} end={end} name={settings.names.uk} awake={c.ukAwake} />
        <ZoneTimeCard zoneId="cn" start={start} end={end} name={settings.names.cn} awake={c.cnAwake} />
      </div>
      <p className="mt-2.5 flex items-center justify-center gap-1.5 text-xs text-ink/50">
        <ArrowRightLeft size={12} /> At this moment China is {hoursAhead(start)}h ahead
        {days !== 0 && ` · ${days > 0 ? 'already the next day' : 'still the previous day'} in China`}
      </p>

      {proposalsHere.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {proposalsHere.map((p) => (
            <div key={p.id} className="flex items-center gap-2 rounded-2xl bg-rose-soft/60 px-3 py-2 text-sm text-ink">
              <span>{p.emoji}</span>
              <span className="flex-1 truncate">{p.title}</span>
              <span className="text-xs capitalize text-ink/50">{p.status}</span>
            </div>
          ))}
        </div>
      )}

      <h3 className="mb-2.5 mt-6 font-serif text-lg text-ink">What shall we do?</h3>
      <div className="grid grid-cols-2 gap-2">
        {ACTIVITIES.map((a) => (
          <button
            key={a.key}
            type="button"
            onClick={() => setActivity(a.key)}
            aria-pressed={activity === a.key}
            className={`flex items-center gap-2.5 rounded-3xl p-3 text-left text-xs transition ${
              activity === a.key ? 'bg-rose-soft text-ink ring-2 ring-rose/50' : 'bg-mist/70 text-ink/70 hover:text-ink'
            }`}
          >
            <span className="text-2xl" aria-hidden>{a.emoji}</span>
            <span className="font-medium leading-tight">{a.title}</span>
          </button>
        ))}
      </div>
      {activity === 'custom' && (
        <input className={`${inputClass} mt-2`} placeholder="Tell me your idea…" maxLength={60} value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} />
      )}
      {activity !== 'custom' && act && <p className="mt-2 text-center font-serif text-sm italic text-ink/55">{act.blurb}</p>}

      <div className="mt-5 grid grid-cols-2 gap-4">
        <div>
          <span className="mb-1.5 block text-sm font-medium text-ink/70">Starting at</span>
          <div className="grid grid-cols-4 gap-1 rounded-full bg-mist p-1">
            {START_MINUTES.map((m) => (
              <button key={m} type="button" onClick={() => setMinute(m)} className={`rounded-full py-1.5 text-xs tabular-nums ${minute === m ? 'bg-card text-ink shadow-soft' : 'text-ink/55'}`}>
                :{String(m).padStart(2, '0')}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-medium text-ink/70">For</span>
          <div className="grid grid-cols-4 gap-1 rounded-full bg-mist p-1">
            {DURATIONS.map((d) => (
              <button key={d} type="button" onClick={() => setDuration(d)} className={`rounded-full py-1.5 text-xs tabular-nums ${duration === d ? 'bg-card text-ink shadow-soft' : 'text-ink/55'}`}>
                {d < 60 ? `${d}m` : `${d / 60}h`}
              </button>
            ))}
          </div>
        </div>
      </div>

      <textarea
        className={`${inputClass} mt-4 h-24 resize-none font-serif italic`}
        placeholder="Write a little note… (optional)"
        maxLength={280}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />

      <Button className="mb-1 mt-4 w-full py-3.5 text-base" onClick={submit} disabled={inPast}>
        <Send size={17} /> {inPast ? 'This moment has passed' : `Send with love · ${formatTime(start, ZONES[me ?? 'uk'].tz)}${me ? ' your time' : ''}`}
      </Button>
    </Sheet>
  );
}
