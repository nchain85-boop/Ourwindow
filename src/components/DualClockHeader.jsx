import { Cloud, CloudOff, Heart, Loader2, Settings, Share2 } from 'lucide-react';
import { skyFor } from '../lib/sky.js';
import { STATUS_META, effectiveStatus } from '../lib/status.js';
import { ZONES, formatDate, formatRelative, formatTime, getZoneAbbr, getZonedParts, hoursAhead, isUkSummerTime, other } from '../lib/time.js';
import { Segmented } from './ui.jsx';

// Fixed star field (percent positions) so stars don't jump on re-render.
const STARS = [
  [18, 22, 1.5], [30, 12, 1], [44, 28, 2], [62, 16, 1.5], [74, 30, 1], [84, 20, 2], [24, 40, 1], [56, 40, 1.5], [70, 48, 1], [38, 52, 1],
];

function Window({ zoneId, now, name, isMe, status }) {
  const zone = ZONES[zoneId];
  const sky = skyFor(now, zone.tz);
  const meta = STATUS_META[status.status];
  const ink = sky.bright ? 'text-[#2c2340]' : 'text-white';
  const time = formatTime(now, zone.tz);

  return (
    <figure className="min-w-0">
      <div
        className="relative aspect-[4/5] overflow-hidden rounded-b-[1.6rem] rounded-t-[999px] border-[5px] border-card shadow-lift"
        style={{ background: `linear-gradient(to bottom, ${sky.top}, ${sky.bottom})` }}
      >
        {sky.night &&
          STARS.map(([x, y, r], i) => (
            <span
              key={i}
              className="absolute animate-twinkle rounded-full bg-white"
              style={{ left: `${x}%`, top: `${y}%`, width: r * 2, height: r * 2, animationDelay: `${i * 0.37}s` }}
            />
          ))}
        {/* sun or moon */}
        <span
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-1000"
          style={{
            left: `${sky.orb.x}%`,
            top: `${sky.orb.y}%`,
            width: sky.isDay ? 30 : 22,
            height: sky.isDay ? 30 : 22,
            background: sky.isDay ? 'radial-gradient(circle, #fff6c9 0%, #ffd36b 55%, #ffb04a 100%)' : '#fbf3dc',
            boxShadow: sky.isDay ? '0 0 30px 10px rgb(255 205 110 / 0.55)' : 'inset -7px -2px 0 0 #d9cfae, 0 0 18px 4px rgb(255 248 220 / 0.35)',
          }}
        />
        {/* window mullions */}
        <span className="absolute left-1/2 top-0 h-[52%] w-[3px] -translate-x-1/2 bg-card/60" />
        <span className="absolute inset-x-0 top-[38%] h-[3px] bg-card/60" />
        <span className="absolute inset-x-0 top-[52%] h-[3px] bg-card/60" />
        <div className={`absolute inset-x-0 bottom-0 px-3 pb-2.5 pt-6 text-center ${ink}`}>
          <div className="font-serif text-[2.4rem] leading-none tabular-nums tracking-tight drop-shadow-sm">{time}</div>
          <div className="mt-1 text-[11px] font-medium opacity-80">
            {zone.flag} {zone.city}
          </div>
        </div>
        {isMe && (
          <span className="absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-card/85 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-rose">
            you
          </span>
        )}
      </div>
      <figcaption className="mt-2.5 px-1 text-center">
        <div className="truncate font-serif text-lg leading-tight text-ink">{name || zone.country}</div>
        <div className="mt-0.5 text-xs text-ink/50">
          {formatDate(now, zone.tz)} · {getZoneAbbr(now, zone.tz)}
        </div>
        <div
          className={`mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${meta.chip}`}
          title={status.guessed ? 'Guessed from usual awake hours' : status.at ? `Set ${formatRelative(new Date(status.at), now)}` : ''}
        >
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot} ${status.status === 'free' && !status.guessed ? 'animate-pulse' : ''}`} />
          <span className="truncate">{status.guessed ? `probably ${meta.short}` : meta.label}</span>
        </div>
      </figcaption>
    </figure>
  );
}

function greeting(hour) {
  if (hour < 5) return 'Still up';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

const SYNC = {
  online: { icon: Cloud, label: 'Together' },
  syncing: { icon: Loader2, label: 'Syncing' },
  offline: { icon: CloudOff, label: 'Offline' },
  noserver: { icon: Share2, label: 'Link mode' },
  local: { icon: Heart, label: 'Pair up' },
};

export default function DualClockHeader({ now, me, doc, settings, sync, onSetStatus, onOpenSettings }) {
  const ahead = hoursAhead(now);
  const summer = isUkSummerTime(now);
  const self = me ?? 'uk';
  const partner = other(self);
  const myStatus = me ? effectiveStatus(me, doc, settings, now) : null;
  const partnerStatus = effectiveStatus(partner, doc, settings, now);
  const partnerName = settings.names[partner] || 'your love';
  const myName = settings.names[self];
  const { hour } = getZonedParts(now, ZONES[self].tz);
  const s = SYNC[sync.state];

  const partnerLine = {
    free: `${partnerName} is free right now 💕`,
    busy: `${partnerName} is busy at the moment`,
    sleeping: `${partnerName} is fast asleep 💤`,
  }[partnerStatus.status];

  return (
    <>
      <div className="sticky top-0 z-30 -mx-4 flex items-center justify-between bg-paper/80 px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md">
        <span className="flex items-center gap-2 font-serif text-lg text-ink">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="h-7 w-7 rounded-lg" />
          OurWindow
        </span>
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex items-center gap-1.5 rounded-full bg-card py-1.5 pl-3 pr-2 text-xs font-medium text-ink/70 shadow-soft hover:text-ink"
          aria-label="Room and settings"
        >
          <s.icon size={13} className={`${sync.state === 'syncing' ? 'animate-spin' : ''} ${sync.state === 'online' ? 'text-leaf' : 'text-rose'}`} />
          {s.label}
          <Settings size={15} className="ml-0.5 text-ink/40" />
        </button>
      </div>

      <header className="pt-3">
        <p className="font-serif text-[1.7rem] leading-tight text-ink">
          {greeting(hour)}
          {myName ? `, ${myName}` : ''}
        </p>
        <p className="mt-1 text-sm text-ink/60">
          It’s {formatTime(now, ZONES[partner].tz)} in {ZONES[partner].city} — {partnerStatus.guessed ? `${partnerName} is probably ${STATUS_META[partnerStatus.status].short}` : partnerLine}
        </p>

        <div className="relative mt-5 grid grid-cols-2 gap-5">
          {[self, partner].map((id) => (
            <Window key={id} zoneId={id} now={now} name={settings.names[id]} isMe={me === id} status={effectiveStatus(id, doc, settings, now)} />
          ))}
          <div className="pointer-events-none absolute left-1/2 top-[36%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-card shadow-lift">
              <Heart size={18} className="animate-beat fill-rose text-rose" />
            </span>
            <span className="mt-1 rounded-full bg-card px-2 py-0.5 text-[10px] font-semibold text-ink/70 shadow-soft">{ahead}h apart</span>
          </div>
        </div>

        <p className="mt-3 text-center text-xs text-ink/45">
          China is {ahead} hours ahead · UK on {summer ? 'BST, summer time' : 'GMT, winter time'}
        </p>

        {me && (
          <div className="mt-4">
            <p className="mb-1.5 text-center text-xs font-medium text-ink/55">How are you right now?</p>
            <Segmented
              size="sm"
              value={myStatus.guessed ? null : myStatus.status}
              onChange={onSetStatus}
              options={Object.entries(STATUS_META).map(([value, m]) => ({ value, label: m.label, icon: m.icon, activeClass: `${m.active} shadow-soft` }))}
            />
          </div>
        )}
      </header>
    </>
  );
}
