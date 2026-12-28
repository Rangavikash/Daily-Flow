import { useMemo, useState } from 'react';
import { AlertCircle, Info, Pin, Radio, Search } from 'lucide-react';
import { formatTimestamp } from '../types/app';
import type { BroadcastSetting, CreatorUpdate, UpdateCategory } from '../types/app';

interface FeedViewProps {
  broadcast: BroadcastSetting | null;
  updates: CreatorUpdate[];
  loading: boolean;
  isAdmin: boolean;
  onOpenStudio: () => void;
}

const CATEGORY_LABELS: Record<'all' | UpdateCategory, string> = {
  all: 'All Updates',
  announcement: 'Announcements',
  release: 'Releases',
  maintenance: 'Maintenance',
  guide: 'Guides',
};

export function FeedView({
  broadcast,
  updates,
  loading,
  isAdmin,
  onOpenStudio,
}: FeedViewProps) {
  const [filter, setFilter] = useState<'all' | UpdateCategory>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const queryText = search.trim().toLowerCase();
    return updates
      .filter((item) => (filter === 'all' ? true : item.category === filter))
      .filter((item) => {
        if (!queryText) return true;
        return (
          item.title.toLowerCase().includes(queryText) ||
          item.body.toLowerCase().includes(queryText) ||
          item.authorName.toLowerCase().includes(queryText)
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        const aMs = a.createdAt ? a.createdAt.toMillis() : Date.now();
        const bMs = b.createdAt ? b.createdAt.toMillis() : Date.now();
        return bMs - aMs;
      });
  }, [updates, filter, search]);

  const bannerClasses =
    broadcast?.severity === 'alert'
      ? 'bg-rose-950/35 border-rose-500/40'
      : broadcast?.severity === 'highlight'
      ? 'bg-blue-950/35 border-blue-500/40'
      : 'bg-[#0b1120]/95 border-slate-800';

  const BannerIcon = broadcast?.severity === 'alert' ? AlertCircle : broadcast?.severity === 'highlight' ? Radio : Info;
  const bannerLabel =
    broadcast?.severity === 'alert'
      ? 'Important notice'
      : broadcast?.severity === 'highlight'
      ? 'Live broadcast'
      : 'Creator announcement';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-100">Live Creator Updates</h2>
          <p className="text-sm text-slate-400 mt-1">
            Updates posted by the creator appear here automatically for every connected user.
          </p>
        </div>
        <p className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
          {updates.length} {updates.length === 1 ? 'update' : 'updates'} published
        </p>
      </div>

      {broadcast && (
        <section className={`border rounded-2xl p-5 sm:p-6 ${bannerClasses}`} aria-label="Pinned creator broadcast">
          <div className="flex items-start gap-3.5">
            <BannerIcon className="w-5 h-5 shrink-0 mt-0.5 text-sky-300" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
                <span className="font-semibold text-slate-200">{bannerLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{broadcast.authorName}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatTimestamp(broadcast.updatedAt)}</span>
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-slate-100">{broadcast.title}</h3>
              <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{broadcast.message}</p>
            </div>
          </div>
        </section>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#0b1120] border border-slate-800 rounded-xl overflow-x-auto" role="tablist" aria-label="Filter updates">
          {(Object.keys(CATEGORY_LABELS) as Array<'all' | UpdateCategory>).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === key
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {CATEGORY_LABELS[key]}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search updates"
            aria-label="Search updates"
            className="w-full h-9 pl-9 pr-3 text-sm bg-[#0f172a] border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[1, 2].map((row) => (
            <div key={row} className="bg-[#0b1120] border border-slate-800 rounded-2xl p-6 animate-pulse space-y-3">
              <div className="h-3 w-40 bg-slate-800 rounded" />
              <div className="h-5 w-2/3 bg-slate-800 rounded" />
              <div className="h-4 w-full bg-slate-800/60 rounded" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#0b1120]/95 border border-slate-800 rounded-2xl p-10 text-center space-y-3">
          <Radio className="w-6 h-6 text-slate-500 mx-auto" />
          <h3 className="text-base font-semibold text-slate-100">
            {updates.length === 0 ? 'No creator updates yet' : 'No matching updates'}
          </h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            {updates.length === 0
              ? isAdmin
                ? 'Publish your first update from Creator Studio. Every signed-in member will see it immediately.'
                : 'When the creator posts an announcement, it will appear right here in real time.'
              : 'Try clearing your search or switching the category filter.'}
          </p>
          {isAdmin && updates.length === 0 && (
            <button
              type="button"
              onClick={onOpenStudio}
              className="mt-2 inline-flex items-center px-4 py-2 text-sm font-semibold text-white dailyflow-gradient-btn rounded-xl cursor-pointer"
            >
              Publish First Update
            </button>
          )}
        </div>
      ) : (
        <div className="bg-[#0b1120]/95 border border-slate-800 rounded-2xl divide-y divide-slate-800">
          {filtered.map((item) => (
            <article key={item.id} className="p-5 sm:p-6 space-y-2">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
                <span className="capitalize font-medium text-slate-200">{item.category}</span>
                <span aria-hidden="true">·</span>
                <span>{item.authorName}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatTimestamp(item.createdAt)}</span>
                {item.pinned && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-medium text-sky-300">
                      <Pin className="w-3 h-3" />
                      Pinned
                    </span>
                  </>
                )}
              </div>
              <h3 className="text-lg font-semibold text-slate-100">{item.title}</h3>
              <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{item.body}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
