import { useCallback, useEffect, useMemo, useState } from 'react';
import DualClockHeader from './components/DualClockHeader.jsx';
import OverlapTimeline from './components/OverlapTimeline.jsx';
import ProposalList from './components/ProposalList.jsx';
import ReunionCountdown from './components/ReunionCountdown.jsx';
import SettingsSheet from './components/SettingsSheet.jsx';
import SlotSheet from './components/SlotSheet.jsx';
import { useNow } from './hooks/useNow.js';
import { useRoom } from './hooks/useRoom.js';
import { isValidPin } from './lib/merge.js';
import { consumeShareHash } from './lib/share.js';
import { ZONES, buildDaySlots, classifySlot, isGolden } from './lib/time.js';

export default function App() {
  const now = useNow(1000);
  const { profile, doc, settings, me, sync, syncNow, actions } = useRoom();
  const [slot, setSlot] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(!profile.me);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg) => setToast({ msg, id: Date.now() }), []);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Handle invite / share links (#room=123456&import=…)
  useEffect(() => {
    const shared = consumeShareHash();
    if (!shared) return;
    if (isValidPin(shared.pin) && shared.pin !== profile.pin) {
      if (!profile.pin || window.confirm(`Switch to room ${shared.pin}?`)) actions.setPin(shared.pin);
    }
    if (shared.partial) {
      actions.importPartial(shared.partial);
      showToast('Plan received 💌');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const proposals = useMemo(
    () => Object.values(doc.proposals).filter((p) => !p.deleted && Number.isFinite(p.start) && Number.isFinite(p.durationMins)),
    [doc.proposals],
  );

  const proposalsInSlot = slot ? proposals.filter((p) => p.start >= slot.start.getTime() && p.start < slot.end.getTime()) : [];

  const proposeNext = () => {
    const tz = ZONES[me ?? 'uk'].tz;
    const candidates = [...buildDaySlots(now, tz, 0), ...buildDaySlots(now, tz, 1), ...buildDaySlots(now, tz, 2)].filter(
      (s) => s.start.getTime() > now.getTime(),
    );
    setSlot(candidates.find((s) => isGolden(classifySlot(s.start, settings.awake).kind)) ?? candidates[0]);
  };

  return (
    <div className="mx-auto min-h-dvh max-w-lg px-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DualClockHeader
        now={now}
        me={me}
        doc={doc}
        settings={settings}
        sync={sync}
        onSetStatus={actions.setStatus}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mt-3 space-y-4">
        <ReunionCountdown reunion={doc.reunion} now={now} actions={actions} />
        <OverlapTimeline now={now} me={me} settings={settings} proposals={proposals} onSelectSlot={setSlot} />
        <ProposalList proposals={proposals} now={now} me={me} settings={settings} pin={profile.pin} actions={actions} onNew={proposeNext} onToast={showToast} />
        <footer className="pb-4 pt-2 text-center text-xs text-white/30">
          Made with love for two time zones · times follow Europe/London &amp; Asia/Shanghai automatically
        </footer>
      </main>

      <SlotSheet
        slot={slot}
        onClose={() => setSlot(null)}
        now={now}
        me={me}
        settings={settings}
        proposalsHere={proposalsInSlot}
        onPropose={(p) => {
          actions.addProposal(p);
          showToast(isValidPin(profile.pin) ? 'Proposal sent 💌' : 'Saved — create a room or share it as a link');
        }}
        onNeedProfile={() => {
          setSlot(null);
          setSettingsOpen(true);
        }}
      />

      <SettingsSheet
        open={settingsOpen}
        onClose={() => profile.me && setSettingsOpen(false)}
        profile={profile}
        settings={settings}
        sync={sync}
        syncNow={syncNow}
        actions={actions}
        onToast={showToast}
      />

      {toast && (
        <div key={toast.id} role="status" className="fixed inset-x-0 bottom-6 z-[60] mx-auto w-fit max-w-[90vw] rounded-full bg-white px-4 py-2 text-sm font-medium text-night-950 shadow-xl animate-sheet">
          {toast.msg}
        </div>
      )}
    </div>
  );
}
