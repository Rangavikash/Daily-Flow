import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Droplets, Trash2, UserPlus, Users } from 'lucide-react';
import {
  addFriendByHandle,
  claimUserHandle,
  lookupHandleProfile,
  removeFriend,
} from '../lib/dataService';
import { MOOD_OPTIONS, sanitizeHandle } from '../types/app';
import type { DailyLog, FriendLink, HandleProfile } from '../types/app';

interface FriendsFlowViewProps {
  user: User;
  myHandle: HandleProfile | null;
  todayLog: DailyLog | null;
  friends: FriendLink[];
  onHandleClaimed: (profile: HandleProfile) => void;
}

export function FriendsFlowView({
  user,
  myHandle,
  todayLog,
  friends,
  onHandleClaimed,
}: FriendsFlowViewProps) {
  const [claimInput, setClaimInput] = useState('');
  const [friendInput, setFriendInput] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [friendProfiles, setFriendProfiles] = useState<HandleProfile[]>([]);

  useEffect(() => {
    let active = true;
    async function loadProfiles() {
      const results = await Promise.all(
        friends.map(async (link) => {
          try {
            return await lookupHandleProfile(link.friendHandle);
          } catch {
            return null;
          }
        })
      );
      if (active) {
        setFriendProfiles(results.filter((item): item is HandleProfile => item !== null));
      }
    }
    void loadProfiles();
    return () => {
      active = false;
    };
  }, [friends]);

  const handleClaim = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setClaiming(true);
    try {
      const claimed = await claimUserHandle(user, claimInput, todayLog);
      onHandleClaimed(claimed);
      setClaimInput('');
      setNotice(`Your unique User ID @${claimed.handle} is now live.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to claim User ID.');
    } finally {
      setClaiming(false);
    }
  };

  const handleAddFriend = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setAdding(true);
    try {
      const profile = await addFriendByHandle(user.uid, friendInput);
      setFriendInput('');
      setNotice(`Added @${profile.handle} to your friends list.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add friend.');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="relative rounded-2xl bg-[#0b1120]/95 border border-slate-800 overflow-hidden p-5 sm:p-6 space-y-4">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-sky-500 to-blue-500" aria-hidden="true" />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-100">Your Unique User ID</h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Share your handle so friends can track your daily water and mood without exposing your email.
            </p>
          </div>
          {myHandle && (
            <span className="px-3 py-1 rounded-full bg-blue-500/15 border border-blue-500/40 text-sky-300 text-sm font-mono font-semibold">
              @{myHandle.handle}
            </span>
          )}
        </div>

        {!myHandle && (
          <form onSubmit={handleClaim} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={claimInput}
              onChange={(e) => setClaimInput(sanitizeHandle(e.target.value))}
              placeholder="Choose a unique ID (e.g. sanjay)"
              className="flex-1 h-11 px-4 rounded-xl bg-[#0f172a] border border-slate-700 text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
              required
            />
            <button
              type="submit"
              disabled={claiming || claimInput.length < 3}
              className="h-11 px-5 rounded-xl dailyflow-gradient-btn text-sm font-semibold text-white disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {claiming ? 'Claiming' : 'Claim User ID'}
            </button>
          </form>
        )}
      </section>

      <section className="relative rounded-2xl bg-[#0b1120]/95 border border-slate-800 overflow-hidden p-5 sm:p-6 space-y-5">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-rose-500 to-violet-500" aria-hidden="true" />
        <div className="flex items-center gap-2.5">
          <Users className="w-5 h-5 text-slate-300" />
          <h2 className="text-lg font-bold text-slate-100">Friends ({friends.length})</h2>
        </div>

        <form onSubmit={handleAddFriend} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={friendInput}
            onChange={(e) => setFriendInput(sanitizeHandle(e.target.value))}
            placeholder="Enter friend's User ID..."
            className="flex-1 h-11 px-4 rounded-xl bg-[#0f172a] border border-slate-700 text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
            required
          />
          <button
            type="submit"
            disabled={adding || friendInput.length < 3}
            className="h-11 px-5 rounded-xl bg-slate-100 text-slate-900 text-sm font-semibold hover:bg-white disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            {adding ? 'Adding' : 'Add Friend'}
          </button>
        </form>

        {notice && <p className="text-sm text-emerald-300">{notice}</p>}
        {error && <p className="text-sm text-rose-300">{error}</p>}

        {friendProfiles.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-400">
            No friends added yet. Enter a friend’s User ID above to see their daily flow.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {friendProfiles.map((fp) => {
              const pct = Math.min(100, Math.round((fp.waterMl / Math.max(500, fp.waterGoalMl)) * 100));
              const moodObj = fp.mood ? MOOD_OPTIONS.find((m) => m.value === fp.mood) : null;
              return (
                <div key={fp.handle} className="rounded-xl bg-[#0f172a] border border-slate-800 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-100 truncate">{fp.displayName}</p>
                      <p className="text-xs font-mono text-slate-400">@{fp.handle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeFriend(user.uid, fp.handle)}
                      className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg cursor-pointer"
                      aria-label={`Remove ${fp.handle}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-300 tabular-nums">
                    <span className="inline-flex items-center gap-1.5 text-sky-300">
                      <Droplets className="w-3.5 h-3.5" />
                      {(fp.waterMl / 1000).toFixed(2)} L / {(fp.waterGoalMl / 1000).toFixed(2)} L ({pct}%)
                    </span>
                    <span>{moodObj ? `${moodObj.emoji} ${moodObj.label}` : 'Mood not set'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
