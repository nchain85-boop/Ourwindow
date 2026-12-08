export function Segmented({ value, onChange, options, className = '', size = 'md' }) {
  return (
    <div className={`grid gap-1 rounded-2xl bg-white/5 p-1 ring-1 ring-white/10 ${className}`} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(({ value: v, label, icon: Icon, activeClass = 'bg-white text-night-950' }) => {
        const active = v === value;
        return (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            aria-pressed={active}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 font-medium transition ${size === 'sm' ? 'py-1.5 text-xs' : 'py-2 text-sm'} ${
              active ? `${activeClass} shadow` : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            {Icon && <Icon size={size === 'sm' ? 14 : 16} />}
            <span className="truncate">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Section({ title, icon: Icon, action, children, className = '' }) {
  return (
    <section className={`rounded-3xl bg-night-900/70 ring-1 ring-white/10 p-4 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-white">
          {Icon && <Icon size={18} className="text-gold-300" />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Button({ variant = 'primary', className = '', children, ...props }) {
  const styles = {
    primary: 'bg-gold-400 text-night-950 hover:bg-gold-300',
    rose: 'bg-rose-500 text-white hover:bg-rose-400',
    ghost: 'bg-white/5 text-white ring-1 ring-white/10 hover:bg-white/10',
    danger: 'bg-white/5 text-rose-300 ring-1 ring-rose-400/30 hover:bg-rose-500/10',
  };
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-white/50">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-white/40">{hint}</span>}
    </label>
  );
}

export const inputClass =
  'w-full rounded-xl bg-white/5 px-3 py-2.5 text-white ring-1 ring-white/10 placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-gold-400 [color-scheme:dark]';
