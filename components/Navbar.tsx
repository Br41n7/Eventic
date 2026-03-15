
import React from 'react';
import { Search, Ticket, User, PlusCircle, LayoutGrid, ShieldCheck, LogOut } from 'lucide-react';
import { motion } from 'motion/react';
import { View, UserProfile } from '../types';
import { supabase } from '../services/supabase';

interface NavbarProps {
  currentView: View;
  setView: (view: View) => void;
  user: UserProfile | null;
}

const Navbar: React.FC<NavbarProps> = ({ currentView, setView, user }) => {
  const NavItem = ({ icon: Icon, label, view }: { icon: any, label: string, view: View }) => (
    <button
      onClick={() => setView(view)}
      className={`relative flex items-center space-x-2 px-6 py-2.5 rounded-full transition-all duration-500 group ${
        currentView === view 
          ? 'text-white' 
          : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50'
      }`}
    >
      {currentView === view && (
        <motion.div
          layoutId="nav-pill"
          className="absolute inset-0 bg-zinc-900 rounded-full shadow-lg shadow-zinc-900/20"
          transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
        />
      )}
      <Icon size={18} className="relative z-10" />
      <span className="relative z-10 font-semibold text-sm hidden sm:inline tracking-tight">{label}</span>
    </button>
  );

  const getDashboardView = (): View => {
    if (!user) return 'auth';
    if (user.role === 'super_admin') return 'admin-dashboard';
    if (user.role === 'seller') return 'seller-dashboard';
    return 'user-dashboard';
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.reload();
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 px-6 py-6 pointer-events-none">
      <div className="max-w-7xl mx-auto flex items-center justify-between pointer-events-auto bg-white/70 backdrop-blur-2xl border border-white/20 px-6 py-3 rounded-[2rem] shadow-[0_8px_32px_rgba(0,0,0,0.05)]">
        <div 
          className="flex items-center space-x-3 cursor-pointer group"
          onClick={() => setView('home')}
        >
          <div className="bg-zinc-900 text-white p-2.5 rounded-2xl group-hover:rotate-[15deg] transition-all duration-500 shadow-xl shadow-zinc-900/20">
            <Ticket size={22} />
          </div>
          <span className="text-2xl font-serif font-bold tracking-tighter text-zinc-900">Eventic</span>
        </div>

        <div className="flex items-center space-x-1">
          <NavItem icon={LayoutGrid} label="Explore" view="explore" />
          
          {user ? (
            <>
              {user.role === 'seller' && (
                <NavItem icon={PlusCircle} label="Host" view="create-event" />
              )}
              {user.role === 'super_admin' && (
                <NavItem icon={ShieldCheck} label="Admin" view="admin-dashboard" />
              )}
              <NavItem icon={User} label="Profile" view={getDashboardView()} />
              <button 
                onClick={handleLogout}
                className="ml-2 p-3 text-zinc-400 hover:text-rose-500 hover:bg-rose-50 rounded-2xl transition-all"
                title="Logout"
              >
                <LogOut size={20} />
              </button>
            </>
          ) : (
            <button
              onClick={() => setView('auth')}
              className="ml-4 bg-brand-500 text-white px-8 py-3 rounded-2xl font-bold hover:bg-brand-600 transition-all shadow-lg shadow-brand-500/20 active:scale-95"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
