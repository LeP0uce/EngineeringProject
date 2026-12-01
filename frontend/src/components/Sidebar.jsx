import { Link, useLocation } from 'react-router'
import { Blend, LayoutDashboard, Link2, Tag, Upload, Users } from 'lucide-react'
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from '@/components/ui/navigation-menu'
import { currentUser } from '@/data/mock.js'

const NAV_ITEMS = [
  { to: '/', label: ['Tableau de bord'], icon: LayoutDashboard },
  { to: '/import', label: ['Import'], icon: Upload },
  { to: '/contacts', label: ['Contacts'], icon: Users },
  { to: '/tagging', label: ['Tagging IA'], icon: Tag },
  { to: '/communautes', label: ['Micro-', 'communautés'], icon: Blend },
  { to: '/integrations', label: ['Intégrations & API'], icon: Link2 },
]

export default function Sidebar() {
  const { pathname } = useLocation()

  return (
    <aside className="sticky top-0 flex h-screen w-sidebar shrink-0 flex-col bg-navy px-3.5 text-sidebar-text">
      <div className="flex items-center gap-2.5 px-2 pt-6 pb-7">
        <span className="flex size-7 items-center justify-center rounded-tag bg-brand-bright text-body font-bold text-white">
          R
        </span>
        <span className="font-display text-logo font-bold text-white">Referow</span>
      </div>

      <NavigationMenu aria-label="Navigation principale">
        <NavigationMenuList>
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavigationMenuItem key={to}>
              <NavigationMenuLink asChild active={to === '/' ? pathname === '/' : pathname.startsWith(to)}>
                <Link to={to}>
                  <Icon size={17} strokeWidth={1.75} className="shrink-0" />
                  <span>
                    {label.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </span>
                </Link>
              </NavigationMenuLink>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
      </NavigationMenu>

      <div className="mt-auto flex items-center gap-2.5 border-t border-white/10 px-2 py-4">
        <span className="flex size-7 items-center justify-center rounded-full bg-sidebar-avatar text-micro font-semibold text-white">
          {currentUser.initials}
        </span>
        <div className="leading-tight">
          <div className="text-caption font-semibold text-white">{currentUser.name}</div>
          <div className="text-micro text-sidebar-muted">{currentUser.company}</div>
        </div>
      </div>
    </aside>
  )
}
