'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { sendPasswordResetEmail } from '@/services/auth';
import { Mail, CheckCircle, RefreshCw, KeyRound, AlertCircle, ArrowLeft } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Please input your registered email address.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await sendPasswordResetEmail(email);
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to request password reset. Check the email provided.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 bg-background transition-colors relative overflow-hidden">
      {/* Animated background Blobs */}
      <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-sky-500/10 blur-[120px] animate-float-slow"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-teal-500/10 blur-[120px] animate-float-slow" style={{ animationDelay: '-3s' }}></div>

      <div className="w-full max-w-md glass-panel p-8 shadow-2xl relative z-10 border bg-opacity-60">
        <Link href="/login" className="inline-flex items-center gap-1 text-xs text-foreground/60 hover:text-primary transition-colors mb-6">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
        </Link>

        <div className="text-center mb-8">
          <div className="bg-primary-grad p-3.5 rounded-2xl text-white inline-flex items-center justify-center shadow-lg mb-3">
            <KeyRound className="w-6 h-6" />
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight">Reset Password</h2>
          <p className="text-sm text-foreground/60 mt-1.5">Enter email to recover your account</p>
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-500 rounded-lg text-xs flex items-center gap-2 mb-6">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div className="space-y-6 text-center">
            <div className="p-4 bg-green-500/10 border border-green-500/30 text-green-500 rounded-xl text-sm flex flex-col items-center gap-2">
              <CheckCircle className="w-10 h-10 mb-1" />
              <span className="font-bold">Reset Email Dispatched!</span>
              <p className="text-xs text-foreground/70 text-center leading-relaxed">
                If the email `{email}` is registered with CampusFind AI, you will receive an inbox link shortly.
              </p>
            </div>
            <Link
              href="/login"
              className="block w-full bg-primary-grad text-white font-bold py-3 px-4 rounded-lg hover:shadow-lg transition duration-200 text-center text-sm shadow-md"
            >
              Return to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                Campus Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 w-4.5 h-4.5 text-foreground/40" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@campusfind.edu"
                  className="w-full pl-10 glass-input text-sm"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary-grad text-white font-bold py-3 px-4 rounded-lg hover:shadow-lg transition duration-200 flex items-center justify-center gap-2 text-sm shadow-md mt-6"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                'Request Reset Link'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
