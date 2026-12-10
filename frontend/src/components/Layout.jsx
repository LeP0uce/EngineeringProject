import { Outlet } from 'react-router'
import Sidebar from './Sidebar.jsx'

export default function Layout() {
  return (
    <div className="flex min-h-screen bg-page font-sans text-ink">
      <Sidebar />
      <main className="min-w-0 flex-1 px-page pt-8 pb-12">
        <Outlet />
      </main>
    </div>
  )
}
