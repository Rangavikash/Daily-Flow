import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  clampString,
  CREATOR_DISPLAY_NAME,
  CREATOR_EMAIL,
  getTodayKey,
  HANDLE_PATTERN,
  LIMITS,
  sanitizeHandle,
  sanitizePhotoUrl,
} from '../types/app';
import type {
  BroadcastSeverity,
  DailyLog,
  HandleProfile,
  MoodValue,
  RoleLabel,
  TaskPriority,
  UpdateCategory,
  UserPrivateInfo,
} from '../types/app';

export async function checkIsAdminUser(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  if ((user.email || '').toLowerCase() === CREATOR_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function syncUserAccountOnLogin(
  user: User,
  isAdmin: boolean,
  hasPendingOtpMatch: boolean
): Promise<UserPrivateInfo | null> {
  if (!user.email || !user.emailVerified) return null;

  const displayName = isAdmin
    ? CREATOR_DISPLAY_NAME
    : clampString(
        user.displayName || user.email.split('@')[0] || 'Member',
        LIMITS.displayNameMax
      );
  const photoURL = sanitizePhotoUrl(user.photoURL);
  const roleLabel: RoleLabel = isAdmin ? 'creator' : 'member';

  const privateRef = doc(db, 'users', user.uid, 'private', 'info');
  const privatePath = `users/${user.uid}/private/info`;

  let currentOtpVerified = false;
  try {
    const existingPrivate = await getDoc(privateRef);
    if (!existingPrivate.exists()) {
      await setDoc(privateRef, {
        uid: user.uid,
        email: clampString(user.email, LIMITS.emailMax),
        displayName,
        photoURL,
        otpVerified: false,
        lastLoginAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      currentOtpVerified = false;
    } else {
      const data = existingPrivate.data() as UserPrivateInfo;
      currentOtpVerified = Boolean(data.otpVerified);
      await updateDoc(privateRef, {
        displayName,
        photoURL,
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (hasPendingOtpMatch && !currentOtpVerified) {
      await updateDoc(privateRef, {
        otpVerified: true,
        otpVerifiedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      currentOtpVerified = true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  const profileRef = doc(db, 'memberProfiles', user.uid);
  const profilePath = `memberProfiles/${user.uid}`;
  try {
    const existingProfile = await getDoc(profileRef);
    if (!existingProfile.exists()) {
      await setDoc(profileRef, {
        uid: user.uid,
        displayName,
        photoURL,
        roleLabel,
        otpConfirmed: currentOtpVerified,
        joinedAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      });
    } else {
      await updateDoc(profileRef, {
        displayName,
        photoURL,
        otpConfirmed: currentOtpVerified,
        lastActiveAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }

  try {
    const freshSnap = await getDoc(privateRef);
    return freshSnap.exists() ? (freshSnap.data() as UserPrivateInfo) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, privatePath);
  }
}

export async function recordOtpVerification(user: User): Promise<void> {
  const privatePath = `users/${user.uid}/private/info`;
  const profilePath = `memberProfiles/${user.uid}`;

  try {
    await updateDoc(doc(db, 'users', user.uid, 'private', 'info'), {
      otpVerified: true,
      otpVerifiedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, privatePath);
  }

  try {
    const displayName = clampString(
      user.displayName || (user.email ? user.email.split('@')[0] : 'Member'),
      LIMITS.displayNameMax
    );
    await updateDoc(doc(db, 'memberProfiles', user.uid), {
      displayName,
      photoURL: sanitizePhotoUrl(user.photoURL),
      otpConfirmed: true,
      lastActiveAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
}

export async function saveDailyLog(
  user: User,
  dateKey: string,
  payload: { waterMl: number; waterGoalMl: number; mood: MoodValue; moodNote: string },
  myHandle: HandleProfile | null
): Promise<void> {
  const ref = doc(db, 'users', user.uid, 'dailyLogs', dateKey);
  const path = `users/${user.uid}/dailyLogs/${dateKey}`;
  const waterMl = Math.max(0, Math.min(LIMITS.waterMax, Math.round(payload.waterMl)));
  const waterGoalMl = Math.max(500, Math.min(10000, Math.round(payload.waterGoalMl)));
  const moodNote = clampString(payload.moodNote, LIMITS.moodNoteMax);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        dateKey,
        waterMl,
        waterGoalMl,
        mood: payload.mood,
        moodNote,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        waterMl,
        waterGoalMl,
        mood: payload.mood,
        moodNote,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  // Mirror today's summary onto claimed public handle profile so friends see live progress
  if (myHandle && dateKey === getTodayKey()) {
    const handlePath = `handles/${myHandle.handle}`;
    const displayName = clampString(
      user.displayName || (user.email ? user.email.split('@')[0] : myHandle.displayName),
      LIMITS.displayNameMax
    );
    try {
      await updateDoc(doc(db, 'handles', myHandle.handle), {
        displayName,
        photoURL: sanitizePhotoUrl(user.photoURL),
        waterMl,
        waterGoalMl,
        mood: payload.mood,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, handlePath);
    }
  }
}

export async function createDailyTask(
  uid: string,
  payload: { title: string; dateKey: string; priority: TaskPriority }
): Promise<void> {
  const path = `users/${uid}/tasks`;
  const title = clampString(payload.title, LIMITS.taskTitleMax);
  if (!title) {
    throw new Error('Enter a task title first.');
  }

  try {
    await addDoc(collection(db, 'users', uid, 'tasks'), {
      ownerId: uid,
      title,
      dateKey: payload.dateKey,
      completed: false,
      priority: payload.priority,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDailyTask(
  uid: string,
  taskId: string,
  payload: { title: string; dateKey: string; completed: boolean; priority: TaskPriority }
): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  const title = clampString(payload.title, LIMITS.taskTitleMax);
  if (!title) {
    throw new Error('Task title cannot be empty.');
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      title,
      dateKey: payload.dateKey,
      completed: Boolean(payload.completed),
      priority: payload.priority,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeDailyTask(uid: string, taskId: string): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchMyHandle(uid: string): Promise<HandleProfile | null> {
  const path = 'handles';
  try {
    const q = query(collection(db, path), where('uid', '==', uid), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs[0].data() as HandleProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function claimUserHandle(
  user: User,
  rawHandle: string,
  todayLog: DailyLog | null
): Promise<HandleProfile> {
  const handle = sanitizeHandle(rawHandle);
  if (handle.length < LIMITS.handleMin || !HANDLE_PATTERN.test(handle)) {
    throw new Error('User ID must be 3–32 characters using only lowercase letters, numbers, and underscores.');
  }

  const ref = doc(db, 'handles', handle);
  const path = `handles/${handle}`;
  const existing = await getDoc(ref);
  if (existing.exists()) {
    const data = existing.data() as HandleProfile;
    if (data.uid !== user.uid) {
      throw new Error(`@${handle} is already taken. Try another User ID.`);
    }
    return data;
  }

  const displayName = clampString(
    user.displayName || (user.email ? user.email.split('@')[0] : handle),
    LIMITS.displayNameMax
  );
  const photoURL = sanitizePhotoUrl(user.photoURL);
  const waterMl = todayLog ? todayLog.waterMl : 0;
  const waterGoalMl = todayLog ? todayLog.waterGoalMl : LIMITS.waterGoalDefault;
  const mood: MoodValue = todayLog ? todayLog.mood : '';

  try {
    await setDoc(ref, {
      uid: user.uid,
      handle,
      displayName,
      photoURL,
      waterMl,
      waterGoalMl,
      mood,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const fresh = await getDoc(ref);
    return fresh.data() as HandleProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function lookupHandleProfile(rawHandle: string): Promise<HandleProfile | null> {
  const handle = sanitizeHandle(rawHandle);
  if (handle.length < LIMITS.handleMin || !HANDLE_PATTERN.test(handle)) {
    throw new Error('Enter a valid User ID (3–32 lowercase letters, numbers, or underscores).');
  }
  const path = `handles/${handle}`;
  try {
    const snap = await getDoc(doc(db, 'handles', handle));
    return snap.exists() ? (snap.data() as HandleProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function addFriendByHandle(
  uid: string,
  rawHandle: string
): Promise<HandleProfile> {
  const profile = await lookupHandleProfile(rawHandle);
  if (!profile) {
    throw new Error(`No user found with ID @${sanitizeHandle(rawHandle)}.`);
  }
  if (profile.uid === uid) {
    throw new Error('That is your own User ID.');
  }

  const path = `users/${uid}/friends/${profile.handle}`;
  try {
    await setDoc(doc(db, 'users', uid, 'friends', profile.handle), {
      ownerId: uid,
      friendHandle: profile.handle,
      friendUid: profile.uid,
      addedAt: serverTimestamp(),
    });
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeFriend(uid: string, friendHandle: string): Promise<void> {
  const path = `users/${uid}/friends/${friendHandle}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'friends', friendHandle));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveBroadcastBanner(
  user: User,
  payload: { title: string; message: string; severity: BroadcastSeverity }
): Promise<void> {
  const ref = doc(db, 'settings', 'broadcast');
  const path = 'settings/broadcast';
  const title = clampString(payload.title, LIMITS.broadcastTitleMax);
  const message = clampString(payload.message, LIMITS.broadcastMessageMax);
  const authorName = CREATOR_DISPLAY_NAME;

  if (!title || !message) {
    throw new Error('Title and message are both required.');
  }

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        title,
        message,
        severity: payload.severity,
        authorId: user.uid,
        authorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title,
        message,
        severity: payload.severity,
        authorId: user.uid,
        authorName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createCreatorUpdate(
  user: User,
  payload: { title: string; body: string; category: UpdateCategory; pinned: boolean }
): Promise<void> {
  const path = 'updates';
  const title = clampString(payload.title, LIMITS.updateTitleMax);
  const body = clampString(payload.body, LIMITS.updateBodyMax);
  const authorName = CREATOR_DISPLAY_NAME;

  if (!title || !body) {
    throw new Error('Title and update details are required.');
  }

  try {
    await addDoc(collection(db, 'updates'), {
      title,
      body,
      category: payload.category,
      audience: 'all',
      pinned: Boolean(payload.pinned),
      authorId: user.uid,
      authorName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCreatorUpdate(
  user: User,
  updateId: string,
  payload: { title: string; body: string; category: UpdateCategory; pinned: boolean }
): Promise<void> {
  const path = `updates/${updateId}`;
  const title = clampString(payload.title, LIMITS.updateTitleMax);
  const body = clampString(payload.body, LIMITS.updateBodyMax);
  const authorName = CREATOR_DISPLAY_NAME;

  if (!title || !body) {
    throw new Error('Title and update details are required.');
  }

  try {
    await updateDoc(doc(db, 'updates', updateId), {
      title,
      body,
      category: payload.category,
      audience: 'all',
      pinned: Boolean(payload.pinned),
      authorName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeCreatorUpdate(updateId: string): Promise<void> {
  const path = `updates/${updateId}`;
  try {
    await deleteDoc(doc(db, 'updates', updateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
