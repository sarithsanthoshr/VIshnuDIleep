'use client';

import React from 'react';
import { Bell, Search, LogOut, Menu, ChevronRight } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { useStore } from '@/store/useStore';

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();
  const { toggleSidebar } = useStore();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  const currentRouteName = pathname === '/' ? 'Dashboard' : pathname.replace('/', '').charAt(0).toUpperCase() + pathname.slice(2);

  return (
    <div className="px-4 md:px-6 pt-4 pb-2 sticky top-0 z-20">
      <header className="h-16 glass rounded-2xl shadow-lg flex items-center justify-between px-4 md:px-6">
        
        <div className="flex items-center gap-4">
          <button 
            onClick={toggleSidebar} 
            className="md:hidden p-2 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Breadcrumbs */}
          <div className="hidden sm:flex items-center text-sm font-bold text-muted-foreground/50 bg-black/20 border border-white/5 px-4 py-1.5 rounded-full shadow-inner">
             <button 
               onClick={() => router.push('/')} 
               className="hover:text-accent transition-colors"
               title="Return to Dashboard"
             >
               TradeJournal
             </button>
             <ChevronRight className="w-4 h-4 mx-2" />
             <span className="text-foreground/90">{currentRouteName}</span>
          </div>
        </div>

        <div className="hidden md:flex items-center bg-black/20 border border-white/5 rounded-full px-4 py-2 w-72 focus-within:bg-black/40 focus-within:border-accent/40 transition-all ml-auto mr-6">
          <Search className="h-4 w-4 text-muted-foreground mr-2" />
          <input 
            type="text" 
            placeholder="Search trades (e.g., AAPL)..." 
            value={useStore((state) => state.searchQuery)}
            onChange={(e) => useStore.getState().setSearchQuery(e.target.value)}
            className="bg-transparent border-none outline-none text-sm w-full text-foreground placeholder:text-muted-foreground focus:ring-0"
          />
        </div>
        
        <div className="flex items-center space-x-2 md:space-x-4 ml-auto md:ml-0">
          <button className="relative p-2 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-full transition-colors hidden sm:block">
            <Bell className="h-5 w-5" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-accent rounded-full border border-card shadow-[0_0_8px_rgba(0,180,216,0.6)]"></span>
          </button>
          <button 
            onClick={handleLogout}
            className="p-2 text-muted-foreground hover:text-danger hover:bg-danger/10 rounded-full transition-colors flex items-center group relative"
            title="Logout"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
     </header>
    </div>
  );
}
