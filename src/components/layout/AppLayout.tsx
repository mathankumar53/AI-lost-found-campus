'use client';

import React, { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import Navbar from './Navbar';
import { ShieldAlert, Compass } from 'lucide-react';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const publicRoutes = ['/login', '/register', '/forgot-password'];
  const isPublicRoute = publicRoutes.includes(pathname);

  useEffect(() => {
    if (!loading) {
      if (!user && !isPublicRoute) {
        router.push('/login');
      } else if (user && isPublicRoute) {
        router.push('/');
      }
    }
  }, [user, loading, pathname, router, isPublicRoute]);

  // Loading skeleton screen
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground transition-colors relative overflow-hidden">
        {/* Animated background highlights */}
        <div className="absolute top-1/4 left-1/4 w-72 h-72 rounded-full bg-sky-500/10 blur-[80px] animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-72 h-72 rounded-full bg-teal-500/10 blur-[80px] animate-pulse"></div>
        
        <div className="flex flex-col items-center space-y-4">
          <div className="bg-primary-grad p-4 rounded-2xl text-white shadow-xl animate-bounce">
            <Compass className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold tracking-tight bg-primary-gradient bg-clip-text text-transparent animate-pulse">
            CampusFind AI
          </h2>
          <div className="w-48 h-1.5 bg-foreground/10 rounded-full overflow-hidden relative">
            <div className="absolute left-0 top-0 h-full bg-primary-grad w-1/3 rounded-full animate-[loading_1.5s_infinite_ease-in-out]"></div>
          </div>
        </div>

        <style jsx global>{`
          @keyframes loading {
            0% { left: -33%; width: 33%; }
            50% { left: 33%; width: 50%; }
            100% { left: 100%; width: 33%; }
          }
        `}</style>
      </div>
    );
  }

  // If loading is done, and user doesn't exist, we prevent flickering before redirect by rendering nothing or a small blocker
  if (!user && !isPublicRoute) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-2 p-6 glass-panel max-w-sm">
          <ShieldAlert className="w-8 h-8 text-red-500 mx-auto" />
          <h3 className="font-bold">Access Denied</h3>
          <p className="text-sm text-foreground/70">Please sign in to access CampusFind AI.</p>
        </div>
      </div>
    );
  }

  // For public routes (like Login/Register), we don't render standard Layout header/footer
  if (isPublicRoute) {
    return <>{children}</>;
  }

  // Standard Authed App Shell
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors">
      <Navbar />
      
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-8 md:px-8">
        {children}
      </main>

      <footer className="border-t border-glass-border py-6 text-center text-xs text-foreground/50 bg-background bg-opacity-20 backdrop-blur-sm mt-12">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            &copy; {new Date().getFullYear()} CampusFind AI Platform. All rights reserved.
          </div>
          <div className="flex gap-4">
            <a href="#" className="hover:text-primary transition-colors">Terms of Service</a>
            <span>&bull;</span>
            <a href="#" className="hover:text-primary transition-colors">Privacy Policy</a>
            <span>&bull;</span>
            <a href="#" className="hover:text-primary transition-colors">Support Desk</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
