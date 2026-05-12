import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, LogOut, Zap, Send, Activity, Bell, FileText, FileSearch, CheckCircle2 } from 'lucide-react';


const Navbar = ({ logout, userRole }) => {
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
    <nav className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
      <div className="w-full px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2 text-indigo-400 font-bold text-xl shrink-0">
          <Zap className="w-6 h-6 fill-indigo-400" />
          <span>FlowAuto</span>
        </div>

        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar mx-4">
          {navItems.map((item) => (
            <Link
              key={item.name + item.path}
              to={item.path}
              className={`flex items-center gap-2 text-[11px] font-medium transition-colors whitespace-nowrap px-2 py-1 rounded-lg ${
                location.pathname === item.path ? 'text-indigo-400 bg-indigo-400/5' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <item.icon className="w-3.5 h-3.5" />
              {item.name}
            </Link>
          ))}
        </div>

        <button
          onClick={logout}
          className="flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-red-400 transition-colors shrink-0"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
