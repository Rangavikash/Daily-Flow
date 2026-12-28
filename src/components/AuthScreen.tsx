import { useState } from 'react';
import { AlertCircle, CheckCircle2, Droplets, Flame, Leaf, RefreshCw } from 'lucide-react';
import { DailyFlowLogo } from './DailyFlowLogo';
import { OtpVerificationPanel } from './OtpVerificationPanel';
import type { OtpReceipt } from '../types/app';

interface AuthScreenProps {
  onGoogleSignIn: () => Promise<void>;
  signingIn: boolean;
  authError: string | null;
  pendingOtpReceipt: OtpReceipt | null;
  onOtpVerified: (receipt: OtpReceipt) => void;
}

export function AuthScreen({
  onGoogleSignIn,
  signingIn,
  authError,
  pendingOtpReceipt,
  onOtpVerified,
}: AuthScreenProps) {
  const [authTab, setAuthTab] = useState<'google' | 'otp'>('google');

  return (
    <div className="min-h-screen dailyflow-backdrop flex flex-col text-slate-100">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-6 border-b border-slate-800/80">
        <div className="flex items-center gap-3.5 min-w-0">
          <DailyFlowLogo size={42} />
          <span className="text-xl font-extrabold tracking-tight text-slate-100 whitespace-nowrap font-[var(--font-display)]">
            Daily Flow
          </span>
        </div>

        <button
          type="button"
          onClick={() => void onGoogleSignIn()}
          disabled={signingIn}
          className="px-4 py-2 text-sm font-semibold text-white dailyflow-gradient-btn rounded-xl disabled:opacity-50 transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          {signingIn ? 'Signing in' : 'Sign in'}
        </button>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <section className="lg:col-span-6 space-y-8">
          <div className="space-y-4">
            <p className="text-sm italic text-slate-400">
              “A calm mind and a loving heart can move any mountain.”
            </p>
            <h1 className="text-4xl lg:text-[2.75rem] font-extrabold tracking-tight text-slate-100 leading-[1.12] [text-wrap:balance]">
              Track water, mood, daily tasks, and your glowing sakura tree.
            </h1>
            <p className="text-base text-slate-400 leading-relaxed max-w-xl">
              Sign in with Google so your session stays saved, log out and back in anytime with the same Gmail ID,
              verify with Gmail OTP, connect with friends, and receive live updates from the creator.
            </p>
          </div>

          <div className="divide-y divide-slate-800/80 border-t border-b border-slate-800/80">
            <div className="py-4 flex items-center gap-3.5">
              <span className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
                <Droplets className="w-4 h-4" />
              </span>
              <div className="text-sm">
                <p className="font-semibold text-slate-100">3L Daily Water Tracker</p>
                <p className="text-slate-400">Tap 250 ml glasses with adjustable daily goals.</p>
              </div>
            </div>
            <div className="py-4 flex items-center gap-3.5">
              <span className="w-9 h-9 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <Flame className="w-4 h-4" />
              </span>
              <div className="text-sm">
                <p className="font-semibold text-slate-100">Mood & Reflection Check-in</p>
                <p className="text-slate-400">Pick from 6 moods and write a saved daily reflection.</p>
              </div>
            </div>
            <div className="py-4 flex items-center gap-3.5">
              <span className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <Leaf className="w-4 h-4" />
              </span>
              <div className="text-sm">
                <p className="font-semibold text-slate-100">Daily Tasks & Glowing Sakura Tree</p>
                <p className="text-slate-400">Grow your sakura pink tree as you complete tasks.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="lg:col-span-6 flex lg:justify-end">
          <div className="relative w-full max-w-lg rounded-2xl bg-[#0b1120]/95 border border-slate-800 overflow-hidden p-6 sm:p-8 space-y-6">
            <div className="absolute inset-x-0 top-0 h-[2px] dailyflow-gradient-bar" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold text-slate-100">Welcome to Daily Flow</h2>
              <p className="text-sm text-slate-400 mt-1">
                Sign in with Google or confirm your Gmail with a 6-digit OTP code.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 bg-[#0f172a] border border-slate-800 rounded-xl" role="tablist" aria-label="Sign-in options">
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'google'}
                onClick={() => setAuthTab('google')}
                className={`h-9 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  authTab === 'google'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Google Sign-In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'otp'}
                onClick={() => setAuthTab('otp')}
                className={`h-9 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  authTab === 'otp'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Gmail OTP Code
              </button>
            </div>

            {pendingOtpReceipt && (
              <div className="bg-emerald-950/35 border border-emerald-500/40 rounded-xl p-3.5 text-sm text-emerald-200 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  OTP verified for <span className="font-mono text-xs">{pendingOtpReceipt.email}</span>. Click{' '}
                  <span className="font-semibold">Continue with Google</span> below with that same Gmail ID to finish.
                </p>
              </div>
            )}

            {authTab === 'google' ? (
              <div className="space-y-5">
                <button
                  type="button"
                  onClick={() => void onGoogleSignIn()}
                  disabled={signingIn}
                  className="w-full h-11 px-4 inline-flex items-center justify-center gap-3 text-sm font-semibold text-white dailyflow-gradient-btn rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  {signingIn ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Opening Google Sign-In
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 bg-white rounded-sm p-0.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                      </svg>
                      Continue with Google
                    </>
                  )}
                </button>

                <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 text-sm text-slate-400 leading-relaxed space-y-1">
                  <p className="font-semibold text-slate-200">Session stays logged in & re-login works</p>
                  <p>
                    Your Google session persists across refreshes, and signing out resets the account picker so you can
                    sign back in with the same Gmail account anytime without losing any data.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-slate-400 leading-relaxed">
                  Request a 6-digit verification code for your Gmail address, then click Continue with Google to save
                  the confirmation on your account.
                </p>
                <OtpVerificationPanel
                  onVerified={onOtpVerified}
                  verifiedLabel="Verification code confirmed"
                />
                {pendingOtpReceipt && (
                  <button
                    type="button"
                    onClick={() => void onGoogleSignIn()}
                    disabled={signingIn}
                    className="w-full h-10 px-4 text-sm font-semibold text-white dailyflow-gradient-btn rounded-xl disabled:opacity-50 transition-all cursor-pointer"
                  >
                    {signingIn ? 'Signing in' : 'Continue with Google to finish'}
                  </button>
                )}
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="bg-rose-950/40 border border-rose-500/40 rounded-xl p-3.5 text-sm text-rose-200 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{authError}</span>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
