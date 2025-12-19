import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Factory, AlertCircle, Book, CheckSquare, FileText, User, Menu, ChevronRight } from 'lucide-react';
import { useAuth, UserRole } from '../contexts/AuthContext';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { user, setUser } = useAuth();
  
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard (BI)' },
    { path: '/assets', icon: Factory, label: 'Ativos & FMEA' },
    { path: '/operational', icon: AlertCircle, label: 'Registro de Paradas' },
    { path: '/action-plans', icon: CheckSquare, label: 'Planos de Ação' },
    { path: '/library', icon: Book, label: 'Biblioteca Global' },
    { path: '/reports', icon: FileText, label: 'Relatórios' },
    { path: '/audit', icon: User, label: 'Auditoria' },
  ];

  return (
    <div className="flex h-screen bg-slate-50 font-sans">
      {/* Sidebar */}
      <div className="w-72 bg-slate-900 text-slate-300 flex flex-col shadow-xl z-10">
        <div className="p-8 pb-4">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-900/20">
              <Factory className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">RCM<span className="text-indigo-400">SYSTEM</span></h1>
              <p className="text-xs text-slate-500 font-medium">Gestão de Confiabilidade</p>
            </div>
          </div>
          
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4 px-2">Menu Principal</div>
        </div>
        
        <nav className="flex-1 px-4 space-y-1 overflow-y-auto custom-scrollbar">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`group flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 ${
                isActive(item.path) 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20 translate-x-1' 
                  : 'hover:bg-slate-800 hover:text-white hover:translate-x-1'
              }`}
            >
              <item.icon className={`w-5 h-5 transition-colors ${isActive(item.path) ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
              <span className="font-medium">{item.label}</span>
              {isActive(item.path) && <ChevronRight className="w-4 h-4 ml-auto opacity-50" />}
            </Link>
          ))}
        </nav>

        <div className="p-6 border-t border-slate-800 bg-slate-900/50">
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold shadow-md">
              {user?.role?.charAt(0) || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">Admin User</p>
              <div className="flex items-center gap-2 mt-1">
                <select 
                  className="bg-slate-800 text-xs text-slate-300 rounded border-none py-1 px-2 focus:ring-1 focus:ring-indigo-500 w-full cursor-pointer hover:bg-slate-700 transition-colors"
                  value={user?.role || 'VIEWER'}
                  onChange={(e) => setUser({ ...user!, role: e.target.value as any })}
                >
                  <option value="ADMIN">ADMIN</option>
                  <option value="ENGINEER">ENGINEER</option>
                  <option value="TECHNICIAN">TECHNICIAN</option>
                  <option value="VIEWER">VIEWER</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/50">
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-10">
          <div className="flex items-center gap-4 text-slate-500">
            <Menu className="w-5 h-5 lg:hidden cursor-pointer hover:text-slate-800" />
            <span className="text-sm font-medium">
              {navItems.find(i => isActive(i.path))?.label || 'Dashboard'}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="h-8 w-px bg-slate-200 mx-2"></div>
            <span className="text-sm text-slate-500">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-8">
          <div className="max-w-7xl mx-auto space-y-8 animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
