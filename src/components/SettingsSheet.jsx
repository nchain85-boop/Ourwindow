import { useEffect, useState } from 'react';
import { Cloud, CloudOff, KeyRound, LogOut, RefreshCw, Share2, Sparkles } from 'lucide-react';
import { isValidPin } from '../lib/merge.js';
import { buildShareLink, generatePin, shareOrCopy } from '../lib/share.js';
import { ZONES } from '../lib/time.js';
import Sheet from './Sheet.jsx';
import { Button, Field, Segmented, inputClass } from './ui.jsx';

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const hh = (h) => `${String(h).padStart(2, '0')}:00`;

function HourSelect({ value, onChange }) {
  return (
    <select className={inputClass} value={value} onChange={(e) => onChange(Number(e.target.value))}>
      {HOURS.map((h) => (
        <option key={h} value={h} className="bg-night-900">
          {hh(h)}
        </option>
      ))}
    </select>
  );
}

const formatPin = (pin) => `${pin.slice(0, 3)} ${pin.slice(3)}`;

export default function SettingsSheet({ open, onClose, profile, settings, sync, syncNow, actions, onToast }) {
  const [joinPin, setJoinPin] = useState('');
  const [names, setNames] = useState(settings.names);
  const [server, setServer] = useState(profile.serverUrl);
  useEffect(() => {
    if (open) {
      setNames(settings.names);
      setServer(profile.serverUrl);
      setJoinPin('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pin = profile.pin;

  const invite = async () => {
    const url = buildShareLink({ pin });
    const r = await shareOrCopy({ title: 'Join our OurWindow room', text: `Join my OurWindow room — PIN ${formatPin(pin)} 💞`, url });
    if (r === 'copied') onToast('Invite link copied');
  };

  return (
    <Sheet open={open} onClose={onClose} title={profile.me ? 'Room & settings' : 'Welcome to OurWindow 💞'}>
      <div className="space-y-6 pb-2">
        {/* who am I */}
        <div>
          <Field label="Which side of the window are you?">
            <Segmented
              value={profile.me}
              onChange={actions.setMe}
              options={[
                { value: 'uk', label: `${ZONES.uk.flag} I'm in the UK` },
                { value: 'cn', label: `${ZONES.cn.flag} I'm in China` },
              ]}
            />
          </Field>
          <p className="mt-1 text-xs text-white/40">Saved on this device only.</p>
        </div>

        {/* names */}
        <div className="grid grid-cols-2 gap-3">
          {['uk', 'cn'].map((z) => (
            <Field key={z} label={`${ZONES[z].flag} Name`}>
              <input
                className={inputClass}
                maxLength={20}
                placeholder={ZONES[z].city}
                value={names[z]}
                onChange={(e) => setNames({ ...names, [z]: e.target.value })}
                onBlur={() => names[z] !== settings.names[z] && actions.updateSettings({ names: { [z]: names[z].trim() } })}
              />
            </Field>
          ))}
        </div>

        {/* awake hours */}
        <div>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-white/50">Usual awake hours (local time)</h3>
          <div className="space-y-2">
            {['uk', 'cn'].map((z) => (
              <div key={z} className="grid grid-cols-[2rem_1fr_auto_1fr] items-center gap-2">
                <span className="text-lg">{ZONES[z].flag}</span>
                <HourSelect value={settings.awake[z].wake} onChange={(wake) => actions.updateSettings({ awake: { [z]: { wake } } })} />
                <span className="text-xs text-white/40">to</span>
                <HourSelect value={settings.awake[z].sleep} onChange={(sleep) => actions.updateSettings({ awake: { [z]: { sleep } } })} />
              </div>
            ))}
          </div>
          <p className="mt-1 text-xs text-white/40">Golden windows are where both of you are awake.</p>
        </div>

        {/* room */}
        <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <KeyRound size={16} className="text-gold-300" /> Shared room
          </h3>
          {isValidPin(pin) ? (
            <>
              <div className="mt-3 text-center">
                <div className="text-xs uppercase tracking-widest text-white/50">Room PIN</div>
                <div className="mt-1 font-mono text-4xl font-bold tracking-[0.2em] text-gold-200">{formatPin(pin)}</div>
                <div className="mt-2 flex items-center justify-center gap-1.5 text-xs">
                  {sync.state === 'online' ? (
                    <span className="flex items-center gap-1 text-emerald-300">
                      <Cloud size={14} /> Live sync on
                    </span>
                  ) : sync.state === 'noserver' ? (
                    <span className="flex items-center gap-1 text-white/60">
                      <Share2 size={14} /> Link mode — no sync server on this site
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-white/50">
                      <CloudOff size={14} /> {sync.state === 'syncing' ? 'Connecting…' : `Sync server unreachable${sync.error ? ` (${sync.error})` : ''}`}
                    </span>
                  )}
                  <button type="button" onClick={syncNow} className="rounded-full p-1 text-white/60 hover:bg-white/10" aria-label="Sync now">
                    <RefreshCw size={14} />
                  </button>
                </div>
              </div>
              <p className="mt-3 text-xs text-white/50">
                Enter this PIN on your partner’s phone. With no sync server, use the <Share2 size={11} className="inline" /> share buttons to send plans as links (works over WeChat).
              </p>
              <div className="mt-3 flex gap-2">
                <Button className="flex-1" onClick={invite}>
                  <Share2 size={16} /> Invite partner
                </Button>
                <Button variant="danger" onClick={() => actions.setPin(null)} aria-label="Leave room">
                  <LogOut size={16} />
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="mt-2 text-xs text-white/60">Create a room on one phone, then join with the same 6-digit PIN on the other.</p>
              <Button className="mt-3 w-full" onClick={() => actions.setPin(generatePin())}>
                <Sparkles size={16} /> Create a new room
              </Button>
              <div className="mt-3 flex gap-2">
                <input
                  className={`${inputClass} text-center font-mono text-lg tracking-[0.3em]`}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  maxLength={6}
                  value={joinPin}
                  onChange={(e) => setJoinPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
                <Button variant="ghost" disabled={!isValidPin(joinPin)} onClick={() => actions.setPin(joinPin)}>
                  Join
                </Button>
              </div>
            </>
          )}
        </div>

        <details className="text-sm text-white/60">
          <summary className="cursor-pointer select-none text-xs uppercase tracking-wide text-white/40">Advanced: sync server</summary>
          <div className="mt-2">
            <Field label="Server URL" hint="Leave blank to use this site's own /api (see README). Must be reachable from both the UK and China.">
              <input
                className={inputClass}
                placeholder="https://sync.example.com"
                value={server}
                onChange={(e) => setServer(e.target.value)}
                onBlur={() => server.trim() !== profile.serverUrl && actions.setServerUrl(server.trim())}
              />
            </Field>
          </div>
        </details>

        {!profile.me ? null : (
          <Button variant="ghost" className="w-full" onClick={onClose}>
            Done
          </Button>
        )}
      </div>
    </Sheet>
  );
}
