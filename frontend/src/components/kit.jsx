import { cn } from '@/lib/utils'

// Composants propres à Referow (non fournis par shadcn)

export function PageHeader({ title, subtitle, action }) {
  return (
    <header className="mb-section flex items-start justify-between gap-6">
      <div>
        <h1 className="font-display text-title font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-lead text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  )
}

// Couleur d'un tag selon sa famille (voir la légende de l'écran Contacts)
const TAG_STYLES = {
  fonction: 'bg-brand-soft text-brand',
  secteur: 'bg-green-soft text-green',
  niveau: 'bg-orange-soft text-orange',
  email: 'bg-neutral-soft text-ink/80',
  liste: 'border border-line bg-surface text-ink/80',
  uncertain: 'border border-dashed border-orange bg-surface text-orange',
}

export function Tag({ type = 'email', className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-micro font-medium whitespace-nowrap',
        TAG_STYLES[type],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Select({ value, onChange, options, className, ...props }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'h-control cursor-pointer rounded-control border border-line bg-surface px-3 text-body text-ink outline-none focus:border-brand',
        className,
      )}
      {...props}
    >
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
    </select>
  )
}

// Encart coloré (suggestion de l'IA, explication…)
const CALLOUT_STYLES = {
  brand: 'bg-brand-soft text-brand-ink',
  orange: 'bg-orange-soft text-orange',
}

export function Callout({ tone = 'brand', className, children, ...props }) {
  return (
    <div className={cn('rounded-card p-card-sm', CALLOUT_STYLES[tone], className)} {...props}>
      {children}
    </div>
  )
}
