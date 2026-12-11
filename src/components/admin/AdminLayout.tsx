import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { FileStack, LogOut, Menu, Tags, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { ButtonLink, Logo } from '../ui'

const navItems = [
  { to: '/admin/resources', label: 'Resources', icon: FileStack },
  { to: '/admin/tags', label: 'Tags', icon: Tags },
  { to: '/admin/types', label: 'Resource Types', icon: Tags },
]

export function AdminLayout() {
  const { signOut } = useApp()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const logout = async () => { await signOut(); navigate('/admin/login') }
  const sidebar = <aside className={`admin-sidebar ${open ? 'is-open' : ''}`}>
    <div className="admin-sidebar-top"><Logo to="/admin/resources" /><button className="icon-button mobile-only" onClick={() => setOpen(false)} aria-label="Close navigation"><X size={18} /></button></div>
    <nav className="admin-nav" aria-label="Admin navigation">
      <span className="eyebrow nav-eyebrow">Manage</span>
      {navItems.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}><Icon size={16} strokeWidth={1.7} />{label}</NavLink>)}
    </nav>
    <div className="admin-sidebar-bottom">
      <Link to="/" className="sidebar-link" onClick={() => setOpen(false)}>View public library <span>↗</span></Link>
      <button className="sidebar-link" onClick={logout}><LogOut size={15} />Logout</button>
    </div>
  </aside>
  return <div className="admin-shell">
    <button className={`mobile-scrim ${open ? 'visible' : ''}`} onClick={() => setOpen(false)} aria-label="Close navigation" />
    {sidebar}
    <main className="admin-main">
      <div className="admin-mobile-bar"><button className="icon-button" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={19} /></button><Logo to="/admin/resources" /></div>
      <Outlet />
    </main>
  </div>
}
