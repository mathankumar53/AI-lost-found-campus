'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, Notification } from '../types';
import { subscribeToAuth, signOut as authSignOut } from '../services/auth';
import { getNotifications, markAllNotificationsRead, deleteNotification as dbDeleteNotification } from '../services/db';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  darkMode: boolean;
  toggleDarkMode: () => void;
  notifications: Notification[];
  unreadCount: number;
  refreshNotifications: () => Promise<void>;
  markNotificationsAsRead: () => Promise<void>;
  removeNotification: (id: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(true); // Default to Dark Mode for premium aesthetics
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Listen to Auth State changes
  useEffect(() => {
    const unsub = subscribeToAuth((profile) => {
      setUser(profile);
      setLoading(false);
      
      // Override default dark mode preference from user settings if available
      if (profile?.settings) {
        setDarkMode(profile.settings.darkMode);
      }
    });

    return () => unsub();
  }, []);

  // Sync Dark Mode with DOM
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const root = window.document.documentElement;
      if (darkMode) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
  }, [darkMode]);

  // Fetch notifications periodically or on auth changes
  const refreshNotifications = async () => {
    if (user) {
      const list = await getNotifications(user.uid);
      setNotifications(list);
    } else {
      setNotifications([]);
    }
  };

  useEffect(() => {
    refreshNotifications();
    let interval: NodeJS.Timeout;
    if (user) {
      interval = setInterval(refreshNotifications, 10000); // Poll every 10 seconds for simulated real-time feel
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [user]);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    // Persist local selection
    if (user) {
      setUser({
        ...user,
        settings: {
          ...user.settings,
          darkMode: !darkMode
        }
      });
      const rawUsers = localStorage.getItem('campusfind_users');
      if (rawUsers) {
        const list = JSON.parse(rawUsers) as UserProfile[];
        const idx = list.findIndex(u => u.uid === user.uid);
        if (idx >= 0) {
          list[idx].settings.darkMode = !darkMode;
          localStorage.setItem('campusfind_users', JSON.stringify(list));
        }
      }
    }
  };

  const markNotificationsAsRead = async () => {
    if (user) {
      await markAllNotificationsRead(user.uid);
      await refreshNotifications();
    }
  };

  const removeNotification = async (id: string) => {
    await dbDeleteNotification(id);
    await refreshNotifications();
  };

  const logout = async () => {
    await authSignOut();
    setUser(null);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        darkMode,
        toggleDarkMode,
        notifications,
        unreadCount,
        refreshNotifications,
        markNotificationsAsRead,
        removeNotification,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
export default useAuth;
