import React, { useState, useEffect } from 'react';
import {
  X,
  Lock,
  Mail,
  User as UserIcon,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  AlertCircle,
  CheckCircle2,
  LogOut,
  Sliders,
  KeyRound,
} from 'lucide-react';
import { AuthStatus, SessionUser } from '../types';
import { bootstrapPreviewAdmin, loginWithCredentials, registerAccount } from '../lib/api';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: SessionUser | null;
  authStatus: AuthStatus;
  onLoginSuccess: (token: string, user: SessionUser) => void;
  onSignOut: () => void;
  onOpenStudio: () => void;
}

export default function AuthModal({
  isOpen,
  onClose,
  currentUser,
  authStatus,
  onLoginSuccess,
  onSignOut,
  onOpenStudio,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'setup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setInfo(null);
      if (mode === 'setup' && !authStatus.canBootstrap) {
        setMode('login');
      }
    }
  }, [isOpen, authStatus.canBootstrap, mode]);

  if (!isOpen) return null;

  const isAdmin = currentUser?.role === 'admin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await loginWithCredentials(email.trim(), password);
        onLoginSuccess(res.token, res.user);
        setPassword('');
        onClose();
      } else if (mode === 'register') {
        const res = await registerAccount(fullName.trim(), email.trim(), password);
        onLoginSuccess(res.token, res.user);
        setPassword('');
        onClose();
      } else {
        const res = await bootstrapPreviewAdmin(email.trim(), password);
        onLoginSuccess(res.token, res.user);
        setPassword('');
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="auth-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-[#011d3c]/65 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200 my-8">
        {/* Theme-Matched Header */}
        <div className="relative overflow-hidden flex items-center justify-between px-6 py-5 bg-[#011d3c] text-white border-b border-slate-800">
          <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:20px_20px]" />
          <div className="relative flex items-center gap-3 z-10">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#01b787]/20 text-[#01b787] border border-[#01b787]/30">
              {mode === 'setup' ? <KeyRound className="h-4 w-4" /> : <UserIcon className="h-4 w-4" />}
            </div>
            <div>
              <h3 className="font-display text-base font-bold leading-none text-white">
                {currentUser
                  ? 'My Account'
                  : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                  ? 'Create Account'
                  : 'First-Run Owner Setup'}
              </h3>
              <p className="text-[11px] text-slate-300 mt-1">
                {currentUser
                  ? 'Manage your active session'
                  : mode === 'setup'
                  ? 'Claim preview access before adding Cloudflare secrets'
                  : 'Sign in or register to continue'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="relative z-10 p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {currentUser ? (
            <div className="space-y-4">
              <div className="rounded-2xl p-4 border bg-slate-50 border-slate-200 space-y-2 text-xs">
                {currentUser.name && (
                  <p className="font-display font-bold text-[#011d3c] text-sm">{currentUser.name}</p>
                )}
                <p className="text-slate-600">
                  Email: <span className="font-semibold text-slate-900">{currentUser.email}</span>
                </p>
                <p className="text-slate-600">
                  Account Status:{' '}
                  <span className="font-bold text-[#01b787]">
                    {isAdmin ? 'Site Administrator' : 'Verified Member'}
                  </span>
                </p>
              </div>

              <div className="flex gap-2.5 pt-1">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenStudio();
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#01b787] hover:bg-emerald-600 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    <Sliders className="h-3.5 w-3.5" />
                    Customize Website
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    onClose();
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Mode switcher (Login / Register only) */}
              {mode !== 'setup' && (
                <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                      setInfo(null);
                    }}
                    className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      mode === 'login' ? 'bg-white text-[#011d3c] shadow-xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError(null);
                      setInfo(null);
                    }}
                    className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      mode === 'register' ? 'bg-white text-[#011d3c] shadow-xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Register
                  </button>
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {info && (
                <div className="flex items-start gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{info}</span>
                </div>
              )}

              {mode === 'setup' && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900 leading-relaxed">
                  No environment secrets (<code className="font-mono font-semibold">ADMIN_EMAIL</code> /{' '}
                  <code className="font-mono font-semibold">ADMIN_PASSWORD</code>) are detected in this preview yet.
                  Set an initial email and password to test the customization panel now. When deployed to Cloudflare with
                  Secrets configured, those Secrets automatically take over.
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 font-mono">
                      Full Name
                    </label>
                    <div className="relative">
                      <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        id="auth-fullname"
                        type="text"
                        autoComplete="name"
                        placeholder="Your full name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 font-mono">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      required
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 font-mono">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full text-sm pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  id="auth-submit-btn"
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#01b787] hover:bg-emerald-600 disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
                >
                  {mode === 'login' ? (
                    <LogIn className="h-4 w-4" />
                  ) : mode === 'register' ? (
                    <UserPlus className="h-4 w-4" />
                  ) : (
                    <KeyRound className="h-4 w-4" />
                  )}
                  {loading
                    ? 'Please wait...'
                    : mode === 'login'
                    ? 'Sign In'
                    : mode === 'register'
                    ? 'Register Account'
                    : 'Save Owner Credentials'}
                </button>
              </form>

              {/* Discreet first-run setup toggle when no env secrets or bootstrap admin exist */}
              {authStatus.canBootstrap && (
                <div className="pt-2 border-t border-slate-100 text-center">
                  {mode === 'setup' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setError(null);
                      }}
                      className="text-xs font-semibold text-slate-500 hover:text-[#011d3c] cursor-pointer"
                    >
                      Back to standard Login
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('setup');
                        setError(null);
                      }}
                      className="text-[11px] font-medium text-slate-400 hover:text-[#01b787] transition-colors cursor-pointer"
                    >
                      First-time workspace owner setup
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
