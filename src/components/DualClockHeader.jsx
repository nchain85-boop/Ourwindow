import { Cloud, CloudOff, Loader2, Moon, Settings, Share2, Sun, Sunrise, Sunset } from 'lucide-react';
import { STATUS_META, effectiveStatus } from '../lib/status.js';
import { ZONES, formatDate, formatRelative, formatTime, getZoneAbbr, getZonedParts, hoursAhead, isUkSummerTime } from '../lib/time.js';
import { Segmented } from './ui.jsx';

function SkyIcon({ hour }) {
  if (hour >= 5 && hour < 8) return <Sunrise size={16} className="text-orange-300" />;
  if (hour >= 8 && hour < 17) return <Sun size={16} className="text-gold-300" />;
  if (hour >= 17 && hour < 20) return <Sunset size={16} className="text-rose-300" />;
  return <Moon size={16} className="text-indigo-300" />;
}

function ClockCard({ zoneId, now, name, isMe, status }) {
  const zone = ZONES[zoneId];
  const { hour } = getZonedParts(now, zone.tz);
  const meta = STATUS_META[status.status];
  const time = formatTime(now, zone.tz, { seconds: true });
  const [hm, sec] = [time.slice(0, 5), time.slice(6)];
  return (
    <div className={`relative overflow-hidden rounded-3xl p-3.5 ring-1 ${isMe ? 'bg-white/10 ring-gold-400/40' : 'bg-white/5 ring-white/10'}`}>
      <div className="flex items-center justify-between gap-1 text-xs text-white/60">
        <span className="flex min-w-0 items-center gap-1.5">
          <span aria-hidden>{zone.flag}</span>
          <span className="truncate font-medium text-white/80">{name || zone.city}</span>
        </span>
        <SkyIcon hour={hour} />
      </div>
      <div className="mt-1 flex items-baseline gap-1 font-semibold tabular-nums text-white" aria-live="off">
        <span className="text-4xl leading-none tracking-tight">{hm}</span>
        <span className="text-sm text-white/40">{sec}</span>
      </div>
      <div className="mt-1 flex items-center justify-between text-xs text-white/50">
        <span>{formatDate(now, zone.tz)}</span>
        <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/70">{getZoneAbbr(now, zone.tz)}</span>
      </div>
      <div className={`mt-2.5 inline-flex max-w-full items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-medium ring-1 ${meta.chip}`} title={status.guessed ? 'Guessed from usual awake hours' : status.at ? `Set ${formatRelative(new Date(status.at), now)}` : ''}>
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot} ${status.status === 'free' && !status.guessed ? 'animate-pulse' : ''}`} />
        <span className="truncate">
          {status.guessed ? `Probably ${meta.short.toLowerCase()}` : meta.label}
        </span>
      </div>
      {isMe && <span className="absolute right-3 top-9 rounded-full bg-gold-400/20 px-1.5 text-[10px] font-semibold uppercase tracking-wide text-gold-200">You</span>}
    </div>
  );
}

const SYNC_ICON = { online: Cloud, syncing: Loader2, offline: CloudOff, local: CloudOff, noserver: Share2 };

export default function DualClockHeader({ now, me, doc, settings, sync, onSetStatus, onOpenSettings }) {
  const ahead = hoursAhead(now);
  const summer = isUkSummerTime(now);
  const myStatus = me ? effectiveStatus(me, doc, settings, now) : null;
  const SyncIcon = SYNC_ICON[sync.state];
  const order = me === 'cn' ? ['cn', 'uk'] : ['uk', 'cn'];

  return (
    <header className="sticky top-0 z-30 -mx-4 bg-night-950/85 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-lg">
      <div className="mb-3 flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-lg font-bold tracking-tight text-white">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="h-7 w-7" />
          OurWindow
        </h1>
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex items-center gap-2 rounded-full bg-white/5 py-1.5 pl-3 pr-2 text-xs text-white/70 ring-1 ring-white/10 hover:bg-white/10"
          aria-label="Room and settings"
        >
          <SyncIcon size={14} className={`${sync.state === 'syncing' ? 'animate-spin' : ''} ${sync.state === 'online' ? 'text-emerald-300' : 'text-white/50'}`} />
          <span>{sync.state === 'online' ? 'Synced' : sync.state === 'syncing' ? 'Syncing' : sync.state === 'offline' ? 'Offline' : sync.state === 'noserver' ? 'Link mode' : 'No room'}</span>
          <Settings size={16} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {order.map((id) => (
          <ClockCard key={id} zoneId={id} now={now} name={settings.names[id]} isMe={me === id} status={effectiveStatus(id, doc, settings, now)} />
        ))}
      </div>

      <p className="mt-2 text-center text-xs text-white/50">
        China is <span className="font-semibold text-white/80">{ahead} hours ahead</span> · UK on{' '}
        {summer ? 'BST (summer time)' : 'GMT (winter time)'}
      </p>

      {me && (
        <Segmented
          className="mt-2"
          size="sm"
          value={myStatus.guessed ? null : myStatus.status}
          onChange={onSetStatus}
          options={Object.entries(STATUS_META).map(([value, m]) => ({ value, label: m.label, icon: m.icon, activeClass: m.active }))}
        />
      )}
    </header>
  );
}
