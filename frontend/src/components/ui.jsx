// Petits composants réutilisés sur tous les écrans

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex items-start justify-between gap-6">
      <div>
        <h1 className="font-display text-[28px] font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Card({ className = '', children }) {
  return <section className={`rounded-xl border border-line bg-white ${className}`}>{children}</section>
}

export function Button({ variant = 'primary', className = '', children, ...props }) {
  const styles = {
    primary: 'bg-brand text-white hover:bg-brand-dark disabled:opacity-50',
    secondary: 'border border-line bg-white text-ink hover:bg-neutral-soft',
    outline: 'border border-brand bg-white text-brand hover:bg-brand-soft',
  }
  return (
    <button
      type="button"
      className={`cursor-pointer rounded-lg px-5 py-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

// Couleur d'un tag selon sa famille (voir la légende de l'écran Contacts)
const TAG_STYLES = {
  fonction: 'bg-brand-soft text-brand',
  secteur: 'bg-green-soft text-green',
  niveau: 'bg-orange-soft text-orange',
  email: 'bg-neutral-soft text-ink/80',
  uncertain: 'border border-dashed border-orange bg-white text-orange',
}

export function Tag({ type = 'email', className = '', children }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TAG_STYLES[type]} ${className}`}
    >
      {children}
    </span>
  )
}

export function Select({ value, onChange, options, className = '' }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand ${className}`}
    >
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
    </select>
  )
}
