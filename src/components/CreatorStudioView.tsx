import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Mail,
  Pencil,
  Pin,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  createCreatorUpdate,
  removeCreatorUpdate,
  saveBroadcastBanner,
  updateCreatorUpdate,
} from '../lib/dataService';
import { fetchOtpStatus } from '../lib/otpApi';
import { formatTimestamp, LIMITS } from '../types/app';
import type {
  BroadcastSeverity,
  BroadcastSetting,
  CreatorUpdate,
  OtpStatusResponse,
  UpdateCategory,
} from '../types/app';

interface CreatorStudioViewProps {
  user: User;
  broadcast: BroadcastSetting | null;
  updates: CreatorUpdate[];
}

export function CreatorStudioView({ user, broadcast, updates }: CreatorStudioViewProps) {
  const [bannerTitle, setBannerTitle] = useState(broadcast?.title || '');
  const [bannerMessage, setBannerMessage] = useState(broadcast?.message || '');
  const [bannerSeverity, setBannerSeverity] = useState<BroadcastSeverity>(broadcast?.severity || 'highlight');
  const [savingBanner, setSavingBanner] = useState(false);
  const [bannerSavedNotice, setBannerSavedNotice] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const [editingUpdate, setEditingUpdate] = useState<CreatorUpdate | null>(null);
  const [updateTitle, setUpdateTitle] = useState('');
  const [updateBody, setUpdateBody] = useState('');
  const [updateCategory, setUpdateCategory] = useState<UpdateCategory>('announcement');
  const [updatePinned, setUpdatePinned] = useState(false);
  const [publishingUpdate, setPublishingUpdate] = useState(false);
  const [updateNotice, setUpdateNotice] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const [emailStatus, setEmailStatus] = useState<OtpStatusResponse | null>(null);

  useEffect(() => {
    if (broadcast) {
      setBannerTitle(broadcast.title);
      setBannerMessage(broadcast.message);
      setBannerSeverity(broadcast.severity);
    }
  }, [broadcast]);

  useEffect(() => {
    let active = true;
    fetchOtpStatus()
      .then((info) => {
        if (active) setEmailStatus(info);
      })
      .catch(() => {
        if (active) setEmailStatus(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveBanner = async (event: React.FormEvent) => {
    event.preventDefault();
    setBannerError(null);
    setBannerSavedNotice(null);
    setSavingBanner(true);
    try {
      await saveBroadcastBanner(user, {
        title: bannerTitle,
        message: bannerMessage,
        severity: bannerSeverity,
      });
      setBannerSavedNotice('Live banner updated for all connected users.');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to save broadcast banner.');
    } finally {
      setSavingBanner(false);
    }
  };

  const resetUpdateForm = () => {
    setEditingUpdate(null);
    setUpdateTitle('');
    setUpdateBody('');
    setUpdateCategory('announcement');
    setUpdatePinned(false);
    setUpdateError(null);
  };

  const handlePublishUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    setUpdateError(null);
    setUpdateNotice(null);
    setPublishingUpdate(true);
    try {
      if (editingUpdate) {
        await updateCreatorUpdate(user, editingUpdate.id, {
          title: updateTitle,
          body: updateBody,
          category: updateCategory,
          pinned: updatePinned,
        });
        setUpdateNotice('Update edited and synced live to every member.');
      } else {
        await createCreatorUpdate(user, {
          title: updateTitle,
          body: updateBody,
          category: updateCategory,
          pinned: updatePinned,
        });
        setUpdateNotice('Published! Every signed-in user can now see this update.');
      }
      resetUpdateForm();
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : 'Unable to publish update.');
    } finally {
      setPublishingUpdate(false);
    }
  };

  const startEdit = (item: CreatorUpdate) => {
    setEditingUpdate(item);
    setUpdateTitle(item.title);
    setUpdateBody(item.body);
    setUpdateCategory(item.category);
    setUpdatePinned(item.pinned);
    setUpdateNotice(null);
    setUpdateError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTogglePin = async (item: CreatorUpdate) => {
    setUpdateError(null);
    try {
      await updateCreatorUpdate(user, item.id, {
        title: item.title,
        body: item.body,
        category: item.category,
        pinned: !item.pinned,
      });
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : 'Unable to update pin state.');
    }
  };

  const handleDelete = async (updateId: string) => {
    setUpdateError(null);
    try {
      await removeCreatorUpdate(updateId);
      if (editingUpdate?.id === updateId) resetUpdateForm();
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : 'Unable to delete update.');
    }
  };

  const sortedUpdates = [...updates].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    const aMs = a.createdAt ? a.createdAt.toMillis() : Date.now();
    const bMs = b.createdAt ? b.createdAt.toMillis() : Date.now();
    return bMs - aMs;
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-100">Creator Studio</h2>
        <p className="text-sm text-slate-400 mt-1">
          Changes published here broadcast immediately to every signed-in Daily Flow user without redeploying GitHub.
        </p>
      </div>

      <section className="rounded-2xl bg-[#0b1120]/95 border border-slate-800 p-5 flex flex-col sm:flex-row sm:items-start gap-3.5">
        <Mail className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-100">Gmail OTP delivery</h3>
            {emailStatus?.emailDeliveryConfigured ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Active ({emailStatus.provider})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-300">
                <AlertCircle className="w-3.5 h-3.5" />
                Preview mode
              </span>
            )}
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            {emailStatus?.emailDeliveryConfigured
              ? 'Verification codes are actively sent to users’ Gmail inboxes.'
              : 'Add GMAIL_USER and GMAIL_APP_PASSWORD (or RESEND_API_KEY) in Secrets to deliver real Gmail OTP codes.'}
          </p>
        </div>
      </section>

      <section className="relative rounded-2xl bg-[#0b1120]/95 border border-slate-800 overflow-hidden p-5 sm:p-6 space-y-5">
        <div className="absolute inset-x-0 top-0 h-[2px] dailyflow-gradient-bar" aria-hidden="true" />
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-100">
              {editingUpdate ? 'Edit live update' : 'Publish live update to all users'}
            </h3>
            <p className="text-sm text-slate-400 mt-0.5">Visible immediately inside every member’s Updates tab.</p>
          </div>
          {editingUpdate && (
            <button
              type="button"
              onClick={resetUpdateForm}
              className="p-1.5 text-slate-400 hover:text-white rounded-md cursor-pointer"
              aria-label="Cancel editing update"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handlePublishUpdate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="update-title" className="block text-sm font-medium text-slate-300 mb-1.5">
                Update headline
              </label>
              <input
                id="update-title"
                type="text"
                maxLength={LIMITS.updateTitleMax}
                value={updateTitle}
                onChange={(e) => setUpdateTitle(e.target.value)}
                placeholder="Example: New Sakura blossom theme unlocked!"
                className="w-full h-10 px-3 text-sm bg-[#0f172a] border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
                required
              />
            </div>
            <div>
              <label htmlFor="update-category" className="block text-sm font-medium text-slate-300 mb-1.5">
                Category
              </label>
              <select
                id="update-category"
                value={updateCategory}
                onChange={(e) => setUpdateCategory(e.target.value as UpdateCategory)}
                className="w-full h-10 px-3 text-sm bg-[#0f172a] border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
              >
                <option value="announcement">Announcement</option>
                <option value="release">Release</option>
                <option value="maintenance">Maintenance</option>
                <option value="guide">Guide</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="update-body" className="block text-sm font-medium text-slate-300 mb-1.5">
              Details
            </label>
            <textarea
              id="update-body"
              rows={4}
              maxLength={LIMITS.updateBodyMax}
              value={updateBody}
              onChange={(e) => setUpdateBody(e.target.value)}
              placeholder="Write the update message everyone should receive..."
              className="w-full px-3 py-2 text-sm bg-[#0f172a] border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
              required
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={updatePinned}
                onChange={(e) => setUpdatePinned(e.target.checked)}
                className="w-4 h-4 rounded border-slate-600 bg-slate-900 text-blue-500"
              />
              Pin to top of every user’s feed
            </label>
            <button
              type="submit"
              disabled={publishingUpdate}
              className="h-10 px-5 inline-flex items-center gap-2 text-sm font-semibold text-white dailyflow-gradient-btn rounded-xl disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {editingUpdate ? <CheckCircle2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {publishingUpdate ? 'Publishing' : editingUpdate ? 'Save changes' : 'Publish to all users'}
            </button>
          </div>

          {updateNotice && <p className="text-sm text-emerald-300 font-medium">{updateNotice}</p>}
          {updateError && <p className="text-sm text-rose-300">{updateError}</p>}
        </form>
      </section>

      <section className="rounded-2xl bg-[#0b1120]/95 border border-slate-800 p-5 sm:p-6 space-y-5">
        <div>
          <h3 className="text-lg font-bold text-slate-100">Pinned global banner</h3>
          <p className="text-sm text-slate-400 mt-0.5">Displays across every user’s Daily Flow header when set.</p>
        </div>
        <form onSubmit={handleSaveBanner} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="banner-title" className="block text-sm font-medium text-slate-300 mb-1.5">
                Banner title
              </label>
              <input
                id="banner-title"
                type="text"
                maxLength={LIMITS.broadcastTitleMax}
                value={bannerTitle}
                onChange={(e) => setBannerTitle(e.target.value)}
                placeholder="Example: Hydration challenge starts today"
                className="w-full h-10 px-3 text-sm bg-[#0f172a] border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
                required
              />
            </div>
            <div>
              <label htmlFor="banner-severity" className="block text-sm font-medium text-slate-300 mb-1.5">
                Tone
              </label>
              <select
                id="banner-severity"
                value={bannerSeverity}
                onChange={(e) => setBannerSeverity(e.target.value as BroadcastSeverity)}
                className="w-full h-10 px-3 text-sm bg-[#0f172a] border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
              >
                <option value="info">Standard</option>
                <option value="highlight">Highlight</option>
                <option value="alert">Important Alert</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="banner-message" className="block text-sm font-medium text-slate-300 mb-1.5">
              Banner message
            </label>
            <textarea
              id="banner-message"
              rows={2}
              maxLength={LIMITS.broadcastMessageMax}
              value={bannerMessage}
              onChange={(e) => setBannerMessage(e.target.value)}
              placeholder="Write a short global announcement..."
              className="w-full px-3 py-2 text-sm bg-[#0f172a] border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
              required
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="text-sm">
              {bannerSavedNotice && <span className="text-emerald-300 font-medium">{bannerSavedNotice}</span>}
              {bannerError && <span className="text-rose-300">{bannerError}</span>}
            </div>
            <button
              type="submit"
              disabled={savingBanner}
              className="h-10 px-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-950 bg-slate-100 rounded-xl hover:bg-white disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {savingBanner ? 'Updating' : 'Update banner'}
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <h3 className="text-lg font-bold text-slate-100">Published updates ({sortedUpdates.length})</h3>
        {sortedUpdates.length === 0 ? (
          <div className="rounded-2xl bg-[#0b1120]/95 border border-slate-800 p-8 text-center text-sm text-slate-400">
            No updates published yet.
          </div>
        ) : (
          <div className="rounded-2xl bg-[#0b1120]/95 border border-slate-800 divide-y divide-slate-800">
            {sortedUpdates.map((item) => (
              <div key={item.id} className="p-5 flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
                    <span className="capitalize font-medium text-slate-200">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatTimestamp(item.createdAt)}</span>
                    {item.pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-sky-300 font-medium">Pinned</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-100">{item.title}</p>
                  <p className="text-sm text-slate-400 line-clamp-2">{item.body}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleTogglePin(item)}
                    className={`p-2 rounded-lg cursor-pointer ${
                      item.pinned ? 'text-sky-300 bg-sky-500/15' : 'text-slate-400 hover:text-white'
                    }`}
                    aria-label={item.pinned ? `Unpin ${item.title}` : `Pin ${item.title}`}
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                    aria-label={`Edit ${item.title}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    className="p-2 text-slate-400 hover:text-rose-400 rounded-lg cursor-pointer"
                    aria-label={`Delete ${item.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
