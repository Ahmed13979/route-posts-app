import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import { formatDate } from '../components/PostCard';

function getNotificationText(notif) {
  if (notif.message) return notif.message;
  const actorName = notif.actor?.name || 'Someone';
  switch (notif.type) {
    case 'like':
      return `${actorName} liked your post`;
    case 'comment':
      return `${actorName} commented on your post`;
    case 'reply':
      return `${actorName} replied to your comment`;
    case 'follow':
      return `${actorName} started following you`;
    case 'share':
      return `${actorName} shared your post`;
    case 'mention':
      return `${actorName} mentioned you`;
    default:
      return `${actorName} interacted with you`;
  }
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState('');

  const notifyBadgeRefresh = () => {
    window.dispatchEvent(new Event('notifications-updated'));
  };

  const fetchNotifications = useCallback(async (pageNum = 1, append = false, onlyUnread = unreadOnly) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    setError('');
    try {
      const res = await api.get('/notifications', {
        params: { unread: onlyUnread, page: pageNum, limit: 20 },
      });
      const fetched = res.data?.data?.notifications || [];
      const pagination = res.data?.meta?.pagination;
      setNotifications((prev) => (append ? [...prev, ...fetched] : fetched));
      setPage(pageNum);
      setHasMore(
        pagination ? pagination.currentPage < pagination.numberOfPages : false
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load notifications.'));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    fetchNotifications(1, false, unreadOnly);
  }, [fetchNotifications, unreadOnly]);

  const handleMarkOneRead = async (notif) => {
    const id = notif._id || notif.id;
    if (notif.isRead) return;
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => ((n._id || n.id) === id ? { ...n, isRead: true } : n))
      );
      notifyBadgeRefresh();
    } catch {
      // ignore non-critical mark read failure
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      notifyBadgeRefresh();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to mark all notifications as read.'));
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">Notifications</h1>
              <p className="text-xs text-slate-500">Stay updated with likes, comments, and followers.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setUnreadOnly(false)}
                className={`rounded-lg px-3 py-1.5 transition ${
                  !unreadOnly ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setUnreadOnly(true)}
                className={`rounded-lg px-3 py-1.5 transition ${
                  unreadOnly ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'
                }`}
              >
                Unread
              </button>
            </div>

            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={markingAll || notifications.length === 0}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <CheckCheck className="h-4 w-4 text-blue-600" />
              <span>{markingAll ? 'Marking...' : 'Mark all read'}</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : notifications.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500 shadow-xs">
          {unreadOnly ? 'No unread notifications.' : 'No notifications yet.'}
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((notif) => {
            const id = notif._id || notif.id;
            const postId =
              notif.entityType === 'post' || notif.post
                ? notif.post?._id || notif.post || notif.entityId
                : null;

            const content = (
              <div
                onClick={() => handleMarkOneRead(notif)}
                className={`flex items-start justify-between gap-3 rounded-2xl border p-4 transition ${
                  notif.isRead
                    ? 'border-slate-200/80 bg-white'
                    : 'border-blue-200 bg-blue-50/40'
                } hover:bg-slate-50`}
              >
                <div className="flex items-start gap-3">
                  {notif.actor?.photo ? (
                    <img
                      src={notif.actor.photo}
                      alt={notif.actor.name || 'User'}
                      className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                      {(notif.actor?.name || 'N').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      {getNotificationText(notif)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatDate(notif.createdAt)}
                    </p>
                  </div>
                </div>

                {!notif.isRead && (
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-600" />
                )}
              </div>
            );

            return postId ? (
              <Link key={id} to={`/posts/${postId}`} className="block">
                {content}
              </Link>
            ) : (
              <div key={id} className="cursor-pointer">
                {content}
              </div>
            );
          })}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => fetchNotifications(page + 1, true, unreadOnly)}
                disabled={loadingMore}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 disabled:opacity-60"
              >
                {loadingMore ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
