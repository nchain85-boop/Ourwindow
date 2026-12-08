import { useEffect, useState } from 'react';
import { Heart, Pencil, Plane, Trash2 } from 'lucide-react';
import { ZONES, formatDate, formatTime, zonedCalendarDate, zonedToUtc } from '../lib/time.js';
import Sheet from './Sheet.jsx';
import { Button, Field, Segmented, inputClass } from './ui.jsx';

function parseLocal(date, time, zoneId) {
  if (!date) return null;
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = (time || '00:00').split(':').map(Number);
  if (![year, month, day, hour, minute].every(Number.isFinite)) return null;
  return zonedToUtc({ year, month, day, hour, minute }, ZONES[zoneId].tz);
}

export default function ReunionCountdown({ reunion, now, actions }) {
  const [editing, setEditing] = useState(false);
  const active = reunion && !reunion.cleared ? reunion : null;
  const target = active ? parseLocal(active.date, active.time, active.zone) : null;
  const since = active?.since ? parseLocal(active.since, '00:00', active.zone) : null;

  if (!target) {
    return (
      <>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="flex w-full items-center gap-4 rounded-[2rem] bg-gradient-to-br from-rose-soft to-card p-5 text-left shadow-soft"
        >
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-card text-rose shadow-soft">
            <Plane size={22} />
          </span>
          <span>
            <span className="block font-serif text-lg text-ink">When will we hold each other again?</span>
            <span className="text-sm text-ink/60">Set your next reunion and we’ll count down every second.</span>
          </span>
        </button>
        <ReunionEditor open={editing} onClose={() => setEditing(false)} reunion={null} now={now} actions={actions} />
      </>
    );
  }

  const ms = target.getTime() - now.getTime();
  const total = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const progress = since && since < target ? Math.min(100, Math.max(0, ((now - since) / (target - since)) * 100)) : null;
  const pad = (n) => String(n).padStart(2, '0');

  return (
    <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-rose-soft via-card to-card p-5 shadow-soft">
      <Heart aria-hidden size={140} className="pointer-events-none absolute -right-8 -top-6 rotate-12 fill-rose text-rose opacity-[0.07]" />
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-ink/60">
          {ms > 0 ? 'until we’re together again' : 'the wait is over'}
        </p>
        <button type="button" onClick={() => setEditing(true)} className="rounded-full bg-card p-2 text-ink/50 shadow-soft hover:text-rose" aria-label="Edit reunion">
          <Pencil size={15} />
        </button>
      </div>

      {ms > 0 ? (
        <div className="mt-1 flex items-end gap-3">
          <span className="font-serif text-[4.5rem] leading-[0.85] tabular-nums text-rose">{d}</span>
          <div className="pb-1">
            <div className="font-serif text-xl leading-tight text-ink">{d === 1 ? 'day' : 'days'}</div>
            <div className="text-sm tabular-nums text-ink/60">
              {pad(h)}h {pad(m)}m {pad(s)}s
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-2 font-serif text-3xl text-rose">Together at last 💞</p>
      )}

      <p className="mt-3 font-serif text-lg text-ink">
        {active.label || 'Our next reunion'} <span aria-hidden>{ZONES[active.zone].flag}</span>
      </p>
      <p className="text-xs text-ink/50">
        {formatDate(target, ZONES.uk.tz)} {formatTime(target, ZONES.uk.tz)} in the UK · {formatDate(target, ZONES.cn.tz)} {formatTime(target, ZONES.cn.tz)} in China
      </p>

      {progress !== null && ms > 0 && (
        <div className="mt-5">
          <div className="relative h-6">
            <div className="absolute inset-x-2 top-1/2 h-px -translate-y-1/2 border-t-2 border-dashed border-rose/25" />
            <div
              className="absolute top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-rose/60"
              style={{ left: '0.5rem', width: `calc(${progress / 2}% - 0.5rem)` }}
            />
            <div
              className="absolute top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-rose/60"
              style={{ right: '0.5rem', width: `calc(${progress / 2}% - 0.5rem)` }}
            />
            <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-lg transition-all duration-1000" style={{ left: `${Math.max(4, progress / 2)}%` }}>
              {ZONES.uk.flag}
            </span>
            <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-lg transition-all duration-1000" style={{ left: `${Math.min(96, 100 - progress / 2)}%` }}>
              {ZONES.cn.flag}
            </span>
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm text-rose">♥</span>
          </div>
          <p className="mt-1 text-center text-xs text-ink/50">{progress.toFixed(1)}% of the way back to each other</p>
        </div>
      )}
      <ReunionEditor open={editing} onClose={() => setEditing(false)} reunion={active} now={now} actions={actions} />
    </section>
  );
}

function ReunionEditor({ open, onClose, reunion, now, actions }) {
  const [form, setForm] = useState(null);
  useEffect(() => {
    if (!open) return;
    const zone = reunion?.zone ?? 'uk';
    const def = zonedCalendarDate(now, ZONES[zone].tz, 30);
    const iso = `${def.year}-${String(def.month).padStart(2, '0')}-${String(def.day).padStart(2, '0')}`;
    setForm({ label: reunion?.label ?? '', zone, date: reunion?.date ?? iso, time: reunion?.time ?? '12:00', since: reunion?.since ?? '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!form) return null;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const preview = parseLocal(form.date, form.time, form.zone);

  return (
    <Sheet open={open} onClose={onClose} title="Our next reunion">
      <div className="space-y-4 pb-2">
        <Field label="What's the occasion?">
          <input className={inputClass} placeholder="e.g. Christmas in Preston" maxLength={60} value={form.label} onChange={set('label')} />
        </Field>
        <Field label="Where are we meeting?" hint="The date & time below are local to this place.">
          <Segmented
            value={form.zone}
            onChange={(zone) => setForm({ ...form, zone })}
            options={[
              { value: 'uk', label: `${ZONES.uk.flag} In the UK` },
              { value: 'cn', label: `${ZONES.cn.flag} In China` },
            ]}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date">
            <input type="date" className={inputClass} value={form.date} onChange={set('date')} />
          </Field>
          <Field label="Arrival time">
            <input type="time" className={inputClass} value={form.time} onChange={set('time')} />
          </Field>
        </div>
        <Field label="Last time we said goodbye (optional)" hint="Shows a progress bar from goodbye to hello.">
          <input type="date" className={inputClass} value={form.since} onChange={set('since')} />
        </Field>
        {preview && (
          <p className="rounded-2xl bg-mist p-3 text-xs text-ink/70">
            {ZONES.uk.flag} {formatDate(preview, ZONES.uk.tz, { long: true })} {formatTime(preview, ZONES.uk.tz)}
            <br />
            {ZONES.cn.flag} {formatDate(preview, ZONES.cn.tz, { long: true })} {formatTime(preview, ZONES.cn.tz)}
          </p>
        )}
        <div className="flex gap-2">
          {reunion && (
            <Button
              variant="danger"
              onClick={() => {
                actions.setReunion(null);
                onClose();
              }}
              aria-label="Clear reunion"
            >
              <Trash2 size={16} />
            </Button>
          )}
          <Button
            variant="primary"
            className="flex-1"
            disabled={!preview}
            onClick={() => {
              actions.setReunion({ ...form, label: form.label.trim() });
              onClose();
            }}
          >
            Save countdown
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
