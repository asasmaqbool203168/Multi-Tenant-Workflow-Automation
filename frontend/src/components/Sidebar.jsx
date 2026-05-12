import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Users, LogOut, Zap, Send, Activity, 
  Bell, FileText, FileSearch, CheckCircle2, ChevronRight
} from 'lucide-react';

const Sidebar = ({ logout, userRole }) => {
  const location = useLocation();

  let navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  ];

  if (userRole === 'USER') {
    navItems = [
      ...navItems,
      { name: 'New Request', path: '/workflows?action=new', icon: Send },
      { name: 'My Requests', path: '/workflows?filter=all', icon: Activity },
      { name: 'Notifications', path: '/workflows?filter=completed', icon: Bell },
      { name: 'History', path: '/workflows?filter=completed', icon: FileText },
    ];
  } else if (userRole === 'MANAGER' || userRole === 'ADMIN') {
    navItems = [
      ...navItems,
      { name: 'Review Queue', path: '/workflows?filter=all', icon: FileSearch },
      { name: 'Approvals', path: '/workflows?filter=pending', icon: CheckCircle2 },
      { name: 'Assignments', path: '/workflows?filter=all', icon: Users },
      { name: 'AI Insights', path: '/workflows?filter=ai', icon: Zap },
    ];
  }

  if (userRole === 'ADMIN') {
    navItems.push({ name: 'User Management', path: '/users', icon: Users });
  }

  return (
    <aside className="w-64 h-screen bg-[#0f172a] border-r border-slate-800 flex flex-col sticky top-0 shrink-0">
      <div className="p-6 flex items-center gap-3 text-indigo-400 font-bold text-2xl border-b border-slate-800/50 mb-6">
        <Zap className="w-8 h-8 fill-indigo-400" />
        <span>FlowAuto</span>
      </div>

      <div className="flex-1 px-4 space-y-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path && (!item.path.includes('?') || location.search === item.path.split('?')[1]);
          return (
            <Link
              key={item.name + item.path}
              to={item.path}
              className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all group ${
                isActive 
                  ? 'bg-indigo-500/10 text-indigo-400 shadow-[inset_0_0_20px_rgba(99,102,241,0.05)]' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <item.icon className={`w-5 h-5 ${isActive ? 'text-indigo-400' : 'text-slate-500 group-hover:text-indigo-300'}`} />
                <span className="font-medium text-sm">{item.name}</span>
              </div>
              {isActive && <ChevronRight className="w-4 h-4" />}
            </Link>
          );
        })}
      </div>

      <div className="p-4 border-t border-slate-800/50 bg-slate-900/20">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all group font-medium"
        >
          <LogOut className="w-5 h-5 group-hover:rotate-12 transition-transform" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
