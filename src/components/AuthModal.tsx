import { useState } from 'react';
import { X, Eye, EyeOff, ChevronDown, ShieldCheck } from 'lucide-react';
import { EthiopiaFlag, ZplayLogo } from './ZplayLogo';
import { validateEthiopianPhone } from '../utils/betting';
import { apiRequest, setSessionToken, type PublicUser } from '../lib/api';

interface AuthModalProps {
  mode: 'login' | 'register';
  onSwitchMode: (mode: 'login' | 'register') => void;
  onClose: () => void;
  onAuthenticated: (user: PublicUser) => void;
  onNotify: (msg: string) => void;
}

const COUNTRIES = ['Ethiopia', 'Kenya', 'Tanzania', 'Uganda', 'Rwanda', 'Other'];

export function AuthModal({
  mode,
  onSwitchMode,
  onClose,
  onAuthenticated,
  onNotify,
}: AuthModalProps) {
  const [identifier, setIdentifier] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('Ethiopia');
  const [currency, setCurrency] = useState('ETB');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotTarget, setForgotTarget] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!forgotTarget.trim()) {
      setFormError('Enter your registered phone number or email address.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<{ ok: boolean; message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: { identifier: forgotTarget.trim() },
      });
      onNotify(res.message);
      setForgotOpen(false);
      setForgotTarget('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to process recovery request.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (mode === 'login') {
      if (!identifier.trim() || !password) {
        setFormError('Enter your phone number/username and password.');
        return;
      }
      setBusy(true);
      try {
        const res = await apiRequest<{ token: string; user: PublicUser }>('/api/auth/login', {
          method: 'POST',
          body: { identifier: identifier.trim(), password, rememberMe },
        });
        setSessionToken(res.token);
        onAuthenticated(res.user);
      } catch (err) {
        setFormError(err instanceof Error ? err.message : 'Sign-in failed.');
      } finally {
        setBusy(false);
      }
      return;
    }

    // Registration validation
    if (fullName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (username.trim().length < 3) {
      setFormError('Username must be at least 3 characters.');
      return;
    }
    if (!email.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }
    const pErr = validateEthiopianPhone(phone);
    if (pErr) {
      setFormError(pErr);
      return;
    }
    if (password.length < 8) {
      setFormError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setFormError('Please confirm that you are 21+ years old and accept the terms.');
      return;
    }

    setBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: PublicUser }>('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: fullName.trim(),
          username: username.trim(),
          email: email.trim(),
          phone: phone.trim(),
          country,
          currency,
          password,
          confirmPassword,
          acceptedTerms,
        },
      });
      setSessionToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'login' ? 'Login' : 'Registration'}
      className="fixed inset-0 z-50 bg-[#0d1420] sm:bg-black/75 sm:backdrop-blur-sm flex items-stretch sm:items-center justify-center sm:p-4 overflow-y-auto"
    >
      <div className="w-full sm:max-w-md bg-[#111926] sm:rounded-2xl sm:border sm:border-[#243447] flex flex-col min-h-screen sm:min-h-0 sm:max-h-[92vh] shadow-2xl overflow-hidden">
        {/* Top Modal Header */}
        <div className="h-14 px-4 sm:px-5 bg-[#192332] border-b border-[#263549] flex items-center justify-between shrink-0">
          <h2 className="text-sm font-extrabold text-slate-100 uppercase tracking-wider">
            {forgotOpen ? 'Password Recovery' : mode === 'login' ? 'Login' : 'Registration'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 p-4 sm:p-6 overflow-y-auto z-scroll flex flex-col">
          {mode === 'login' && !forgotOpen ? (
            <div className="mb-4 rounded-xl overflow-hidden border border-[#6b21a8]/40 shadow-lg">
              <img
                src="/assets/zplay/login_bot_banner.jpg"
                alt="Join Zplay Bot to get free wheels"
                referrerPolicy="no-referrer"
                className="w-full h-auto block"
              />
            </div>
          ) : (
            <div className="py-3 mb-1 flex justify-center">
              <ZplayLogo size="lg" />
            </div>
          )}

          {forgotOpen ? (
            <form
              onSubmit={handleForgotSubmit}
              className="flex-1 flex flex-col rounded-2xl bg-[#182230] border border-[#243447] p-4 space-y-4"
            >
              <p className="text-xs text-slate-300 leading-relaxed">
                Enter your registered phone number or email address to request secure password recovery instructions.
              </p>
              <div className="space-y-1.5">
                <label htmlFor="forgot-id" className="text-xs font-semibold text-slate-200">
                  Phone Number or Email *
                </label>
                <input
                  id="forgot-id"
                  type="text"
                  value={forgotTarget}
                  onChange={(e) => setForgotTarget(e.target.value)}
                  placeholder="912345678 or you@example.com"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#202b3c] border border-[#33465e] focus:border-[#27b952] focus:outline-none text-sm text-white placeholder:text-slate-400"
                />
              </div>
              {formError && (
                <p className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-300">
                  {formError}
                </p>
              )}
              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-xl bg-[#27b952] hover:bg-[#22a648] disabled:opacity-60 text-white text-sm font-extrabold cursor-pointer"
              >
                {busy ? 'Submitting...' : 'Send Recovery Request'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setForgotOpen(false);
                  setFormError(null);
                }}
                className="text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                Back to Login
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex-1 flex flex-col rounded-2xl bg-[#182230] border border-[#243447] p-4 sm:p-5 space-y-3.5"
              noValidate
            >
              {mode === 'login' ? (
                <div className="space-y-1.5">
                  <label htmlFor="auth-identifier" className="text-xs font-semibold text-slate-200">
                    Phone Number, Username or Email *
                  </label>
                  <input
                    id="auth-identifier"
                    type="text"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="e.g. 912345678 or username"
                    autoComplete="username"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#202b3c] border border-[#33465e] focus:border-[#27b952] focus:outline-none text-sm text-white placeholder:text-slate-400"
                  />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="reg-fullname" className="text-xs font-semibold text-slate-200">
                        Full Name *
                      </label>
                      <input
                        id="reg-fullname"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Abebe Bikila"
                        className="w-full h-11 px-3 rounded-xl bg-[#202b3c] border border-[#33465e] focus:border-[#27b952] focus:outline-none text-sm text-white placeholder:text-slate-400"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="reg-username" className="text-xs font-semibold text-slate-200">
                        Username *
                      </label>
                      <input
                        id="reg-username"
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="abebe_21"
                        autoComplete="username"
                        className="w-full h-11 px-3 rounded-xl bg-[#202b3c] border border-[#33465e] focus:border-[#27b952] focus:outline-none text-sm text-white placeholder:text-slate-400"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="reg-email" className="text-xs font-semibold text-slate-200">
                      Email Address *
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="w-full h-11 px-3 rounded-xl bg-[#202b3c] border border-[#33465e] focus:border-[#27b952] focus:outline-none text-sm text-white placeholder:text-slate-400"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="auth-phone" className="text-xs font-semibold text-slate-200">
                      Mobile Number *
                    </label>
                    <div className="flex items-center h-11 rounded-xl bg-[#202b3c] border border-[#33465e] focus-within:border-[#27b952] overflow-hidden">
                      <div className="h-full px-3 flex items-center gap-2 border-r border-[#33465e] shrink-0">
                        <EthiopiaFlag className="w-5 h-5" />
                        <span className="text-xs font-semibold text-white tabular-nums">+251</span>
                      </div>
                      <input
                        id="auth-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="912345678"
                        className="flex-1 h-full px-3 bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="reg-country" className="text-xs font-semibold text-slate-200">
                        Country
                      </label>
                      <div className="relative">
                        <select
                          id="reg-country"
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          className="w-full h-11 px-3 pr-8 rounded-xl bg-[#202b3c] border border-[#33465e] focus:border-[#27b952] focus:outline-none text-sm font-semibold text-white appearance-none"
                        >
                          {COUNTRIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="auth-currency" className="text-xs font-semibold text-slate-200">
                        Currency
                      </label>
                      <div className="relative">
                        <select
                          id="auth-currency"
                          value={currency}
                          onChange={(e) => setCurrency(e.target.value)}
                          className="w-full h-11 px-3 pr-8 rounded-xl bg-[#202b3c] border border-[#33465e] focus:border-[#27b952] focus:outline-none text-sm font-semibold text-white appearance-none"
                        >
                          <option value="ETB">ETB</option>
                          <option value="USD">USD</option>
                          <option value="KES">KES</option>
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-1">
                <label htmlFor="auth-password" className="text-xs font-semibold text-slate-200">
                  Password *
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your Password'}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    className="w-full h-11 px-3.5 pr-11 rounded-xl bg-[#202b3c] border border-[#33465e] focus:border-[#27b952] focus:outline-none text-sm text-white placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div className="space-y-1">
                  <label htmlFor="auth-confirm" className="text-xs font-semibold text-slate-200">
                    Confirm Password *
                  </label>
                  <div className="relative">
                    <input
                      id="auth-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm your Password"
                      autoComplete="new-password"
                      className="w-full h-11 px-3.5 pr-11 rounded-xl bg-[#202b3c] border border-[#33465e] focus:border-[#27b952] focus:outline-none text-sm text-white placeholder:text-slate-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                    >
                      {showConfirm ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'login' ? (
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#27b952]"
                  />
                  Remember this session
                </label>
              ) : (
                <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-[#27b952] shrink-0"
                  />
                  <span className="text-xs text-slate-300 leading-relaxed">
                    I confirm that I am 21 years or older and accept the{' '}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        onNotify('General Terms & Conditions: Players must be 21+ years of age in a legally authorized jurisdiction.');
                      }}
                      className="text-[#27b952] font-semibold hover:underline cursor-pointer"
                    >
                      Terms & Conditions
                    </button>
                  </span>
                </label>
              )}

              {formError && (
                <p className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-300">
                  {formError}
                </p>
              )}

              <div className="pt-2 mt-auto space-y-2.5">
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-12 rounded-xl bg-[#27b952] hover:bg-[#22a648] disabled:opacity-60 active:scale-[0.99] text-white text-sm font-extrabold shadow-lg transition cursor-pointer"
                >
                  {busy ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create Account'}
                </button>

                {mode === 'login' && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setFormError(null);
                        setForgotOpen(true);
                      }}
                      className="text-xs font-semibold text-[#27b952] underline underline-offset-4 hover:text-[#3ee06e] cursor-pointer"
                    >
                      Forgot your password?
                    </button>
                  </div>
                )}

                <p className="text-center text-xs text-slate-300">
                  {mode === 'login' ? "Don't have an account yet? " : 'Already have an account? '}
                  <button
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      onSwitchMode(mode === 'login' ? 'register' : 'login');
                    }}
                    className="text-[#27b952] font-bold hover:underline cursor-pointer"
                  >
                    {mode === 'login' ? 'Register' : 'Login'}
                  </button>
                </p>

                <p className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400 pt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#27b952]" />
                  Passwords are hashed server-side with salted scrypt
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
