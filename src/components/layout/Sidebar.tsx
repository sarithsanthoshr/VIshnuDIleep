import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { Home, BookOpen, BarChart2, Calendar, LayoutTemplate, Calculator, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, setSidebarOpen } = useStore();

  const links = [
    { href: '/', label: 'Dashboard', icon: Home },
    { href: '/journal', label: 'Journal', icon: BookOpen },
    { href: '/reports', label: 'Reports', icon: BarChart2 },
    { href: '/calendar', label: 'Calendar', icon: Calendar },
    { href: '/strategy', label: 'Strategy', icon: LayoutTemplate },
    { href: '/calculator', label: 'Calculator', icon: Calculator },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Content */}
      <aside
        className={cn(
          "fixed top-2 left-2 bottom-2 z-50 w-[260px] glass rounded-2xl transition-transform duration-300 md:relative md:translate-x-0 flex flex-col shrink-0 overflow-hidden shadow-2xl shadow-black/50 md:ml-2 md:my-2",
          sidebarOpen ? "translate-x-0" : "-translate-x-[120%]"
        )}
      >
        <div className="p-6 pb-2 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/30 flex items-center justify-center text-accent font-bold shrink-0">
            TJ
          </div>
          <span className="text-xl font-bold tracking-tight text-foreground/90">TradeJournal</span>
          {/* Mobile close button */}
          <button 
            className="md:hidden ml-auto p-2 text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-6 flex-1 flex flex-col gap-2">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href || (link.href !== '/' && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                  isActive
                    ? "bg-accent/10 text-accent"
                    : "text-muted-foreground hover:text-foreground hover:bg-border/30"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "text-accent" : "text-muted-foreground")} />
                {link.label}
              </Link>
            )
          })}
        </div>

        <div className="p-6 mt-auto border-t border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-border/50" />
            <div className="flex flex-col">
              <span className="text-sm font-medium">User Account</span>
              <span className="text-xs text-muted-foreground">Pro Plan</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
