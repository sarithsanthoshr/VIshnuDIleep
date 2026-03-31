'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthRoute = pathname === '/login' || pathname === '/register';

  if (isAuthRoute) {
    return <div className="min-h-screen dark-mesh flex flex-col items-center justify-center p-4">{children}</div>;
  }

  return (
    <div className="flex h-screen overflow-hidden dark-mesh">
      <Sidebar />
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <Navbar />
        <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-6 lg:p-8 relative z-10 w-full scroll-smooth">
          <div className="mx-auto max-w-[1920px] w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
