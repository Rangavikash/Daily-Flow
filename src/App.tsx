import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Info,
  LayoutDashboard,
  Radio,
  RefreshCw,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DailyFlowLogo } from './components/DailyFlowLogo';
import { AuthScreen } from './components/AuthScreen';
import { TodayFlowView } from './components/TodayFlowView';
import { CalendarFlowView } from './components/CalendarFlowView';
import { FriendsFlowView } from './components/FriendsFlowView';
import { FeedView } from './components/FeedView';
import { AccountView } from './components/AccountView';
import { CreatorStudioView } from './components/CreatorStudioView';
import { MembersView } from './components/MembersView';
import { GithubGuideView } from './components/GithubGuideView';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  persistenceReady,
} from './lib/firebase';
import {
  checkIsAdminUser,
  fetchMyHandle,
  recordOtpVerification,
  syncUserAccountOnLogin,
} from './lib/dataService';
import {
  CREATOR_DISPLAY_NAME,
  formatDateHeading,
  getTodayKey,
  sanitizePhotoUrl,
  shiftDateKey,
} from './types/app';
import type {
  BroadcastSetting,
  CreatorUpdate,
  DailyLog,
  DailyTask,
  FriendLink,
  HandleProfile,
  MemberProfile,
  OtpReceipt,
  UserPrivateInfo,
  WorkspaceTab,
} from './types/app';

function formatAuthError(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code?: unknown }).code)
    : '';
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in window was closed before finishing. Click Continue with Google to try again.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the sign-in popup. Allow popups for this site and try again.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Add this domain in Firebase Console → Authentication → Settings → Authorized domains.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'A previous sign-in popup was cancelled. Click Continue with Google once more.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error reaching Google Sign-In. Check your connection and try again.';
  }
  return error instanceof Error ? error.message : 'Unable to sign in with Google right now.';
}

function DailyFlowApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingOtpReceipt, setPendingOtpReceipt] = useState<OtpReceipt | null>(null);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('today');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [avatarFailed, setAvatarFailed] = useState(false);

  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [myHandle, setMyHandle] = useState<HandleProfile | null>(null);
  const [broadcast, setBroadcast] = useState<BroadcastSetting | null>(null);
  const [updates, setUpdates] = useState<CreatorUpdate[]>([]);
  const [updatesLoading, setUpdatesLoading] = useState(true);
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [friends, setFriends] = useState<FriendLink[]>([]);
  const [members, setMembers] = useState<MemberProfile[]>([]);
  const [membersLoading, setMembersLoading] = useState(true);

  const todayKey = getTodayKey();

  useEffect(() => {
    let active = true;
    let unsubscribeAuth: (() => void) | undefined;

    void persistenceReady.finally(() => {
      if (!active) return;
      unsubscribeAuth = onAuthStateChanged(auth, (nextUser) => {
        setUser(nextUser);
        setAuthReady(true);
        setAvatarFailed(false);
        if (!nextUser) {
          setIsAdmin(false);
          setPrivateInfo(null);
          setMyHandle(null);
          setBroadcast(null);
          setUpdates([]);
          setLogs([]);
          setTasks([]);
          setFriends([]);
          setMembers([]);
          setActiveTab('today');
        }
      });
    });

    return () => {
      active = false;
      if (unsubscribeAuth) unsubscribeAuth();
    };
  }, []);

  const uid = user?.uid || null;
  const userEmail = user?.email?.toLowerCase() || '';

  useEffect(() => {
    if (!authReady || !user || !uid) return;
    let active = true;
    const matchOtp =
      pendingOtpReceipt !== null &&
      pendingOtpReceipt.email.toLowerCase() === userEmail;

    async function hydrateUser() {
      if (!user) return;
      try {
        const adminFlag = await checkIsAdminUser(user);
        if (!active) return;
        setIsAdmin(adminFlag);

        const [info, handle] = await Promise.all([
          syncUserAccountOnLogin(user, adminFlag, matchOtp),
          fetchMyHandle(user.uid),
        ]);
        if (!active) return;
        if (info) setPrivateInfo(info);
        setMyHandle(handle);
        if (matchOtp) setPendingOtpReceipt(null);
      } catch (err) {
        if (!active) return;
        console.error('Failed to sync account record:', err);
      }
    }

    void hydrateUser();
    return () => {
      active = false;
    };
  }, [authReady, uid, user, userEmail, pendingOtpReceipt]);

  // Global broadcast banner
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = 'settings/broadcast';
    return onSnapshot(
      doc(db, 'settings', 'broadcast'),
      (snap) => {
        setBroadcast(snap.exists() ? (snap.data() as BroadcastSetting) : null);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
  }, [authReady, uid]);

  // Creator updates synced to all users
  useEffect(() => {
    if (!authReady || !uid) return;
    setUpdatesLoading(true);
    const path = 'updates';
    const q = query(collection(db, path), where('audience', '==', 'all'), limit(50));
    return onSnapshot(
      q,
      (snapshot) => {
        const rows = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<CreatorUpdate, 'id'>),
        }));
        setUpdates(rows);
        setUpdatesLoading(false);
      },
      (error) => {
        setUpdatesLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  }, [authReady, uid]);

  // Private info (keeps OTP status synced)
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}/private/info`;
    return onSnapshot(
      doc(db, 'users', uid, 'private', 'info'),
      (snap) => {
        if (snap.exists()) setPrivateInfo(snap.data() as UserPrivateInfo);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
  }, [authReady, uid]);

  // Daily water & mood logs (bounded to 90 recent days)
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}/dailyLogs`;
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(90));
    return onSnapshot(
      q,
      (snapshot) => {
        setLogs(snapshot.docs.map((d) => d.data() as DailyLog));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  }, [authReady, uid]);

  // Daily tasks
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}/tasks`;
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(150));
    return onSnapshot(
      q,
      (snapshot) => {
        setTasks(
          snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<DailyTask, 'id'>),
          }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  }, [authReady, uid]);

  // Saved friend links
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}/friends`;
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    return onSnapshot(
      q,
      (snapshot) => {
        setFriends(snapshot.docs.map((d) => d.data() as FriendLink));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  }, [authReady, uid]);

  // Creator-only member directory
  useEffect(() => {
    if (!authReady || !uid || !isAdmin) {
      setMembers([]);
      setMembersLoading(false);
      return;
    }
    setMembersLoading(true);
    const path = 'memberProfiles';
    const q = query(collection(db, path), limit(100));
    return onSnapshot(
      q,
      (snapshot) => {
        setMembers(snapshot.docs.map((d) => d.data() as MemberProfile));
        setMembersLoading(false);
      },
      (error) => {
        setMembersLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  }, [authReady, uid, isAdmin]);

  const handleGoogleSignIn = async (): Promise<void> => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await persistenceReady;
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthError(formatAuthError(error));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async (): Promise<void> => {
    setAuthError(null);
    setPendingOtpReceipt(null);
    try {
      await signOut(auth);
    } catch (error) {
      setAuthError(formatAuthError(error));
    }
  };

  const handleSignedInOtpVerified = async (receipt: OtpReceipt): Promise<void> => {
    void receipt;
    if (!user) return;
    await recordOtpVerification(user);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen dailyflow-backdrop flex items-center justify-center p-6">
        <div className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-300">
          <RefreshCw className="w-4 h-4 animate-spin text-sky-400" />
          Restoring Daily Flow session
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        onGoogleSignIn={handleGoogleSignIn}
        signingIn={signingIn}
        authError={authError}
        pendingOtpReceipt={pendingOtpReceipt}
        onOtpVerified={(receipt) => setPendingOtpReceipt(receipt)}
      />
    );
  }

  const safePhoto = sanitizePhotoUrl(user.photoURL);
  const displayName = isAdmin
    ? CREATOR_DISPLAY_NAME
    : user.displayName || user.email?.split('@')[0] || 'R';
  const initial = displayName[0]?.toUpperCase() || 'D';
  const selectedLog = logs.find((l) => l.dateKey === selectedDate) || null;
  const todayLog = logs.find((l) => l.dateKey === todayKey) || null;

  const navItems: { id: WorkspaceTab; label: string; icon: typeof LayoutDashboard; creatorOnly?: boolean }[] = [
    { id: 'today', label: 'Today', icon: LayoutDashboard },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'friends', label: 'Friends', icon: Users },
    { id: 'updates', label: 'Updates', icon: Radio },
    { id: 'account', label: 'Account & OTP', icon: ShieldCheck },
    { id: 'studio', label: 'Creator Studio', icon: Settings, creatorOnly: true },
    { id: 'members', label: 'Members', icon: Users, creatorOnly: true },
    { id: 'github', label: 'GitHub Guide', icon: GitBranch, creatorOnly: true },
  ];

  const visibleNavItems = navItems.filter((item) => !item.creatorOnly || isAdmin);

  return (
    <div className="min-h-screen dailyflow-backdrop text-slate-100">
      <div className="w-full max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Header matching Daily Flow screenshot */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="flex items-center gap-3.5 text-left cursor-pointer"
          >
            <DailyFlowLogo size={48} />
            <div className="min-w-0">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 leading-tight">
                Daily Flow
              </h1>
              <p className="text-xs sm:text-sm italic text-slate-400 truncate">
                “A calm mind and a loving heart can move any mountain.”
              </p>
            </div>
          </button>

          <div className="flex items-center gap-3 self-start md:self-auto">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#0d1424]/95 border border-slate-700/90 text-xs sm:text-sm text-slate-200">
              <button
                type="button"
                onClick={() => setSelectedDate((prev) => shiftDateKey(prev, -1))}
                className="p-1 text-slate-400 hover:text-white rounded-full cursor-pointer"
                aria-label="Previous day"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-semibold whitespace-nowrap px-1 tabular-nums">
                {selectedDate === todayKey ? 'Today · ' : ''}
                {formatDateHeading(selectedDate).replace(/, (\d{4})$/, ', $1')}
              </span>
              <button
                type="button"
                onClick={() => setSelectedDate((prev) => shiftDateKey(prev, 1))}
                className="p-1 text-slate-400 hover:text-white rounded-full cursor-pointer"
                aria-label="Next day"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(todayKey);
                  setActiveTab('today');
                }}
                className="ml-1 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-500/40 text-sky-300 text-xs font-semibold hover:bg-blue-500/30 cursor-pointer whitespace-nowrap"
              >
                Today
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('account')}
              title={`${displayName} — Account & OTP`}
              className="w-10 h-10 rounded-full border-2 border-indigo-400/70 bg-[#0f172a] overflow-hidden flex items-center justify-center text-sm font-bold text-slate-100 shrink-0 hover:border-sky-400 transition-colors cursor-pointer"
            >
              {safePhoto && !avatarFailed ? (
                <img
                  src={safePhoto}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{initial}</span>
              )}
            </button>
          </div>
        </header>

        {/* Clean Navigation Strip (fits cleanly without horizontal scrollbar on desktop) */}
        <nav
          aria-label="Daily Flow sections"
          className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0b1120]/90 border border-slate-800/90"
        >
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-9 px-3 rounded-lg inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Global Creator Broadcast Banner (shown on Today when set) */}
        {broadcast && activeTab === 'today' && (
          <button
            type="button"
            onClick={() => setActiveTab('updates')}
            className={`w-full text-left rounded-2xl border px-4 py-3 flex items-center justify-between gap-4 transition-colors cursor-pointer ${
              broadcast.severity === 'alert'
                ? 'bg-rose-950/35 border-rose-500/40 text-rose-100'
                : broadcast.severity === 'highlight'
                ? 'bg-blue-950/30 border-blue-500/40 text-sky-100'
                : 'bg-[#0b1120]/95 border-slate-800 text-slate-200'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {broadcast.severity === 'alert' ? (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              ) : (
                <Info className="w-4 h-4 text-sky-400 shrink-0" />
              )}
              <div className="min-w-0 truncate text-sm">
                <span className="font-semibold">{broadcast.title}</span>
                <span className="text-slate-400 mx-2" aria-hidden="true">·</span>
                <span className="text-slate-300">{broadcast.message}</span>
              </div>
            </div>
            <span className="text-xs font-semibold text-sky-300 whitespace-nowrap shrink-0">View updates</span>
          </button>
        )}

        {/* Active View */}
        <main>
          {activeTab === 'today' && (
            <TodayFlowView
              user={user}
              dateKey={selectedDate}
              dailyLog={selectedLog}
              tasks={tasks}
              myHandle={myHandle}
            />
          )}
          {activeTab === 'calendar' && (
            <CalendarFlowView
              logs={logs}
              tasks={tasks}
              selectedDate={selectedDate}
              onSelectDate={(key) => {
                setSelectedDate(key);
                setActiveTab('today');
              }}
            />
          )}
          {activeTab === 'friends' && (
            <FriendsFlowView
              user={user}
              myHandle={myHandle}
              todayLog={todayLog}
              friends={friends}
              onHandleClaimed={(profile) => setMyHandle(profile)}
            />
          )}
          {activeTab === 'updates' && (
            <FeedView
              broadcast={broadcast}
              updates={updates}
              loading={updatesLoading}
              isAdmin={isAdmin}
              onOpenStudio={() => setActiveTab('studio')}
            />
          )}
          {activeTab === 'account' && (
            <AccountView
              user={user}
              isAdmin={isAdmin}
              privateInfo={privateInfo}
              myHandle={myHandle}
              onOtpVerified={handleSignedInOtpVerified}
              onSignOut={handleSignOut}
            />
          )}
          {activeTab === 'studio' && isAdmin && (
            <CreatorStudioView user={user} broadcast={broadcast} updates={updates} />
          )}
          {activeTab === 'members' && isAdmin && (
            <MembersView members={members} loading={membersLoading} />
          )}
          {activeTab === 'github' && isAdmin && <GithubGuideView />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DailyFlowApp />
    </ErrorBoundary>
  );
}
