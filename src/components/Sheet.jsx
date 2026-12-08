import { useEffect } from 'react';
import { X } from 'lucide-react';

/** Mobile bottom sheet (centered dialog on wide screens). */
export default function Sheet({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Close" className="absolute inset-0 animate-fade bg-ink/35 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative max-h-[92dvh] w-full max-w-lg animate-sheet overflow-y-auto rounded-t-[2rem] bg-card pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-lift sm:rounded-[2rem]">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-card/95 px-6 pb-3 pt-5 backdrop-blur">
          <div className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-ink/15 sm:hidden" />
          <h2 className="font-serif text-xl text-ink">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-full bg-mist p-2 text-ink/60 hover:text-ink" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="px-6">{children}</div>
      </div>
    </div>
  );
}
