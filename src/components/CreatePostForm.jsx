import { useRef, useState } from 'react';
import { Globe, Image, Send, X } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function CreatePostForm({ onPostCreated }) {
  const { user } = useAuth();
  const [body, setBody] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : '';

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!body.trim() && !imageFile) {
      setError('Please write something or attach an image.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      if (body.trim()) formData.append('body', body.trim());
      if (imageFile) formData.append('image', imageFile);

      const res = await api.post('/posts', formData);
      const created = res.data?.data?.post;
      if (created) {
        const normalized = {
          ...created,
          user: typeof created.user === 'object' ? created.user : user,
          commentsCount: created.commentsCount ?? 0,
        };
        onPostCreated?.(normalized);
      }
      setBody('');
      clearImage();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to create post.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex items-center gap-3.5">
        {user?.photo ? (
          <img
            src={user.photo}
            alt={user.name || 'User'}
            className="h-11 w-11 shrink-0 rounded-full border border-slate-200 object-cover"
          />
        ) : (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-base font-bold text-blue-700">
            {(user?.name || 'U').charAt(0).toUpperCase()}
          </div>
        )}
        <div>
          <p className="text-[15px] font-bold text-slate-900">{user?.name || 'User'}</p>
          <span className="mt-0.5 inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            <Globe className="h-3.5 w-3.5 text-slate-500" />
            Public
          </span>
        </div>
      </div>

      <textarea
        rows={4}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={firstName ? `What's on your mind, ${firstName}?` : "What's on your mind?"}
        className="mt-4 w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-[15px] text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
      />

      {previewUrl && (
        <div className="relative mt-3 inline-block">
          <img
            src={previewUrl}
            alt="Preview"
            className="max-h-64 rounded-xl border border-slate-200 object-contain"
          />
          <button
            type="button"
            onClick={clearImage}
            className="absolute right-2 top-2 rounded-full bg-slate-900/75 p-1 text-white transition hover:bg-slate-900"
            title="Remove image"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
        <label className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100">
          <Image className="h-4 w-4 text-emerald-600" />
          <span>Photo</span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="flex items-center gap-1.5 rounded-lg bg-blue-500 px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span>{submitting ? 'Posting...' : 'Post'}</span>
          <Send className="h-3.5 w-3.5" />
        </button>
      </div>
    </form>
  );
}
