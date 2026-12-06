import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, ImagePlus, MessageCircle, Pencil, ThumbsUp, Trash2, X } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function formatDate(dateString) {
  if (!dateString) return '';
  return new Date(dateString).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function PostCard({
  post,
  onUpdated,
  onDeleted,
  onUnbookmarked,
  showDetailsLink = true,
}) {
  const { user } = useAuth();
  const postAuthor = typeof post.user === 'object' && post.user !== null ? post.user : null;
  const postAuthorId = postAuthor?._id || postAuthor?.id || post.user;
  const currentUserId = user?._id || user?.id;
  const isOwner = Boolean(currentUserId && postAuthorId && currentUserId === postAuthorId);

  const [isEditing, setIsEditing] = useState(false);
  const [editBody, setEditBody] = useState(post.body || '');
  const [editImage, setEditImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [liking, setLiking] = useState(false);
  const [bookmarking, setBookmarking] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const postId = post._id || post.id;

  const isLiked = Boolean(
    post.liked ??
      (Array.isArray(post.likes) && currentUserId && post.likes.includes(currentUserId))
  );
  const likesCount = post.likesCount ?? (Array.isArray(post.likes) ? post.likes.length : 0);
  const isBookmarked = Boolean(post.bookmarked);

  const startEdit = () => {
    setEditBody(post.body || '');
    setEditImage(null);
    setPreviewUrl('');
    setError('');
    setIsEditing(true);
  };

  const cancelEdit = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setEditImage(null);
    setError('');
    setIsEditing(false);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setEditImage(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError('');

    if (!editBody.trim() && !editImage && !post.image) {
      setError('Post cannot be empty.');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('body', editBody.trim());
      if (editImage) {
        formData.append('image', editImage);
      }
      const res = await api.put(`/posts/${postId}`, formData);
      const updated = res.data?.data?.post;
      if (updated) {
        onUpdated?.({
          ...post,
          ...updated,
          user: postAuthor || user,
        });
      }
      cancelEdit();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update post.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/posts/${postId}`);
      onDeleted?.(postId);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete post.'));
      setDeleting(false);
    }
  };

  const handleToggleLike = async () => {
    if (liking) return;
    setLiking(true);
    try {
      const res = await api.put(`/posts/${postId}/like`);
      const { liked, likesCount: nextCount } = res.data?.data || {};
      const nextLikes = Array.isArray(post.likes)
        ? liked
          ? Array.from(new Set([...post.likes, currentUserId].filter(Boolean)))
          : post.likes.filter((id) => id !== currentUserId)
        : [];
      onUpdated?.({
        ...post,
        liked,
        likes: nextLikes,
        likesCount: typeof nextCount === 'number' ? nextCount : likesCount,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to toggle like.'));
    } finally {
      setLiking(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (bookmarking) return;
    setBookmarking(true);
    try {
      const res = await api.put(`/posts/${postId}/bookmark`);
      const { bookmarked } = res.data?.data || {};
      const nextBookmarked = typeof bookmarked === 'boolean' ? bookmarked : !isBookmarked;
      onUpdated?.({
        ...post,
        bookmarked: nextBookmarked,
      });
      if (!nextBookmarked) {
        onUnbookmarked?.(postId);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to toggle bookmark.'));
    } finally {
      setBookmarking(false);
    }
  };

  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5">
          {postAuthor?.photo ? (
            <img
              src={postAuthor.photo}
              alt={postAuthor.name || 'Author'}
              className="h-11 w-11 rounded-full border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-base font-bold text-blue-700">
              {(postAuthor?.name || 'U').charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <p className="text-[15px] font-bold text-slate-900">{postAuthor?.name || 'User'}</p>
            <p className="text-xs text-slate-500">
              {postAuthor?.username ? `@${postAuthor.username} · ` : ''}
              {formatDate(post.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleToggleBookmark}
            disabled={bookmarking}
            title={isBookmarked ? 'Remove from Saved' : 'Save post'}
            className={`rounded-lg p-2 transition disabled:opacity-50 ${
              isBookmarked
                ? 'bg-blue-50 text-blue-600'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>

          {isOwner && !isEditing && (
            <>
              <button
                type="button"
                onClick={startEdit}
                title="Edit post"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-blue-600"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                title="Delete post"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {isEditing ? (
        <form onSubmit={handleUpdate} className="mt-4 space-y-3">
          <textarea
            rows={3}
            value={editBody}
            onChange={(e) => setEditBody(e.target.value)}
            className="w-full resize-none rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          />

          {(previewUrl || post.image) && (
            <div className="relative inline-block">
              <img
                src={previewUrl || post.image}
                alt="Post"
                className="max-h-64 rounded-xl border border-slate-200 object-contain"
              />
              {previewUrl && (
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(previewUrl);
                    setPreviewUrl('');
                    setEditImage(null);
                    if (fileRef.current) fileRef.current.value = '';
                  }}
                  className="absolute right-2 top-2 rounded-full bg-slate-900/75 p-1 text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <ImagePlus className="h-4 w-4 text-blue-600" />
              <span>Change Photo</span>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cancelEdit}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="mt-4 space-y-3.5">
          {post.body && (
            <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-slate-800">
              {post.body}
            </p>
          )}
          {post.image && (
            <img
              src={post.image}
              alt="Post attachment"
              className="max-h-[460px] w-full rounded-xl border border-slate-100 bg-slate-50 object-contain"
            />
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleLike}
            disabled={liking}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
              isLiked
                ? 'bg-blue-50 text-blue-600'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <ThumbsUp className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
            <span>{likesCount} {likesCount === 1 ? 'Like' : 'Likes'}</span>
          </button>

          {showDetailsLink ? (
            <Link
              to={`/posts/${postId}`}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-blue-600"
            >
              <MessageCircle className="h-4 w-4" />
              <span>
                {post.commentsCount ?? 0} {post.commentsCount === 1 ? 'Comment' : 'Comments'}
              </span>
            </Link>
          ) : (
            <span className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-600">
              <MessageCircle className="h-4 w-4" />
              <span>
                {post.commentsCount ?? 0} {post.commentsCount === 1 ? 'Comment' : 'Comments'}
              </span>
            </span>
          )}
        </div>

        {showDetailsLink && (
          <Link
            to={`/posts/${postId}`}
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            View Details →
          </Link>
        )}
      </div>
    </article>
  );
}
