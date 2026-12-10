import { cva } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'

// Base : Button de shadcn/ui (Radix Slot + cva), valeurs remplacées par les tokens Referow.
const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-brand text-white hover:bg-brand-dark',
        secondary: 'border border-line bg-surface text-ink hover:bg-neutral-soft',
        outline: 'border border-brand bg-surface text-brand hover:bg-brand-soft',
        warning: 'border border-orange bg-surface text-orange-ink hover:bg-orange-soft',
        link: 'font-medium text-brand underline underline-offset-2 hover:text-brand-dark',
        quiet: 'bg-transparent font-medium text-muted hover:text-ink',
      },
      size: {
        sm: 'h-control-sm px-4 text-caption',
        md: 'h-control px-5 text-body',
        lg: 'h-control-lg w-full px-6 text-lead',
      },
    },
    // Un lien garde la hauteur et l'alignement du texte qui l'entoure
    compoundVariants: [
      { variant: 'link', class: 'h-auto px-0' },
      { variant: 'quiet', class: 'px-2' },
    ],
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

function Button({ className, variant, size, asChild = false, type = 'button', ...props }) {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Button }
