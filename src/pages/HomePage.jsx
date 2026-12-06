import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { getApiErrorMessage } from '../api/client';
import CreatePostForm from '../components/CreatePostForm';
import PostCard from '../components/PostCard';

const TAB_CONFIG = {
  feed: {
    emptyMessage: 'No posts yet. Be the first one to publish.',
    showComposer: true,
  },
  'my-posts': {
    emptyMessage: "You haven't published any posts yet.",
    showComposer: true,
  },
  community: {
    emptyMessage: 'No community posts yet.',
    showComposer: true,
  },
  saved: {
    emptyMessage: 'No saved posts yet. Bookmark any post to see it here.',
    showComposer: false,
  },
};

export default function HomePage() {
  const [searchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') || 'feed';
  const activeTab = TAB_CONFIG[rawTab] ? rawTab : 'feed';

  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const fetchPosts = useCallback(async (pageNum = 1, append = false, tab = activeTab) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    setError('');
    try {
      let res;
      let fetched = [];
      if (tab === 'saved') {
        res = await api.get('/users/bookmarks', { params: { page: pageNum, limit: 20 } });
        fetched = res.data?.data?.bookmarks || [];
      } else if (tab === 'my-posts') {
        res = await api.get('/posts/feed', { params: { only: 'me', page: pageNum, limit: 20 } });
        fetched = res.data?.data?.posts || [];
      } else if (tab === 'community') {
        res = await api.get('/posts', { params: { page: pageNum, limit: 20 } });
        fetched = res.data?.data?.posts || [];
      } else {
        res = await api.get('/posts/feed', { params: { only: 'following', page: pageNum, limit: 20 } });
        fetched = res.data?.data?.posts || [];
      }

      const pagination = res.data?.meta?.pagination;
      setPosts((prev) => (append ? [...prev, ...fetched] : fetched));
      setPage(pageNum);
      setHasMore(
        pagination ? pagination.currentPage < pagination.numberOfPages : fetched.length === 20
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load posts.'));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchPosts(1, false, activeTab);
  }, [fetchPosts, activeTab]);

  useEffect(() => {
    if (activeTab !== 'feed') return undefined;
    const onFollowUpdated = () => fetchPosts(1, false, 'feed');
    window.addEventListener('follow-updated', onFollowUpdated);
    return () => window.removeEventListener('follow-updated', onFollowUpdated);
  }, [activeTab, fetchPosts]);

  const handlePostCreated = (newPost) => {
    setPosts((prev) => [newPost, ...prev]);
  };

  const handlePostUpdated = (updatedPost) => {
    const updatedId = updatedPost._id || updatedPost.id;
    setPosts((prev) =>
      prev.map((p) => ((p._id || p.id) === updatedId ? updatedPost : p))
    );
  };

  const handlePostDeleted = (deletedId) => {
    setPosts((prev) => prev.filter((p) => (p._id || p.id) !== deletedId));
  };

  const handleUnbookmarked = (postId) => {
    if (activeTab === 'saved') {
      setPosts((prev) => prev.filter((p) => (p._id || p.id) !== postId));
    }
  };

  const config = TAB_CONFIG[activeTab];

  return (
    <div className="space-y-4">
      {config.showComposer && <CreatePostForm onPostCreated={handlePostCreated} />}

      {activeTab === 'saved' && (
        <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-xs">
          <h1 className="text-base font-bold text-slate-900">Saved Posts</h1>
          <p className="text-xs text-slate-500">Posts you bookmarked for later.</p>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500 shadow-xs">
          {config.emptyMessage}
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard
              key={post._id || post.id}
              post={post}
              onUpdated={handlePostUpdated}
              onDeleted={handlePostDeleted}
              onUnbookmarked={handleUnbookmarked}
            />
          ))}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => fetchPosts(page + 1, true, activeTab)}
                disabled={loadingMore}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60"
              >
                {loadingMore ? 'Loading...' : 'Load More Posts'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
