import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { fetchOtpStatus, sendOtpCode, verifyOtpCode } from '../lib/otpApi';
import type { OtpReceipt, OtpStatusResponse } from '../types/app';

interface OtpVerificationPanelProps {
  defaultEmail?: string;
  lockEmail?: boolean;
  onVerified: (receipt: OtpReceipt) => Promise<void> | void;
  verifiedLabel?: string;
}

export function OtpVerificationPanel({
  defaultEmail = '',
  lockEmail = false,
  onVerified,
  verifiedLabel,
}: OtpVerificationPanelProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [code, setCode] = useState('');
  const [statusInfo, setStatusInfo] = useState<OtpStatusResponse | null>(null);
  const [codeSent, setCodeSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [sandboxCode, setSandboxCode] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);

  useEffect(() => {
    if (defaultEmail) setEmail(defaultEmail);
  }, [defaultEmail]);

  useEffect(() => {
    let active = true;
    fetchOtpStatus()
      .then((info) => {
        if (active) setStatusInfo(info);
      })
      .catch(() => {
        if (active) setStatusInfo(null);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleSend = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSandboxCode(null);

    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setError('Enter your Gmail address first.');
      return;
    }

    setSending(true);
    try {
      const response = await sendOtpCode(trimmed);
      setCodeSent(true);
      setCode('');
      setCooldown(response.cooldownSeconds || 60);
      setNotice(response.message);
      if (response.deliveryMode === 'preview' && response.sandboxCode) {
        setSandboxCode(response.sandboxCode);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send verification code.');
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const cleanedCode = code.replace(/\D/g, '').slice(0, 6);
    if (cleanedCode.length !== 6) {
      setError('Enter the full 6-digit numeric code.');
      return;
    }

    setVerifying(true);
    try {
      const receipt = await verifyOtpCode(email.trim().toLowerCase(), cleanedCode);
      setVerifiedEmail(receipt.email);
      setSandboxCode(null);
      await onVerified(receipt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed. Try again.');
    } finally {
      setVerifying(false);
    }
  };

  if (verifiedEmail) {
    return (
      <div className="bg-emerald-950/35 border border-emerald-500/40 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-emerald-200">
              {verifiedLabel || 'Gmail address verified'}
            </p>
            <p className="text-sm text-emerald-300/90 mt-1 break-all">
              Code verified for <span className="font-mono">{verifiedEmail}</span>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {statusInfo && !statusInfo.emailDeliveryConfigured && (
        <div className="bg-amber-950/30 border border-amber-500/35 rounded-xl p-3.5 text-sm text-amber-200">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Live Gmail sending is not configured yet. Add <span className="font-mono text-xs">GMAIL_USER</span> and{' '}
              <span className="font-mono text-xs">GMAIL_APP_PASSWORD</span> (or{' '}
              <span className="font-mono text-xs">RESEND_API_KEY</span>) in Secrets to deliver real emails. In preview, a
              temporary test code appears below after clicking Send code.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSend} className="space-y-3">
        <div>
          <label htmlFor="otp-email-input" className="block text-sm font-medium text-slate-300 mb-1.5">
            Gmail address
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="otp-email-input"
                type="email"
                value={email}
                readOnly={lockEmail}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                autoComplete="email"
                className="w-full h-10 pl-9 pr-3 text-sm bg-[#0f172a] border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:border-blue-400 read-only:text-slate-400"
                required
              />
            </div>
            <button
              type="submit"
              disabled={sending || cooldown > 0}
              className="h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-slate-950 bg-slate-100 rounded-xl hover:bg-white disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {sending ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Sending
                </>
              ) : cooldown > 0 ? (
                <span className="tabular-nums">Resend in {cooldown}s</span>
              ) : codeSent ? (
                'Resend code'
              ) : (
                'Send code'
              )}
            </button>
          </div>
        </div>
      </form>

      {notice && (
        <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-3 text-sm text-slate-300 leading-relaxed">
          <p>{notice}</p>
          {sandboxCode && (
            <p className="mt-2 text-slate-100 font-medium">
              Preview test code:{' '}
              <span className="font-mono tracking-widest bg-[#090d16] border border-slate-600 px-2 py-0.5 rounded tabular-nums text-sky-300">
                {sandboxCode}
              </span>
            </p>
          )}
        </div>
      )}

      {codeSent && (
        <form onSubmit={handleVerify} className="space-y-3 pt-1">
          <div>
            <label htmlFor="otp-code-input" className="block text-sm font-medium text-slate-300 mb-1.5">
              6-digit verification code
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="otp-code-input"
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                autoComplete="one-time-code"
                className="flex-1 h-10 px-3 text-base font-mono tracking-[0.28em] tabular-nums bg-[#0f172a] border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:border-blue-400"
                required
              />
              <button
                type="submit"
                disabled={verifying || code.length !== 6}
                className="h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white dailyflow-gradient-btn rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                {verifying ? 'Verifying' : 'Verify code'}
              </button>
            </div>
          </div>
        </form>
      )}

      {error && (
        <div
          role="alert"
          className="bg-rose-950/40 border border-rose-500/40 rounded-xl p-3 text-sm text-rose-200 flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
