import { NavigationMenu as NavigationMenuPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

// Base : Navigation Menu de shadcn/ui (Radix), passé en vertical pour la barre latérale.
// Supprimé : trigger à chevron, viewport flottant, indicateur, fonds bg-accent.

function NavigationMenu({ className, ...props }) {
  return (
    <NavigationMenuPrimitive.Root
      data-slot="navigation-menu"
      orientation="vertical"
      className={cn('w-full', className)}
      {...props}
    />
  )
}

function NavigationMenuList({ className, ...props }) {
  return (
    <NavigationMenuPrimitive.List
      data-slot="navigation-menu-list"
      className={cn('m-0 flex list-none flex-col gap-1 p-0', className)}
      {...props}
    />
  )
}

const NavigationMenuItem = NavigationMenuPrimitive.Item

function NavigationMenuLink({ className, ...props }) {
  return (
    <NavigationMenuPrimitive.Link
      data-slot="navigation-menu-link"
      className={cn(
        'flex items-center gap-3 rounded-control px-2.5 py-2.5 text-body leading-tight text-sidebar-text transition-colors outline-none hover:bg-navy-soft/60 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-bright data-[active]:bg-navy-soft data-[active]:font-semibold data-[active]:text-white',
        className,
      )}
      {...props}
    />
  )
}

export { NavigationMenu, NavigationMenuList, NavigationMenuItem, NavigationMenuLink }
