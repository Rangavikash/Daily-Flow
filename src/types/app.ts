import type { Timestamp } from 'firebase/firestore';

export const CREATOR_EMAIL = 'daily.flow.0001@gmail.com';
export const CREATOR_DISPLAY_NAME = 'Daily-Flow';

export const LIMITS = {
  broadcastTitleMin: 1,
  broadcastTitleMax: 120,
  broadcastMessageMin: 1,
  broadcastMessageMax: 600,
  updateTitleMin: 1,
  updateTitleMax: 140,
  updateBodyMin: 1,
  updateBodyMax: 2000,
  authorNameMax: 80,
  displayNameMax: 100,
  emailMax: 160,
  photoUrlMax: 500,
  handleMin: 3,
  handleMax: 32,
  waterGoalDefault: 3000,
  waterMax: 15000,
  moodNoteMax: 300,
  taskTitleMax: 140,
  noteTitleMax: 120,
  noteContentMax: 2000,
  idMax: 128,
} as const;

export const HANDLE_PATTERN = /^[a-z0-9_]+$/;
export const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type BroadcastSeverity = 'info' | 'highlight' | 'alert';
export type UpdateCategory = 'announcement' | 'release' | 'maintenance' | 'guide';
export type MoodValue = '' | 'great' | 'good' | 'calm' | 'tired' | 'stressed' | 'low';
export type TaskPriority = 'low' | 'medium' | 'high';
export type NoteCategory = 'personal' | 'bookmark' | 'feedback';
export type RoleLabel = 'member' | 'creator';

export interface BroadcastSetting {
  title: string;
  message: string;
  severity: BroadcastSeverity;
  authorId: string;
  authorName: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CreatorUpdate {
  id: string;
  title: string;
  body: string;
  category: UpdateCategory;
  audience: 'all';
  pinned: boolean;
  authorId: string;
  authorName: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  otpVerified: boolean;
  otpVerifiedAt?: Timestamp | null;
  lastLoginAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface MemberProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  roleLabel: RoleLabel;
  otpConfirmed: boolean;
  joinedAt: Timestamp | null;
  lastActiveAt: Timestamp | null;
}

export interface HandleProfile {
  uid: string;
  handle: string;
  displayName: string;
  photoURL: string;
  waterMl: number;
  waterGoalMl: number;
  mood: MoodValue;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface DailyLog {
  ownerId: string;
  dateKey: string;
  waterMl: number;
  waterGoalMl: number;
  mood: MoodValue;
  moodNote: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface DailyTask {
  id: string;
  ownerId: string;
  title: string;
  dateKey: string;
  completed: boolean;
  priority: TaskPriority;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface FriendLink {
  ownerId: string;
  friendHandle: string;
  friendUid: string;
  addedAt: Timestamp | null;
}

export interface OtpReceipt {
  email: string;
  verificationToken: string;
  verifiedAt: string;
  expiresAt: string;
}

export interface OtpStatusResponse {
  emailDeliveryConfigured: boolean;
  provider: 'gmail' | 'smtp' | 'resend' | 'none';
  sandboxEnabled: boolean;
}

export interface PendingLoginDraft {
  displayName: string;
  email: string;
  handle: string;
  otpVerified: boolean;
}

export type WorkspaceTab =
  | 'today'
  | 'calendar'
  | 'friends'
  | 'updates'
  | 'account'
  | 'studio'
  | 'members'
  | 'github';

export const MOOD_OPTIONS: {
  value: Exclude<MoodValue, ''>;
  label: string;
  emoji: string;
  activeClass: string;
}[] = [
  { value: 'great', label: 'Amazing', emoji: '🤩', activeClass: 'text-emerald-300 border-emerald-400/70 bg-emerald-500/15 shadow-[0_0_16px_rgba(52,211,153,0.18)]' },
  { value: 'good', label: 'Happy', emoji: '😊', activeClass: 'text-sky-300 border-sky-400/70 bg-sky-500/15 shadow-[0_0_16px_rgba(56,189,248,0.18)]' },
  { value: 'calm', label: 'Calm', emoji: '😌', activeClass: 'text-violet-300 border-violet-400/70 bg-violet-500/15 shadow-[0_0_16px_rgba(167,139,250,0.18)]' },
  { value: 'tired', label: 'Tired', emoji: '😴', activeClass: 'text-amber-300 border-amber-400/70 bg-amber-500/15 shadow-[0_0_16px_rgba(251,191,36,0.18)]' },
  { value: 'stressed', label: 'Stressed', emoji: '😣', activeClass: 'text-rose-300 border-rose-400/70 bg-rose-500/15 shadow-[0_0_16px_rgba(251,113,133,0.18)]' },
  { value: 'low', label: 'Low', emoji: '😔', activeClass: 'text-indigo-300 border-indigo-400/70 bg-indigo-500/15 shadow-[0_0_16px_rgba(129,140,248,0.18)]' },
];

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function sanitizeHandle(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, LIMITS.handleMax);
}

export function sanitizePhotoUrl(raw: string | null | undefined): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed.length > LIMITS.photoUrlMax) return '';
  return trimmed.startsWith('https://') ? trimmed : '';
}

export function clampString(raw: string, maxLen: number): string {
  return raw.trim().slice(0, maxLen);
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateHeading(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatTimestamp(value: Timestamp | null | undefined): string {
  if (!value) return 'Just now';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(value.toDate());
  } catch {
    return 'Just now';
  }
}

export function formatShortDate(value: Timestamp | null | undefined): string {
  if (!value) return 'Pending';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(value.toDate());
  } catch {
    return 'Pending';
  }
}
