'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from '@/services/auth';
import { LogIn, Shield, User, GraduationCap, Mail, Lock, AlertCircle, RefreshCw } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await signIn(email, password);
      router.push('/');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Failed to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (roleEmail: string) => {
    setEmail(roleEmail);
    setPassword('password123'); // Preset password for local testing
    setError('');
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 bg-background transition-colors relative overflow-hidden">
      {/* Animated Gradient Background Blobs */}
      <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-sky-500/10 dark:bg-sky-500/5 blur-[120px] animate-float-slow"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-teal-500/10 dark:bg-teal-500/5 blur-[120px] animate-float-slow" style={{ animationDelay: '-3s' }}></div>

      {/* Main Glassmorphism Card Container */}
      <div className="w-full max-w-md glass-panel p-8 shadow-2xl relative z-10 border bg-opacity-60">
        <div className="text-center mb-8">
          <div className="bg-primary-grad p-3.5 rounded-2xl text-white inline-flex items-center justify-center shadow-lg mb-3">
            <LogIn className="w-6 h-6" />
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight">CampusFind AI</h2>
          <p className="text-sm text-foreground/60 mt-1.5">Intelligent Lost & Found Platform</p>
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-500 rounded-lg text-xs flex items-center gap-2 mb-6">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
              Campus Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 w-4.5 h-4.5 text-foreground/40" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="username@campusfind.edu"
                className="w-full pl-10 glass-input text-sm"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75">
                Password
              </label>
              <Link href="/forgot-password" className="text-xs text-primary hover:underline">
                Forgot?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 w-4.5 h-4.5 text-foreground/40" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 glass-input text-sm"
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center text-xs text-foreground/70 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-glass-border bg-transparent text-primary focus:ring-primary mr-2"
              />
              Remember me
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary-grad text-white font-bold py-3 px-4 rounded-lg hover:shadow-lg transition duration-200 flex items-center justify-center gap-2 text-sm shadow-md"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <LogIn className="w-4 h-4" /> Sign In
              </>
            )}
          </button>
        </form>

        {/* Social Logins Placeholder */}
        <div className="mt-8 text-center">
          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-glass-border"></div>
            </div>
            <span className="relative px-3 bg-background text-[10px] text-foreground/50 uppercase tracking-widest transition-colors">
              Or Connect With
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => alert('Campus Single Sign-On integration configured.')}
              className="py-2.5 px-4 glass-card border hover:bg-foreground/5 transition text-xs font-semibold flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.24 10.285V13.4h6.887C18.2 15.614 15.645 18 12.24 18c-3.86 0-7-3.14-7-7s3.14-7 7-7c1.7 0 3.3.6 4.5 1.7l2.42-2.42C17.29 1.58 14.88 1 12.24 1 6.58 1 2 5.58 2 11.24s4.58 10.24 10.24 10.24c5.79 0 10.24-4.07 10.24-10.24 0-.69-.08-1.36-.22-1.95H12.24z"/>
              </svg>
              Google Workspace
            </button>
            <button
              onClick={() => alert('Azure Active Directory SSO integration configured.')}
              className="py-2.5 px-4 glass-card border hover:bg-foreground/5 transition text-xs font-semibold flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" viewBox="0 0 23 23" fill="currentColor">
                <rect x="0" y="0" width="11" height="11" fill="#f25022"/>
                <rect x="12" y="0" width="11" height="11" fill="#7fba00"/>
                <rect x="0" y="12" width="11" height="11" fill="#00a4ef"/>
                <rect x="12" y="12" width="11" height="11" fill="#ffb900"/>
              </svg>
              Microsoft 365
            </button>
          </div>
        </div>

        {/* Sign Up Link */}
        <div className="mt-8 text-center text-xs text-foreground/70 border-t border-glass-border pt-4">
          Don't have an account?{' '}
          <Link href="/register" className="text-primary font-semibold hover:underline">
            Register here
          </Link>
        </div>
      </div>

      {/* QUICK TESTING ACCESS PANEL */}
      <div className="mt-8 w-full max-w-md glass-panel p-4 border border-primary/20 bg-primary/5 relative z-10">
        <h4 className="text-xs font-bold uppercase tracking-wider text-primary mb-2 text-center flex items-center justify-center gap-1.5">
          <Shield className="w-3.5 h-3.5" /> Rapid Testing Accounts
        </h4>
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => handleQuickFill('alex@campusfind.edu')}
            className="p-2 rounded-lg bg-background/50 hover:bg-background border border-glass-border transition text-center flex flex-col items-center justify-center"
          >
            <GraduationCap className="w-4 h-4 text-sky-400 mb-1" />
            <span className="text-[10px] font-bold">Student</span>
            <span className="text-[9px] text-foreground/50">Alex Mercer</span>
          </button>
          <button
            onClick={() => handleQuickFill('evelyn@campusfind.edu')}
            className="p-2 rounded-lg bg-background/50 hover:bg-background border border-glass-border transition text-center flex flex-col items-center justify-center"
          >
            <User className="w-4 h-4 text-teal-400 mb-1" />
            <span className="text-[10px] font-bold">Faculty</span>
            <span className="text-[9px] text-foreground/50">Dr. Evelyn</span>
          </button>
          <button
            onClick={() => handleQuickFill('admin@campusfind.edu')}
            className="p-2 rounded-lg bg-background/50 hover:bg-background border border-glass-border transition text-center flex flex-col items-center justify-center"
          >
            <Shield className="w-4 h-4 text-purple-400 mb-1" />
            <span className="text-[10px] font-bold">Admin</span>
            <span className="text-[9px] text-foreground/50">Dean Sarah</span>
          </button>
        </div>
        <p className="text-[9px] text-foreground/50 mt-2 text-center">
          * Auto-fills email. Click "Sign In" with password auto-filled.
        </p>
      </div>
    </div>
  );
}
