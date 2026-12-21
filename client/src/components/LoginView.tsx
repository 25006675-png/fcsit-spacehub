import React, { useState } from 'react';
import { Building2, ShieldCheck, GraduationCap, UserCog, ArrowRight, ArrowLeft, AlertCircle, Lock, Mail } from 'lucide-react';
import { apiFetch, setToken } from '../api';
import type { User } from '../types';

interface Props {
  onSuccess: (user: User) => void;
  onBackToHome?: () => void;
}

const DEMO_ACCOUNTS = [
  {
    label: 'Student / Event Organizer',
    name: 'Choong Zhuo Lin (25006675/1)',
    email: '25006675@siswa.um.edu.my',
    password: 'password123',
    desc: 'Browse live calendar, upload Proposal PDFs, reserve Discussion Cubes, track status',
    icon: GraduationCap,
  },
  {
    label: 'Faculty Venue PIC',
    name: 'Puan Nurul Huda (General Office)',
    email: 'pic@um.edu.my',
    password: 'password123',
    desc: 'Review pending queue, inspect Proposal PDFs, approve/reject with remarks, declare blackouts',
    icon: ShieldCheck,
  },
  {
    label: 'System Administrator',
    name: 'Encik Mohd Faizal (FCSIT IT)',
    email: 'admin@um.edu.my',
    password: 'password123',
    desc: 'Manage venues, AV equipment inventory, user roles, blackout dates, and audit logs',
    icon: UserCog,
  },
];

export default function LoginView({ onSuccess, onBackToHome }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [matricId, setMatricId] = useState('');
  const [contact, setContact] = useState('');
  const [organization, setOrganization] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setToken(res.token);
        onSuccess(res.user);
      } else {
        const res = await apiFetch<{ token: string; user: User }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            full_name: fullName,
            um_email: email,
            matric_staff_id: matricId,
            password,
            contact_number: contact,
            organization,
          }),
        });
        setToken(res.token);
        onSuccess(res.user);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function quickLogin(demoEmail: string, demoPassword: string) {
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail, password: demoPassword }),
      });
      setToken(res.token);
      onSuccess(res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#f4f6f9]">
      {/* Left Institutional Panel */}
      <div className="lg:col-span-5 bg-[#0f2d5e] text-white p-8 lg:p-12 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3 mb-10">
            <div className="w-11 h-11 rounded-lg bg-[#c89b3c] text-[#091d3e] flex items-center justify-center font-bold">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight leading-tight">FCSIT SpaceHub</div>
              <div className="text-xs text-blue-200">Faculty of Computer Science &amp; IT, Universiti Malaya</div>
            </div>
          </div>

          <h1 className="text-3xl lg:text-4xl font-bold tracking-tight leading-tight mb-4">
            Centralized Facility Reservation for FSKTM Blocks A &amp; B
          </h1>
          <p className="text-blue-100/90 text-sm leading-relaxed max-w-md mb-8">
            Check real-time room occupancy across auditoriums, lecture halls, computer labs, and discussion cubes. Submit event proposals online with automated clash prevention and transparent administrative tracking.
          </p>

          <div className="space-y-3 border-t border-white/15 pt-6 text-sm text-blue-100">
            <div className="flex items-start gap-3">
              <span className="w-2 h-2 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
              <span>Live color-coded schedule for 13 FCSIT rooms (08:00 to 22:00)</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="w-2 h-2 rounded-full bg-amber-400 mt-1.5 shrink-0" />
              <span>Digital PDF proposal submission with 10 MB validation &amp; clash checks</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="w-2 h-2 rounded-full bg-sky-300 mt-1.5 shrink-0" />
              <span>Instant Discussion Cube reservations &amp; automated email status alerts</span>
            </div>
          </div>
        </div>

        <div className="pt-8 mt-8 border-t border-white/15 text-xs text-blue-200/80">
          Scope: FSKTM Block A &amp; Block B internal facilities only. Campus-wide venues (DTC, KPS) remain managed under UMPoint.
        </div>
      </div>

      {/* Right Auth + Quick Demo Panel */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-lg space-y-5">
          {onBackToHome && (
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0f2d5e] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to FCSIT SpaceHub Overview
            </button>
          )}
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {mode === 'login' ? 'Sign in with UM Account' : 'Create Student Account'}
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  {mode === 'login'
                    ? 'Use your @siswa.um.edu.my or @um.edu.my credentials'
                    : 'Register with your Universiti Malaya Siswamail address'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                }}
                className="text-sm font-semibold text-[#0f2d5e] hover:underline"
              >
                {mode === 'login' ? 'Register' : 'Back to Sign In'}
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Aiman Hakim"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2d5e]/30 focus:border-[#0f2d5e]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Matric Number</label>
                    <input
                      type="text"
                      required
                      value={matricId}
                      onChange={(e) => setMatricId(e.target.value)}
                      placeholder="e.g. 25006675/1"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2d5e]/30 focus:border-[#0f2d5e]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">UM Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@siswa.um.edu.my"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2d5e]/30 focus:border-[#0f2d5e]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2d5e]/30 focus:border-[#0f2d5e]"
                  />
                </div>
              </div>

              {mode === 'register' && (
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Number</label>
                    <input
                      type="text"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="012-3456789"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2d5e]/30 focus:border-[#0f2d5e]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Club / Society (Optional)</label>
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="e.g. PEKOM UM"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2d5e]/30 focus:border-[#0f2d5e]"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#0f2d5e] hover:bg-[#091d3e] text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <span>{loading ? 'Authenticating...' : mode === 'login' ? 'Sign In to SpaceHub' : 'Create Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Quick Role Switcher for Demo / Evaluation */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              One-Click Role Demo Access (Password: password123)
            </div>
            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={loading}
                    onClick={() => quickLogin(acc.email, acc.password)}
                    className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-[#0f2d5e] hover:bg-slate-50 transition-colors flex items-start gap-3 cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-lg bg-slate-100 text-[#0f2d5e] flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">{acc.label}</span>
                        <span className="text-xs font-mono text-slate-500 truncate">{acc.email}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">{acc.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
