'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import {
  Bell,
  Sun,
  Moon,
  Menu,
  X,
  User,
  LogOut,
  Search,
  PlusCircle,
  Camera,
  QrCode,
  Shield,
  History,
  CheckCheck,
  Trash2
} from 'lucide-react';

export default function Navbar() {
  const {
    user,
    darkMode,
    toggleDarkMode,
    notifications,
    unreadCount,
    markNotificationsAsRead,
    removeNotification,
    logout
  } = useAuth();

  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close menus when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile menu on path changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const navLinks = [
    { name: 'Dashboard', href: '/' },
    { name: 'Catalog', href: '/items' },
    { name: 'Report Lost', href: '/report-lost' },
    { name: 'Report Found', href: '/report-found' }
  ];

  if (!user) return null; // Hide navbar if user is not authenticated

  return (
    <nav className="glass-panel sticky top-0 z-50 rounded-none border-t-0 border-x-0 border-b bg-opacity-70 dark:bg-opacity-70 px-4 py-3 md:px-8">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center space-x-2">
          <div className="bg-primary-grad p-2 rounded-lg text-white font-bold tracking-wider flex items-center justify-center shadow-md animate-pulse-slow">
            <Search className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-xl tracking-tight bg-primary-gradient bg-clip-text text-transparent dark:from-sky-400 dark:to-teal-300">
            CampusFind <span className="font-light text-foreground">AI</span>
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <div className="hidden md:flex items-center space-x-6">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.name}
                href={link.href}
                className={`font-medium transition-colors duration-200 text-sm py-1 px-3 rounded-full ${
                  isActive
                    ? 'bg-primary-grad text-white shadow-sm'
                    : 'text-foreground/75 hover:text-foreground hover:bg-foreground/5'
                }`}
              >
                {link.name}
              </Link>
            );
          })}
          
          {user.role === 'admin' && (
            <Link
              href="/admin"
              className={`font-medium transition-colors duration-200 text-sm py-1 px-3 rounded-full flex items-center gap-1 ${
                pathname === '/admin'
                  ? 'bg-red-500 text-white shadow-sm'
                  : 'text-red-500/80 hover:text-red-500 hover:bg-red-500/10'
              }`}
            >
              <Shield className="w-4 h-4" /> Admin
            </Link>
          )}
        </div>

        {/* Right side controls */}
        <div className="flex items-center space-x-4">
          {/* Dark Mode Toggle */}
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-full hover:bg-foreground/5 text-foreground/80 transition-colors"
            title="Toggle theme"
          >
            {darkMode ? <Sun className="w-5 h-5 text-yellow-400" /> : <Moon className="w-5 h-5" />}
          </button>

          {/* Notifications Center */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => {
                setNotifOpen(!notifOpen);
                setProfileOpen(false);
              }}
              className="p-2 rounded-full hover:bg-foreground/5 text-foreground/80 transition-colors relative"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold border border-background">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown */}
            {notifOpen && (
              <div className="absolute right-0 mt-3 w-80 glass-card p-4 shadow-xl border overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="flex items-center justify-between border-b pb-2 mb-2">
                  <h4 className="font-bold text-sm">Notifications</h4>
                  {unreadCount > 0 && (
                    <button
                      onClick={markNotificationsAsRead}
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      <CheckCheck className="w-3.5 h-3.5" /> Read all
                    </button>
                  )}
                </div>

                <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1">
                  {notifications.length === 0 ? (
                    <div className="text-center py-6 text-foreground/50 text-xs">
                      No notifications yet
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        className={`p-2.5 rounded-lg text-xs relative group transition-colors ${
                          notif.read ? 'bg-foreground/[0.02]' : 'bg-primary/10 border-l-4 border-primary'
                        }`}
                      >
                        <div className="font-bold text-foreground/90 mb-0.5">{notif.title}</div>
                        <div className="text-foreground/75 leading-relaxed mb-1">{notif.message}</div>
                        <div className="flex justify-between items-center text-[10px] text-foreground/50">
                          <span>{new Date(notif.createdAt).toLocaleDateString()}</span>
                          <button
                            onClick={() => removeNotification(notif.id)}
                            className="text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => {
                setProfileOpen(!profileOpen);
                setNotifOpen(false);
              }}
              className="flex items-center space-x-2 p-1 rounded-full hover:bg-foreground/5 transition-colors"
            >
              {user.profilePicture ? (
                <img
                  src={user.profilePicture}
                  alt={user.name}
                  className="w-8 h-8 rounded-full object-cover border border-primary/50"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-primary-grad text-white font-bold flex items-center justify-center text-sm">
                  {user.name.charAt(0)}
                </div>
              )}
            </button>

            {/* Profile Dropdown Options */}
            {profileOpen && (
              <div className="absolute right-0 mt-3 w-56 glass-card p-2 shadow-xl border animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="px-3 py-2 border-b mb-1">
                  <div className="font-bold text-sm truncate">{user.name}</div>
                  <div className="text-xs text-foreground/60 truncate capitalize">{user.role} | {user.department || 'Student'}</div>
                </div>

                <Link
                  href="/profile"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center space-x-2 p-2 rounded-md text-sm text-foreground/80 hover:bg-foreground/5 hover:text-foreground transition-colors"
                >
                  <User className="w-4 h-4" />
                  <span>My Profile</span>
                </Link>

                <Link
                  href="/profile?tab=history"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center space-x-2 p-2 rounded-md text-sm text-foreground/80 hover:bg-foreground/5 hover:text-foreground transition-colors"
                >
                  <History className="w-4 h-4" />
                  <span>Activity History</span>
                </Link>

                <button
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center space-x-2 p-2 rounded-md text-sm text-red-500 hover:bg-red-500/10 transition-colors text-left"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-full hover:bg-foreground/5 text-foreground/80 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden mt-4 pt-3 border-t space-y-2 animate-in slide-in-from-top-4 duration-300">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.name}
                href={link.href}
                className={`block font-medium py-2 px-4 rounded-lg text-sm ${
                  isActive ? 'bg-primary-grad text-white shadow-sm' : 'text-foreground/80 hover:bg-foreground/5'
                }`}
              >
                {link.name}
              </Link>
            );
          })}
          
          {user.role === 'admin' && (
            <Link
              href="/admin"
              className={`block font-medium py-2 px-4 rounded-lg text-sm text-red-500 ${
                pathname === '/admin' ? 'bg-red-500/20' : 'hover:bg-red-500/10'
              }`}
            >
              Admin Dashboard
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
