import React, { useState } from 'react';
import { ArrowRight, ArrowLeft, AlertCircle, Lock, Mail, ChevronDown } from 'lucide-react';
import { apiFetch, setToken } from '../api';
import type { User } from '../types';

interface Props {
  onSuccess: (user: User) => void;
  onBackToHome?: () => void;
}

const DEMO_ROLES = [
  { label: 'Student', email: '25006675@siswa.um.edu.my' },
  { label: 'Venue PIC', email: 'pic@um.edu.my' },
  { label: 'SysAdmin', email: 'admin@um.edu.my' },
];

export default function LoginView({ onSuccess, onBackToHome }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showDemo, setShowDemo] = useState(false);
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

  async function quickLogin(demoEmail: string) {
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail, password: 'password123' }),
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
    <div className="min-h-screen grid lg:grid-cols-12 bg-tech-light">
      {/* Left Real FSKTM Panel */}
      <div className="hidden lg:flex lg:col-span-5 relative bg-tech-dark text-white p-10 flex-col justify-between overflow-hidden">
        <img
          src="/images/fsktm-building.jpg"
          alt="FSKTM Universiti Malaya"
          className="absolute inset-0 w-full h-full object-cover opacity-45"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(14,36,83,0.65) 0%, rgba(14,36,83,0.45) 45%, rgba(14,36,83,0.92) 100%)',
          }}
        />

        <div className="relative flex items-center gap-3">
          <img
            src="/images/um-logo-white.png"
            alt="Universiti Malaya"
            className="h-9 w-auto object-contain"
          />
          <div className="h-5 w-px bg-white/25" />
          <span className="text-base font-bold tracking-tight">SpaceHub</span>
        </div>

        <div className="relative">
          <h1 className="text-3xl font-bold tracking-tight leading-tight">
            FSKTM Blocks A &amp; B
          </h1>
          <p className="text-sm text-slate-200/80 mt-2">
            Faculty of Computer Science &amp; Information Technology, Universiti Malaya.
          </p>
        </div>
      </div>

      {/* Right Focused Sign-In Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md space-y-5">
          {onBackToHome && (
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
          )}

          <div className="bg-white border border-slate-200/90 rounded-xl p-7">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-950">
                {mode === 'login' ? 'Sign In' : 'Create Account'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                }}
                className="text-xs font-semibold text-slate-700 hover:text-slate-950 hover:underline cursor-pointer"
              >
                {mode === 'login' ? 'Register' : 'Sign In'}
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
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
                      placeholder="Aiman Hakim"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Matric ID</label>
                    <input
                      type="text"
                      required
                      value={matricId}
                      onChange={(e) => setMatricId(e.target.value)}
                      placeholder="25006675/1"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">UM Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@siswa.um.edu.my"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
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
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                  />
                </div>
              </div>

              {mode === 'register' && (
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                    <input
                      type="text"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="012-3456789"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Club (Optional)</label>
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="PEKOM UM"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-brand w-full py-2.5 px-4 text-sm font-semibold rounded-lg flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <span>{loading ? 'Signing in...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quiet Collapsible Demo Switcher */}
            <div className="mt-5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowDemo((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <span>Quick demo access</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showDemo ? 'rotate-180' : ''}`} />
              </button>

              {showDemo && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {DEMO_ROLES.map((r) => (
                    <button
                      key={r.email}
                      type="button"
                      disabled={loading}
                      onClick={() => quickLogin(r.email)}
                      className="py-2 px-2.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
