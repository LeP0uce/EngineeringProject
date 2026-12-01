import { cn } from '@/lib/utils'

// Base : Card de shadcn/ui. Supprimé : shadow-sm, gap-6, py-6, grille d'en-tête.
// La maquette utilise des cartes plates à bordure fine, rembourrage 24px (20px en compact).

function Card({ className, size = 'md', as: Tag = 'section', ...props }) {
  return (
    <Tag
      data-slot="card"
      className={cn(
        'rounded-card border border-line bg-surface text-ink',
        size === 'md' && 'p-card',
        size === 'sm' && 'p-card-sm',
        className,
      )}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }) {
  return (
    <div data-slot="card-header" className={cn('flex items-baseline justify-between gap-4', className)} {...props} />
  )
}

function CardTitle({ className, as: Tag = 'h2', ...props }) {
  return <Tag data-slot="card-title" className={cn('text-heading font-semibold', className)} {...props} />
}

function CardDescription({ className, ...props }) {
  return <p data-slot="card-description" className={cn('text-caption text-muted', className)} {...props} />
}

function CardContent({ className, ...props }) {
  return <div data-slot="card-content" className={className} {...props} />
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent }
