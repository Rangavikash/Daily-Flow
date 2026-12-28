import type { User } from 'firebase/auth';
import { CheckCircle2, LogOut, ShieldCheck } from 'lucide-react';
import { OtpVerificationPanel } from './OtpVerificationPanel';
import { formatTimestamp } from '../types/app';
import type { HandleProfile, OtpReceipt, UserPrivateInfo } from '../types/app';

interface AccountViewProps {
  user: User;
  isAdmin: boolean;
  privateInfo: UserPrivateInfo | null;
  myHandle: HandleProfile | null;
  onOtpVerified: (receipt: OtpReceipt) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function AccountView({
  user,
  isAdmin,
  privateInfo,
  myHandle,
  onOtpVerified,
  onSignOut,
}: AccountViewProps) {
  const otpVerified = Boolean(privateInfo?.otpVerified);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-100">Account & Gmail OTP</h2>
        <p className="text-sm text-slate-400 mt-1">
          Your Google session stays saved across refreshes. Logging out lets you sign back in with the same Gmail ID.
        </p>
      </div>

      <section className="relative rounded-2xl bg-[#0b1120]/95 border border-slate-800 overflow-hidden divide-y divide-slate-800">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-sky-500 to-blue-500" aria-hidden="true" />
        <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
          <div className="text-sm font-medium text-slate-400">Signed-in Gmail</div>
          <div className="sm:col-span-2 text-sm text-slate-100 font-mono break-all">
            {user.email || 'Unknown email'}
          </div>
        </div>
        <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
          <div className="text-sm font-medium text-slate-400">Unique User ID</div>
          <div className="sm:col-span-2 text-sm text-sky-300 font-mono">
            {myHandle ? `@${myHandle.handle}` : 'Not claimed yet (claim in Friends tab)'}
          </div>
        </div>
        <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
          <div className="text-sm font-medium text-slate-400">Account role</div>
          <div className="sm:col-span-2 text-sm text-slate-100 font-medium">
            {isAdmin ? 'Daily-Flow Creator (only account that can publish updates & view Members)' : 'Member (can view updates & manage own Daily Flow)'}
          </div>
        </div>
        <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
          <div className="text-sm font-medium text-slate-400">Last login</div>
          <div className="sm:col-span-2 text-sm text-slate-200 tabular-nums">
            {formatTimestamp(privateInfo?.lastLoginAt)}
          </div>
        </div>
        <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
          <div className="text-sm font-medium text-slate-400">Gmail OTP status</div>
          <div className="sm:col-span-2 text-sm">
            {otpVerified ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Verified
                {privateInfo?.otpVerifiedAt ? (
                  <span className="text-slate-400 font-normal tabular-nums">
                    · {formatTimestamp(privateInfo.otpVerifiedAt)}
                  </span>
                ) : null}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-amber-300">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Not yet confirmed with 6-digit code
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="relative rounded-2xl bg-[#0b1120]/95 border border-slate-800 overflow-hidden p-5 sm:p-6 space-y-4">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-rose-500 to-violet-500" aria-hidden="true" />
        <div>
          <h3 className="text-lg font-bold text-slate-100">
            {otpVerified ? 'Re-verify your Gmail with OTP' : 'Verify your Gmail with a 6-digit OTP code'}
          </h3>
          <p className="text-sm text-slate-400 mt-1">
            Confirm inbox ownership with a one-time 6-digit code saved to your private account record.
          </p>
        </div>

        <OtpVerificationPanel
          defaultEmail={user.email || ''}
          lockEmail={Boolean(user.email)}
          onVerified={onOtpVerified}
          verifiedLabel="Gmail OTP confirmation saved to your account"
        />
      </section>

      <section className="rounded-2xl bg-[#0b1120]/95 border border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-100">Sign out</h3>
          <p className="text-sm text-slate-400 mt-0.5">
            Your water logs, moods, tasks, sakura tree, and friends stay saved for your next login.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onSignOut()}
          className="h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium text-slate-100 bg-[#0f172a] border border-slate-700 rounded-xl hover:border-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign out now
        </button>
      </section>
    </div>
  );
}
