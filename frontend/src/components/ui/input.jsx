import { cn } from '@/lib/utils'

// Base : Input de shadcn/ui, valeurs remplacées par les tokens Referow
// (pas d'ombre, pas d'anneau de focus : la bordure passe en bleu).
function Input({ className, type = 'text', ...props }) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-control w-full min-w-0 rounded-control border border-line bg-surface px-3.5 text-body text-ink transition-colors outline-none placeholder:text-muted focus:border-brand disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
