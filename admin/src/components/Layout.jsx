import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LayoutDashboard, Workflow, Key, Plug, ScrollText, Users as UsersIcon, Settings, LogOut, ChevronLeft, ChevronRight, Menu, Phone, Calendar, UserCheck, Clock, TrendingUp } from 'lucide-react';

const nav = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/performance', icon: TrendingUp, label: 'Performance' },
  { to: '/scheduling', icon: Clock, label: 'Scheduling' },
  { to: '/patients', icon: UserCheck, label: 'Patients' },
  { to: '/appointments', icon: Calendar, label: 'Appointments' },
  { to: '/workflows', icon: Workflow, label: 'Workflows' },
  { to: '/keys', icon: Key, label: 'API Keys' },
  { to: '/integrations', icon: Plug, label: 'Integrations' },
  { to: '/advancedmd', icon: Plug, label: 'AdvancedMD' },
  { to: '/voice', icon: Phone, label: 'Voice Settings' },
  { to: '/logs', icon: ScrollText, label: 'Logs' },
  { to: '/users', icon: UsersIcon, label: 'Users' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Layout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className={`${collapsed ? 'w-16' : 'w-60'} transition-all duration-200 glass border-r border-purple-500/10 flex flex-col`}>
        <div className="h-16 flex items-center px-4 border-b border-purple-500/10">
          {!collapsed && <span className="text-lg font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">CareAI</span>}
          <button onClick={() => setCollapsed(!collapsed)} className="ml-auto text-gray-400 hover:text-white p-1">
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>
        <nav className="flex-1 py-4 space-y-1 px-2">
          {nav.map(n => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'}
              className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${isActive ? 'bg-purple-500/15 text-purple-400 border border-purple-500/20' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
              <n.icon size={18} />
              {!collapsed && <span>{n.label}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-purple-500/10">
          <button onClick={() => { logout(); navigate('/'); }} className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-400 hover:text-red-400 w-full">
            <LogOut size={18} />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 glass border-b border-purple-500/10 flex items-center justify-between px-6">
          <h1 className="text-sm text-gray-400">Automation Platform</h1>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-xs font-bold">
              {user?.name?.[0] || 'A'}
            </div>
            {<span className="text-sm text-gray-300">{user?.name}</span>}
          </div>
        </header>
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
