import { useState } from 'react';
import { CalendarPlus, Check, Heart, Plus, Share2, Trash2, X } from 'lucide-react';
import { downloadIcs } from '../lib/ics.js';
import { buildShareLink, shareOrCopy } from '../lib/share.js';
import { ZONES, formatDate, formatRelative, formatTime, other } from '../lib/time.js';
import { Button, Section } from './ui.jsx';

const STATUS_CHIP = {
  pending: 'bg-amber-400/15 text-amber-200 ring-amber-400/30',
  accepted: 'bg-emerald-400/15 text-emerald-200 ring-emerald-400/30',
  declined: 'bg-white/5 text-white/50 ring-white/10',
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

  return (
    <article className={`rounded-2xl p-3.5 ring-1 ${live ? 'bg-emerald-400/10 ring-emerald-400/40' : 'bg-white/5 ring-white/10'} ${p.status === 'declined' ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-3">
        <span className="text-3xl leading-none" aria-hidden>{p.emoji}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-white">{p.title}</h3>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ring-1 ${STATUS_CHIP[p.status] ?? STATUS_CHIP.pending}`}>
              {live ? 'Now!' : p.status}
            </span>
          </div>
          <div className="mt-1 grid grid-cols-2 gap-2 text-xs">
            {[first, second].map((z) => (
              <div key={z} className={z === first ? 'text-white' : 'text-white/60'}>
                <div className="tabular-nums text-sm font-semibold">
                  {ZONES[z].flag} {formatTime(start, ZONES[z].tz)}–{formatTime(end, ZONES[z].tz)}
                </div>
                <div>{formatDate(start, ZONES[z].tz)}</div>
              </div>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-white/50">
            {mine ? 'You proposed' : `${fromName} proposed`} · {formatRelative(start, now)}
          </p>
          {p.note && <p className="mt-2 rounded-xl bg-night-950/60 px-3 py-2 text-sm italic text-white/80">“{p.note}”</p>}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {!mine && p.status === 'pending' && (
          <>
            <Button className="flex-1" onClick={() => actions.updateProposal(p.id, { status: 'accepted' })}>
              <Check size={16} /> Accept
            </Button>
            <Button variant="ghost" className="flex-1" onClick={() => actions.updateProposal(p.id, { status: 'declined' })}>
              <X size={16} /> Not this time
            </Button>
          </>
        )}
        {p.status === 'accepted' && (
          <Button
            variant="ghost"
            onClick={() =>
              downloadIcs({ id: p.id, title: `${p.emoji} ${p.title}`, description: p.note || 'Planned with OurWindow', start, end })
            }
          >
            <CalendarPlus size={16} /> Calendar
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
      title="Mini-dates"
      icon={Heart}
      action={
        <Button className="px-3 py-1.5 text-xs" onClick={onNew}>
          <Plus size={14} /> Propose
        </Button>
      }
    >
      {upcoming.length === 0 && (
        <p className="rounded-2xl bg-white/5 p-4 text-center text-sm text-white/60">
          No plans yet. Tap a golden hour on the timeline to propose a mini-date ✨
        </p>
      )}
      <div className="space-y-2.5">
        {upcoming.map((p) => (
          <ProposalCard key={p.id} p={p} now={now} me={me} settings={settings} pin={pin} actions={actions} onToast={onToast} />
        ))}
      </div>
      {past.length > 0 && (
        <div className="mt-3">
          <button type="button" className="text-xs text-white/50 underline-offset-2 hover:underline" onClick={() => setShowPast((v) => !v)}>
            {showPast ? 'Hide' : 'Show'} past dates ({past.length})
          </button>
          {showPast && (
            <div className="mt-2 space-y-2.5 opacity-70">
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
