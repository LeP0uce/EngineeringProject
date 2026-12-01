import { Dialog as DialogPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

// Base : Dialog de shadcn/ui (Radix). Remplacé : voile noir flou → voile clair couleur page,
// boîte centrée sur tout l'écran avec ombre → posée au tiers haut de la zone de contenu, à plat,
// boîte rembourrée unique → trois zones (bandeau bleu pâle, corps, pied gris pâle),
// bouton « X » → fermeture explicite dans le pied (DialogClose).

const Dialog = DialogPrimitive.Root
const DialogTrigger = DialogPrimitive.Trigger
const DialogClose = DialogPrimitive.Close

function DialogContent({ className, children, ...props }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="dialog-overlay"
        className="fixed inset-0 z-50 bg-page/80 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
      />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          'fixed top-[16vh] left-[calc(var(--spacing-sidebar)_+_(100vw_-_var(--spacing-sidebar))_/_2)] z-50 w-[calc(100%-2rem)] max-w-[34rem] -translate-x-1/2 overflow-hidden rounded-card border border-line-strong/50 bg-surface text-ink outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-2',
          className,
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

// Bandeau d'en-tête : même traitement que l'encart « 128 contacts » des micro-communautés
function DialogHeader({ className, ...props }) {
  return <div data-slot="dialog-header" className={cn('bg-brand-soft px-card pt-card pb-5 text-brand-ink', className)} {...props} />
}

function DialogEyebrow({ className, ...props }) {
  return <p data-slot="dialog-eyebrow" className={cn('text-caption font-semibold', className)} {...props} />
}

function DialogTitle({ className, ...props }) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn('mt-1 font-display text-figure font-bold', className)}
      {...props}
    />
  )
}

function DialogDescription({ className, ...props }) {
  return <DialogPrimitive.Description data-slot="dialog-description" className={cn('text-caption', className)} {...props} />
}

function DialogBody({ className, ...props }) {
  return <div data-slot="dialog-body" className={cn('px-card py-5', className)} {...props} />
}

function DialogFooter({ className, ...props }) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn('flex items-center justify-between gap-3 border-t border-line bg-surface-subtle px-card py-4', className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogEyebrow,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
}
