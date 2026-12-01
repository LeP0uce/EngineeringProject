import { NavLink } from 'react-router'
import { Blend, LayoutDashboard, Link2, Tag, Upload, Users } from 'lucide-react'
import { currentUser } from '../data/mock.js'

const NAV_ITEMS = [
  { to: '/', label: ['Tableau de bord'], icon: LayoutDashboard },
  { to: '/import', label: ['Import'], icon: Upload },
  { to: '/contacts', label: ['Contacts'], icon: Users },
  { to: '/tagging', label: ['Tagging IA'], icon: Tag },
  { to: '/communautes', label: ['Micro-', 'communautés'], icon: Blend },
  { to: '/integrations', label: ['Intégrations & API'], icon: Link2 },
]

export default function Sidebar() {
  return (
    <aside className="sticky top-0 flex h-screen w-[202px] shrink-0 flex-col bg-navy px-3.5 text-slate-300">
      <div className="flex items-center gap-2.5 px-2 pt-6 pb-7">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#4f6bed] text-sm font-bold text-white">
          R
        </span>
        <span className="font-display text-lg font-bold text-white">Referow</span>
      </div>

      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm leading-tight transition-colors ${
                isActive
                  ? 'bg-navy-soft font-semibold text-white'
                  : 'text-slate-300 hover:bg-navy-soft/60 hover:text-white'
              }`
            }
          >
            <Icon size={17} strokeWidth={1.75} className="shrink-0" />
            <span>
              {label.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </span>
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto flex items-center gap-2.5 border-t border-white/10 px-2 py-4">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-700 text-[11px] font-semibold text-white">
          {currentUser.initials}
        </span>
        <div className="leading-tight">
          <div className="text-[13px] font-semibold text-white">{currentUser.name}</div>
          <div className="text-xs text-slate-400">{currentUser.company}</div>
        </div>
      </div>
    </aside>
  )
}
