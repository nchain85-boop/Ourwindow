import { useState } from 'react';
import { CalendarPlus, Check, Plus, Share2, Trash2, X } from 'lucide-react';
import { downloadIcs } from '../lib/ics.js';
import { buildShareLink, shareOrCopy } from '../lib/share.js';
import { ZONES, formatDate, formatRelative, formatTime, other } from '../lib/time.js';
import { Button, Section } from './ui.jsx';

const STATUS_CHIP = {
  pending: { cls: 'bg-amber/12 text-amber', label: 'waiting for a yes' },
  accepted: { cls: 'bg-leaf/12 text-leaf', label: 'it’s a date ♥' },
  declined: { cls: 'bg-mist text-ink/50', label: 'another time' },
};

function ProposalCard({ p, now, me, settings, pin, actions, onToast }) {
  const start = new Date(p.start);
  const end = new Date(p.start + p.durationMins * 60000);
  const mine = p.from === me;
  const first = me ?? 'uk';
  const second = other(first);
  const live = now >= start && now < end;
  const fromName = settings.names[p.from] || ZONES[p.from]?.country || 'Someone';

  const share = async () => {
    const url = buildShareLink({ pin, partial: { proposals: { [p.id]: p } } });
    const text = `${p.emoji} ${p.title} — ${formatTime(start, ZONES.uk.tz)} UK / ${formatTime(start, ZONES.cn.tz)} China`;
    const r = await shareOrCopy({ title: 'OurWindow mini-date', text, url });
    if (r === 'copied') onToast('Link copied — paste it to your love 💌');
  };

  const chip = STATUS_CHIP[p.status] ?? STATUS_CHIP.pending;
  return (
    <article
      className={`postcard relative overflow-hidden rounded-[1.75rem] p-4 pt-5 shadow-soft ${live ? 'ring-2 ring-leaf/60' : ''} ${p.status === 'declined' ? 'opacity-60' : ''}`}
    >
      {/* stamp */}
      <span
        className="absolute right-4 top-5 grid h-14 w-12 rotate-3 place-items-center rounded-md border-2 border-dashed border-rose/35 bg-rose-soft/60 text-2xl"
        aria-hidden
      >
        {p.emoji}
      </span>
      <div className="pr-16">
        <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${live ? 'bg-leaf text-card' : chip.cls}`}>
          {live ? 'happening now 💞' : chip.label}
        </span>
        <h3 className="mt-2 font-serif text-xl leading-snug text-ink">{p.title}</h3>
        <p className="mt-0.5 text-xs text-ink/50">
          {mine ? 'From you' : `From ${fromName}`} · {formatRelative(start, now)}
        </p>
      </div>

      {p.note && <p className="mt-3 border-l-2 border-rose/40 pl-3 font-serif text-[15px] italic leading-relaxed text-ink/80">“{p.note}”</p>}

      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-dashed border-line pt-3 text-xs">
        {[first, second].map((z) => (
          <div key={z} className={z === first ? 'text-ink' : 'text-ink/55'}>
            <div className="font-serif text-base tabular-nums">
              {ZONES[z].flag} {formatTime(start, ZONES[z].tz)}–{formatTime(end, ZONES[z].tz)}
            </div>
            <div>{formatDate(start, ZONES[z].tz)}</div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {!mine && p.status === 'pending' && (
          <>
            <Button className="flex-1" onClick={() => actions.updateProposal(p.id, { status: 'accepted' })}>
              <Check size={16} /> <span className="whitespace-nowrap">It’s a date</span>
            </Button>
            <Button variant="ghost" className="flex-1" onClick={() => actions.updateProposal(p.id, { status: 'declined' })}>
              <X size={16} /> <span className="whitespace-nowrap">Not now</span>
            </Button>
          </>
        )}
        {p.status === 'accepted' && (
          <Button
            variant="soft"
            onClick={() =>
              downloadIcs({ id: p.id, title: `${p.emoji} ${p.title}`, description: p.note || 'Planned with OurWindow', start, end })
            }
          >
            <CalendarPlus size={16} /> Save to calendar
          </Button>
        )}
        <Button variant="ghost" onClick={share} aria-label="Share">
          <Share2 size={16} />
        </Button>
        {(mine || p.status !== 'pending') && (
          <Button variant="danger" onClick={() => actions.deleteProposal(p.id)} aria-label="Remove">
            <Trash2 size={16} />
          </Button>
        )}
      </div>
    </article>
  );
}

export default function ProposalList({ proposals, now, me, settings, pin, actions, onNew, onToast }) {
  const [showPast, setShowPast] = useState(false);
  const upcoming = proposals.filter((p) => p.start + p.durationMins * 60000 >= now.getTime()).sort((a, b) => a.start - b.start);
  const past = proposals.filter((p) => p.start + p.durationMins * 60000 < now.getTime()).sort((a, b) => b.start - a.start);

  return (
    <Section
      title="Little dates"
      subtitle="Moments we’re saving for each other"
      action={
        <Button className="shrink-0 px-3.5 py-2 text-xs" onClick={onNew}>
          <Plus size={14} /> Plan one
        </Button>
      }
    >
      {upcoming.length === 0 && (
        <div className="rounded-3xl bg-mist/70 px-4 py-6 text-center">
          <div className="text-3xl">💌</div>
          <p className="mt-2 font-serif text-lg text-ink">Nothing planned yet</p>
          <p className="mt-1 text-sm text-ink/55">Tap a golden hour above to invite your love to coffee, a show, or just a chat.</p>
        </div>
      )}
      <div className="space-y-3">
        {upcoming.map((p) => (
          <ProposalCard key={p.id} p={p} now={now} me={me} settings={settings} pin={pin} actions={actions} onToast={onToast} />
        ))}
      </div>
      {past.length > 0 && (
        <div className="mt-4">
          <button type="button" className="text-xs text-ink/50 underline-offset-2 hover:underline" onClick={() => setShowPast((v) => !v)}>
            {showPast ? 'Hide' : 'Look back at'} our past dates ({past.length})
          </button>
          {showPast && (
            <div className="mt-3 space-y-3 opacity-75">
              {past.slice(0, 20).map((p) => (
                <ProposalCard key={p.id} p={p} now={now} me={me} settings={settings} pin={pin} actions={actions} onToast={onToast} />
              ))}
            </div>
          )}
        </div>
      )}
    </Section>
  );
}
