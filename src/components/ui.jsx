export function Segmented({ value, onChange, options, className = '', size = 'md' }) {
  return (
    <div
      className={`grid gap-1 rounded-full bg-mist p-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map(({ value: v, label, icon: Icon, activeClass = 'bg-card text-ink shadow-soft' }) => {
        const active = v === value;
        return (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            aria-pressed={active}
            className={`flex items-center justify-center gap-1.5 rounded-full px-2 font-medium transition ${size === 'sm' ? 'py-1.5 text-xs' : 'py-2 text-sm'} ${
              active ? activeClass : 'text-ink/55 hover:text-ink'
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

export function Section({ title, subtitle, icon: Icon, action, children, className = '' }) {
  return (
    <section className={`rounded-[2rem] bg-card/90 p-5 shadow-soft ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 font-serif text-[1.35rem] leading-tight text-ink">
            {Icon && <Icon size={18} className="shrink-0 text-rose" />}
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-sm text-ink/55">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Button({ variant = 'primary', className = '', children, ...props }) {
  const styles = {
    primary: 'bg-rose text-white shadow-soft hover:brightness-105',
    soft: 'bg-rose-soft text-rose hover:brightness-[1.03]',
    ghost: 'bg-mist text-ink/80 hover:text-ink',
    danger: 'bg-mist text-rose/80 hover:text-rose',
  };
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink/70">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink/45">{hint}</span>}
    </label>
  );
}

export const inputClass =
  'w-full rounded-2xl bg-mist px-4 py-3 text-ink placeholder:text-ink/35 focus:outline-none focus:ring-2 focus:ring-rose/60';
