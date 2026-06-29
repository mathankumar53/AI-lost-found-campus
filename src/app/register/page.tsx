'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signUp } from '@/services/auth';
import { UserPlus, User, GraduationCap, Mail, Lock, ShieldAlert, AlertCircle, RefreshCw } from 'lucide-react';
import { UserRole } from '@/types';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [department, setDepartment] = useState('Computer Science');
  const [studentId, setStudentId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password || !studentId) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await signUp(email, password, name, role, department, studentId);
      router.push('/');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const departments = [
    'Computer Science',
    'Physics & Astronomy',
    'Mechanical Engineering',
    'Business School',
    'Mathematics',
    'Chemistry & Biochemistry',
    'Humanities & Arts',
    'Office Administration',
    'Student Affairs'
  ];

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 bg-background transition-colors relative overflow-hidden">
      {/* Animated Background Highlights */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-sky-500/10 blur-[120px] animate-float-slow"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-teal-500/10 blur-[120px] animate-float-slow" style={{ animationDelay: '-3s' }}></div>

      <div className="w-full max-w-lg glass-panel p-8 shadow-2xl relative z-10 border bg-opacity-60">
        <div className="text-center mb-8">
          <div className="bg-primary-grad p-3.5 rounded-2xl text-white inline-flex items-center justify-center shadow-lg mb-3">
            <UserPlus className="w-6 h-6" />
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight">Create Account</h2>
          <p className="text-sm text-foreground/60 mt-1.5">Join CampusFind AI Recovery Network</p>
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-500 rounded-lg text-xs flex items-center gap-2 mb-6">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Role Tab Selector */}
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`p-3 rounded-lg border flex flex-col items-center justify-center transition-all ${
                role === 'student'
                  ? 'bg-primary/10 border-primary text-primary shadow-sm'
                  : 'bg-transparent border-glass-border hover:bg-foreground/5'
              }`}
            >
              <GraduationCap className="w-5 h-5 mb-1" />
              <span className="text-xs font-bold">Student</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('faculty')}
              className={`p-3 rounded-lg border flex flex-col items-center justify-center transition-all ${
                role === 'faculty'
                  ? 'bg-primary/10 border-primary text-primary shadow-sm'
                  : 'bg-transparent border-glass-border hover:bg-foreground/5'
              }`}
            >
              <User className="w-5 h-5 mb-1" />
              <span className="text-xs font-bold">Faculty / Staff</span>
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-3 w-4.5 h-4.5 text-foreground/40" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Mercer"
                className="w-full pl-10 glass-input text-sm"
                required
              />
            </div>
          </div>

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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                {role === 'student' ? 'Student ID' : 'Employee ID'}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder={role === 'student' ? 'CS-2026-9812' : 'FAC-7412'}
                  className="w-full glass-input text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full glass-input text-sm bg-background dark:bg-slate-900 border-glass-border focus:border-primary text-foreground"
              >
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
              Create Password
            </label>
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

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary-grad text-white font-bold py-3 px-4 rounded-lg hover:shadow-lg transition duration-200 flex items-center justify-center gap-2 text-sm shadow-md mt-6"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <UserPlus className="w-4 h-4" /> Register Account
              </>
            )}
          </button>
        </form>

        <div className="mt-8 text-center text-xs text-foreground/70 border-t border-glass-border pt-4">
          Already registered?{' '}
          <Link href="/login" className="text-primary font-semibold hover:underline">
            Login here
          </Link>
        </div>
      </div>
    </div>
  );
}
