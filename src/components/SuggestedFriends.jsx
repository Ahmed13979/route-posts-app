import { useCallback, useEffect, useState } from 'react';
import { Search, UserCheck, UserPlus, Users } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';

export default function SuggestedFriends() {
  const [suggestions, setSuggestions] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingIds, setPendingIds] = useState({});

  const fetchSuggestions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/users/suggestions', { params: { limit: 10 } });
      const list = res.data?.data?.suggestions || [];
      setSuggestions(list.map((u) => ({ ...u, isFollowing: Boolean(u.isFollowing) })));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load suggestions.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSuggestions();
  }, [fetchSuggestions]);

  const handleToggleFollow = async (targetUser) => {
    const targetId = targetUser._id || targetUser.id;
    setPendingIds((prev) => ({ ...prev, [targetId]: true }));
    try {
      const res = await api.put(`/users/${targetId}/follow`);
      const { following, followersCount } = res.data?.data || {};
      setSuggestions((prev) =>
        prev.map((u) =>
          (u._id || u.id) === targetId
            ? {
                ...u,
                isFollowing: typeof following === 'boolean' ? following : !u.isFollowing,
                followersCount:
                  typeof followersCount === 'number' ? followersCount : u.followersCount,
              }
            : u
        )
      );
      window.dispatchEvent(new Event('follow-updated'));
    } catch {
      // ignore transient toggle error
    } finally {
      setPendingIds((prev) => ({ ...prev, [targetId]: false }));
    }
  };

  const query = search.trim().toLowerCase();
  const filtered = suggestions.filter((u) => {
    if (!query) return true;
    return (
      u.name?.toLowerCase().includes(query) ||
      u.username?.toLowerCase().includes(query)
    );
  });

  return (
    <aside className="lg:sticky lg:top-24">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Suggested Friends</h2>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
            {filtered.length}
          </span>
        </div>

        <div className="relative mb-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search friends..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {error && (
          <p className="py-2 text-xs text-rose-600">{error}</p>
        )}

        {loading ? (
          <div className="flex justify-center py-8">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No matching friends found.
          </p>
        ) : (
          <div className="space-y-3">
            {filtered.slice(0, 6).map((friend) => {
              const id = friend._id || friend.id;
              const isBusy = Boolean(pendingIds[id]);
              return (
                <div
                  key={id}
                  className="rounded-xl border border-slate-100 bg-slate-50/40 p-3.5 transition hover:border-slate-200 hover:bg-white"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      {friend.photo ? (
                        <img
                          src={friend.photo}
                          alt={friend.name || 'Friend'}
                          className="h-11 w-11 shrink-0 rounded-full border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                          {(friend.name || 'U').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-bold text-slate-900">
                          {friend.name}
                        </p>
                        {friend.username && (
                          <p className="truncate text-xs text-slate-500">
                            @{friend.username}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleFollow(friend)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                        friend.isFollowing
                          ? 'bg-slate-200/80 text-slate-700 hover:bg-slate-200'
                          : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                      }`}
                    >
                      {friend.isFollowing ? (
                        <>
                          <UserCheck className="h-4 w-4" />
                          <span>Following</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-4 w-4" />
                          <span>Follow</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-2.5">
                    <span className="inline-block rounded-full bg-slate-100 px-3 py-0.5 text-xs font-medium text-slate-600">
                      {friend.followersCount ?? 0} followers
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
