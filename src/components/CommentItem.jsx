import { useRef, useState } from 'react';
import { ImagePlus, Pencil, Trash2, X } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDate } from './PostCard';

export default function CommentItem({ postId, postOwnerId, comment, onUpdated, onDeleted }) {
  const { user } = useAuth();
  const creator = comment.commentCreator;
  const creatorId = creator?._id || creator?.id || creator;
  const currentUserId = user?._id || user?.id;

  const isCommentOwner = Boolean(currentUserId && creatorId && currentUserId === creatorId);
  const canDelete = isCommentOwner || Boolean(currentUserId && postOwnerId && currentUserId === postOwnerId);

  const [isEditing, setIsEditing] = useState(false);
  const [content, setContent] = useState(comment.content || '');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const commentId = comment._id || comment.id;

  const startEdit = () => {
    setContent(comment.content || '');
    setImageFile(null);
    setPreviewUrl('');
    setError('');
    setIsEditing(true);
  };

  const cancelEdit = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setImageFile(null);
    setError('');
    setIsEditing(false);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError('');

    if (!content.trim() && !imageFile && !comment.image) {
      setError('Comment cannot be empty.');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('content', content.trim());
      if (imageFile) formData.append('image', imageFile);

      const res = await api.put(`/posts/${postId}/comments/${commentId}`, formData);
      const updated = res.data?.data?.comment;
      if (updated) {
        onUpdated?.({
          ...comment,
          ...updated,
          commentCreator: updated.commentCreator || creator,
        });
      }
      cancelEdit();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update comment.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this comment?')) return;
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/posts/${postId}/comments/${commentId}`);
      onDeleted?.(commentId);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete comment.'));
      setDeleting(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {creator?.photo ? (
            <img
              src={creator.photo}
              alt={creator.name || 'Commenter'}
              className="h-8 w-8 rounded-full border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
              {(creator?.name || 'U').charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <p className="text-sm font-semibold text-slate-900">{creator?.name || 'User'}</p>
            <p className="text-xs text-slate-500">
              {creator?.username ? `@${creator.username} · ` : ''}
              {formatDate(comment.createdAt)}
            </p>
          </div>
        </div>

        {(isCommentOwner || canDelete) && !isEditing && (
          <div className="flex items-center gap-1">
            {isCommentOwner && (
              <button
                type="button"
                onClick={startEdit}
                title="Edit comment"
                className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-200/70 hover:text-blue-600"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                title="Delete comment"
                className="rounded-md p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {error && (
        <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>
      )}

      {isEditing ? (
        <form onSubmit={handleUpdate} className="mt-3 space-y-2.5">
          <textarea
            rows={2}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          />

          {(previewUrl || comment.image) && (
            <div className="relative inline-block">
              <img
                src={previewUrl || comment.image}
                alt="Comment attachment"
                className="max-h-40 rounded-lg border border-slate-200 object-contain"
              />
              {previewUrl && (
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(previewUrl);
                    setPreviewUrl('');
                    setImageFile(null);
                    if (fileRef.current) fileRef.current.value = '';
                  }}
                  className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/75 p-1 text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <ImagePlus className="h-3.5 w-3.5 text-blue-600" />
              <span>Photo</span>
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
                className="rounded-md border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="mt-2.5 space-y-2 pl-10">
          {comment.content && (
            <p className="whitespace-pre-wrap text-sm text-slate-800">{comment.content}</p>
          )}
          {comment.image && (
            <img
              src={comment.image}
              alt="Comment attachment"
              className="max-h-56 rounded-lg border border-slate-200 object-contain"
            />
          )}
        </div>
      )}
    </div>
  );
}
