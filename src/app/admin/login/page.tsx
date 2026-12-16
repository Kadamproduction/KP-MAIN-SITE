'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Lock, Mail, AlertTriangle, ArrowRight, CheckCircle, X, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { getChallengePayload, prefetchChallengeSession } from '@/lib/clientChallenge';

function normalizeUsername(value: string): string {
  return value
    .replace(/[\u200B-\u200D\uFEFF\u200E\u200F\u202A-\u202E]/g, '')
    .trim()
    .toLowerCase();
}

const inputClass =
  'h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] pl-11 pr-4 text-sm text-white placeholder:text-white/45 outline-none transition-colors focus:border-[#A855F7] focus:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-[#A855F7]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]';
const labelClass = 'mb-2 block text-[10px] font-bold uppercase tracking-[0.22em] text-white/65';

export default function AdminLoginPage() {
  const router = useRouter();
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetCodeSending, setResetCodeSending] = useState(false);
  const [resetCodeSent, setResetCodeSent] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);

  useEffect(() => {
    if (user) router.push('/admin');
  }, [user, router]);

  useEffect(() => {
    // Warm the console route so the post-login jump is instant.
    router.prefetch('/admin');
  }, [router]);

  useEffect(() => {
    // Start the anonymous challenge session so normal first login is frictionless.
    void prefetchChallengeSession();
  }, []);

  const handleEmailPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    setEmail(normalizeUsername(e.clipboardData.getData('text')));
  };

  const handlePasswordPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    // Passwords are preserved exactly; trimming/quotes are part of the secret.
    setPassword(e.clipboardData.getData('text'));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      const account = normalizeUsername(email);
      const challenge = await getChallengePayload('login', account);
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: account,
          password,
          challengeToken: challenge.token,
          challengeNonce: challenge.nonce,
          website: challenge.honeypot
        })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Invalid login credentials. Please try again.');
      }

      login(data.user);
      router.push('/admin');
    } catch (err: any) {
      setErrorMsg(err.message || 'Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendResetCode = async () => {
    if (!resetEmail.trim()) {
      setForgotError('Enter the registered admin email address.');
      return;
    }
    setResetCodeSending(true);
    setForgotError(null);
    try {
      const account = resetEmail.trim().toLowerCase();
      const challenge = await getChallengePayload('reset', account);
      const res = await fetch('/api/auth/reset-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resetEmail.trim(),
          challengeToken: challenge.token,
          challengeNonce: challenge.nonce,
          website: challenge.honeypot
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not request a reset code.');
      setResetCodeSent(true);
    } catch (err: any) {
      setForgotError(err.message || 'Could not request a reset code.');
    } finally {
      setResetCodeSending(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetCodeSent) {
      setForgotError('Request a verification code first.');
      return;
    }
    if (!resetOtp.trim()) {
      setForgotError('Enter the 6-digit code from your email.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setForgotError('Passwords do not match.');
      return;
    }
    if (newPassword.length < 12) {
      setForgotError('Password must be at least 12 characters long.');
      return;
    }
    setForgotLoading(true);
    setForgotError(null);
    setForgotSuccess(false);

    try {
      const account = resetEmail.trim().toLowerCase();
      const challenge = await getChallengePayload('reset_confirm', account);
      const res = await fetch('/api/auth/reset-confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          otp: resetOtp.trim(),
          newUsername: account,
          newPassword,
          challengeToken: challenge.token,
          challengeNonce: challenge.nonce,
          website: challenge.honeypot
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset password.');
      setForgotSuccess(true);
    } catch (err: any) {
      setForgotError(err.message || 'Failed to reset password.');
    } finally {
      setForgotLoading(false);
    }
  };

  const openForgot = () => {
    setShowForgotModal(true);
    setForgotSuccess(false);
    setForgotError(null);
    setResetEmail(normalizeUsername(email));
    setResetOtp('');
    setResetCodeSent(false);
    setNewPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#07070A] font-space-grotesk text-white">
      {/* Static CSS glows — no blurred layers to paint on every frame. */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.20),transparent_55%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,rgba(236,72,153,0.14),transparent_55%)]" />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-5xl items-center justify-center px-5 py-10">
        <div className="login-panel-in grid w-full overflow-hidden rounded-[28px] border border-white/10 bg-[#0B0B10]/90 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)] md:grid-cols-[1.05fr_1fr]">

          {/* Brand panel */}
          <div className="hidden flex-col justify-between gap-10 border-r border-white/5 bg-[#08080C] p-10 md:flex">
            <div>
              <div className="flex items-center gap-3">
                <img src="/favicon.svg" width={44} height={44} alt="" className="h-11 w-11 rounded-xl" />
                <div>
                  <p className="text-sm font-bold tracking-[0.16em]">KADAM PRODUCTION</p>
                  <p className="text-[10px] uppercase tracking-[0.3em] text-white/50">Admin Console</p>
                </div>
              </div>

              <h1 className="mt-14 text-[30px] font-semibold leading-[1.15] tracking-tight">
                Manage every production
                <br />
                <span className="text-white/40">from one place.</span>
              </h1>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/40">
                Events, gallery, videos and site content — changes go live the moment you save them.
              </p>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-white/30">
              <ShieldCheck className="h-4 w-4" />
              Signed session · encrypted credentials
            </div>
          </div>

          {/* Form panel */}
          <div className="p-6 sm:p-8 md:p-10">
            <div className="mb-8 flex items-center gap-3 md:hidden">
              <img src="/favicon.svg" width={40} height={40} alt="" className="h-10 w-10 rounded-xl" />
              <div>
                <p className="text-xs font-bold tracking-[0.16em]">KADAM PRODUCTION</p>
                <p className="text-[9px] uppercase tracking-[0.28em] text-white/35">Admin Console</p>
              </div>
            </div>

            <div className="mb-7">
              <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
              <p className="mt-1.5 text-sm text-white/40">Enter your console credentials to continue.</p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                aria-live="assertive"
                className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3.5 text-sm text-red-300"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
                <p className="leading-relaxed">{errorMsg}</p>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label htmlFor="admin-user" className={labelClass}>Username or email</label>
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="admin-website">Website</label>
                  <input id="admin-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
                </div>
                <div className="relative">
                  <input
                    id="admin-user"
                    type="text"
                    required
                    autoComplete="username"
                    onPaste={handleEmailPaste}
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                  />
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="admin-pass" className={`${labelClass} mb-0`}>Password</label>
                  <button
                    type="button"
                    onClick={openForgot}
                    className="my-[-8px] rounded px-1 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white/50 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A855F7]"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="admin-pass"
                    type={showPass ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    onPaste={handlePasswordPaste}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pr-11`}
                  />
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    aria-pressed={showPass}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-white/35 transition-colors hover:text-white"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-sm font-bold text-white transition-[box-shadow,transform] duration-200 hover:shadow-[0_10px_30px_-8px_rgba(139,92,246,0.7)] active:scale-[0.995] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Signing in…
                  </>
                ) : (
                  <>
                    Sign in to console
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-[11px] leading-relaxed text-white/45">
              Protected area. Sessions expire after 24 hours.
            </p>
            <p className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-center text-[11px] text-white/40">
              <a href="/privacy" className="underline decoration-white/20 underline-offset-4 hover:text-white">Privacy Policy</a>
              <a href="/terms" className="underline decoration-white/20 underline-offset-4 hover:text-white">Terms</a>
              <a href="/cookies" className="underline decoration-white/20 underline-offset-4 hover:text-white">Cookies</a>
            </p>
          </div>
        </div>
      </div>

      {/* Forgot password */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="login-panel-in w-full max-w-[420px] rounded-3xl border border-white/10 bg-[#0B0B10] p-6 shadow-2xl sm:p-8">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold tracking-tight">Reset console password</h3>
                <p className="mt-1 text-xs leading-relaxed text-white/40">
                  We&apos;ll email a one-time code to the registered admin address.
                </p>
              </div>
              <button
                onClick={() => setShowForgotModal(false)}
                aria-label="Close"
                className="rounded-full border border-white/10 p-2 text-white/50 transition-colors hover:border-white/25 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {forgotError && (
              <div
                role="alert"
                aria-live="assertive"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 p-3.5 text-xs text-red-300"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
                <p className="leading-relaxed">{forgotError}</p>
              </div>
            )}

            {forgotSuccess ? (
              <div className="space-y-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-6 text-center">
                <CheckCircle className="mx-auto h-10 w-10 text-emerald-400" />
                <h4 className="text-sm font-bold">Password updated</h4>
                <p className="text-xs leading-relaxed text-white/45">
                  You can close this panel and sign in with the new password.
                </p>
                <button
                  onClick={() => setShowForgotModal(false)}
                  className="h-10 w-full rounded-xl bg-white/10 text-xs font-bold transition-colors hover:bg-white/15"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <div>
                  <label htmlFor="reset-email" className={labelClass}>Username or registered email</label>
                  <div className="flex gap-2">
                    <div className="relative min-w-0 flex-1">
                      <input
                        id="reset-email"
                        type="text"
                        required
                        autoComplete="username"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        className={inputClass}
                      />
                      <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
                    </div>
                    <button
                      type="button"
                      onClick={handleSendResetCode}
                      disabled={resetCodeSending}
                      className="h-12 shrink-0 rounded-xl border border-white/15 bg-white/5 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-white/70 transition-colors hover:bg-white/10 disabled:opacity-50"
                    >
                      {resetCodeSending ? 'Sending…' : resetCodeSent ? 'Resend' : 'Send code'}
                    </button>
                  </div>
                  {resetCodeSent && (
                    <p className="mt-2 text-[11px] text-emerald-400">
                      If the account exists, a code was sent to the registered address.
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="reset-otp" className={labelClass}>6-digit code</label>
                  <div className="relative">
                    <input
                      id="reset-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]*"
                      maxLength={6}
                      required
                      value={resetOtp}
                      onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, ''))}
                      className={inputClass}
                    />
                    <ShieldCheck className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
                  </div>
                </div>

                <div>
                  <label htmlFor="new-pass" className={labelClass}>New password</label>
                  <div className="relative">
                    <input
                      id="new-pass"
                      type="password"
                      required
                      minLength={12}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className={inputClass}
                    />
                    <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
                  </div>
                </div>

                <div>
                  <label htmlFor="confirm-pass" className={labelClass}>Confirm password</label>
                  <div className="relative">
                    <input
                      id="confirm-pass"
                      type="password"
                      required
                      minLength={12}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={inputClass}
                    />
                    <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-xs font-bold text-white transition-opacity disabled:opacity-50"
                >
                  {forgotLoading ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : (
                    <>
                      Reset password
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
