import { useMemo, useState } from 'react';
import { CheckCircle2, Search, Shield, Users } from 'lucide-react';
import { formatShortDate } from '../types/app';
import type { MemberProfile } from '../types/app';

interface MembersViewProps {
  members: MemberProfile[];
  loading: boolean;
}

export function MembersView({ members, loading }: MembersViewProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...members]
      .filter((member) => {
        if (!q) return true;
        return (
          member.displayName.toLowerCase().includes(q) ||
          member.roleLabel.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aMs = a.lastActiveAt ? a.lastActiveAt.toMillis() : 0;
        const bMs = b.lastActiveAt ? b.lastActiveAt.toMillis() : 0;
        return bMs - aMs;
      });
  }, [members, search]);

  const otpConfirmedCount = members.filter((m) => m.otpConfirmed).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-100">Members Directory</h2>
          <p className="text-sm text-slate-400 mt-1">
            Personal email addresses stay isolated inside private account records.
          </p>
        </div>
        <p className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
          {members.length} {members.length === 1 ? 'member' : 'members'} · {otpConfirmedCount} OTP confirmed
        </p>
      </div>

      <div className="relative w-full sm:w-72">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search members by name"
          aria-label="Search members"
          className="w-full h-9 pl-9 pr-3 text-sm bg-[#0f172a] border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
        />
      </div>

      <div className="rounded-2xl bg-[#0b1120]/95 border border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-10 bg-slate-800 rounded" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Users className="w-6 h-6 text-slate-500 mx-auto" />
            <p className="text-sm font-medium text-slate-200">No members found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0f172a] text-xs font-medium text-slate-400">
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">OTP Status</th>
                  <th className="py-3 px-4 text-right">Joined</th>
                  <th className="py-3 px-4 text-right">Last Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-sm">
                {filtered.map((member) => (
                  <tr key={member.uid} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-100 whitespace-nowrap">
                      {member.displayName}
                    </td>
                    <td className="py-3 px-4 text-slate-300 capitalize whitespace-nowrap">
                      {member.roleLabel}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {member.otpConfirmed ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium text-xs">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-slate-400 text-xs">
                          <Shield className="w-3.5 h-3.5" />
                          Google only
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-400 tabular-nums whitespace-nowrap">
                      {formatShortDate(member.joinedAt)}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-400 tabular-nums whitespace-nowrap">
                      {formatShortDate(member.lastActiveAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
