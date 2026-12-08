import { useEffect, useState } from 'react';
import { Pencil, PlaneLanding, Trash2 } from 'lucide-react';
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

function Unit({ value, label }) {
  return (
    <div className="flex min-w-0 flex-col items-center rounded-2xl bg-night-950/40 px-1 py-2">
      <span className="text-2xl font-bold tabular-nums text-white sm:text-3xl">{String(value).padStart(2, '0')}</span>
      <span className="text-[10px] uppercase tracking-widest text-white/60">{label}</span>
    </div>
  );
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
          className="flex w-full items-center gap-3 rounded-3xl bg-gradient-to-r from-rose-500/30 via-fuchsia-500/20 to-gold-400/20 p-4 text-left ring-1 ring-rose-300/30"
        >
          <PlaneLanding className="text-rose-200" />
          <span>
            <span className="block font-semibold text-white">When do we see each other next?</span>
            <span className="text-sm text-white/70">Set a reunion date to start the countdown.</span>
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

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-500/40 via-fuchsia-600/25 to-gold-400/25 p-4 ring-1 ring-rose-300/30">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-widest text-rose-100/80">Next reunion</p>
          <h2 className="truncate text-lg font-bold text-white">
            {active.label || 'Together again'} {ZONES[active.zone].flag}
          </h2>
        </div>
        <button type="button" onClick={() => setEditing(true)} className="rounded-full bg-white/10 p-2 text-white/80 hover:bg-white/20" aria-label="Edit reunion">
          <Pencil size={16} />
        </button>
      </div>

      {ms > 0 ? (
        <div className="mt-3 grid grid-cols-4 gap-2">
          <Unit value={d} label="days" />
          <Unit value={h} label="hrs" />
          <Unit value={m} label="min" />
          <Unit value={s} label="sec" />
        </div>
      ) : (
        <p className="mt-3 rounded-2xl bg-night-950/40 p-4 text-center text-xl font-bold text-white">Together at last! 🎉💞</p>
      )}

      {progress !== null && ms > 0 && (
        <div className="mt-3">
          <div className="h-2 overflow-hidden rounded-full bg-night-950/50">
            <div className="h-full rounded-full bg-gradient-to-r from-rose-300 to-gold-300 transition-[width] duration-1000" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1 text-right text-[11px] text-white/60">{progress.toFixed(1)}% of the way there</p>
        </div>
      )}

      <p className="mt-2 text-xs text-white/70">
        {ZONES.uk.flag} {formatDate(target, ZONES.uk.tz)} {formatTime(target, ZONES.uk.tz)} · {ZONES.cn.flag} {formatDate(target, ZONES.cn.tz)}{' '}
        {formatTime(target, ZONES.cn.tz)}
      </p>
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
          <p className="rounded-2xl bg-white/5 p-3 text-xs text-white/70">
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
            variant="rose"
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
