import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Camera, KeyRound, Mail, User as UserIcon } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import CreatePostForm from '../components/CreatePostForm';
import PostCard from '../components/PostCard';

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState('');

  const userId = user?._id || user?.id;

  const fetchUserPosts = useCallback(async (id) => {
    if (!id) return;
    setLoadingPosts(true);
    setError('');
    try {
      const res = await api.get(`/users/${id}/posts`);
      setPosts(res.data?.data?.posts || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load your posts.'));
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    if (userId) {
      fetchUserPosts(userId);
    }
  }, [userId, fetchUserPosts]);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('photo', file);
      await api.put('/users/upload-photo', formData);
      await refreshProfile();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update profile photo.'));
    } finally {
      setUploadingPhoto(false);
    }
  };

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

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              {user?.photo ? (
                <img
                  src={user.photo}
                  alt={user.name || 'Profile'}
                  className="h-20 w-20 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-blue-700">
                  {(user?.name || 'U').charAt(0).toUpperCase()}
                </div>
              )}

              <label
                title="Change profile photo"
                className="absolute bottom-0 right-0 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white bg-blue-600 text-white shadow-xs transition hover:bg-blue-700"
              >
                <Camera className="h-3.5 w-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  disabled={uploadingPhoto}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <h1 className="text-xl font-bold text-slate-900">{user?.name || 'User'}</h1>
              {user?.username && (
                <p className="text-sm text-slate-500">@{user.username}</p>
              )}
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                {user?.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    {user.email}
                  </span>
                )}
                {user?.gender && (
                  <span className="flex items-center gap-1 capitalize">
                    <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                    {user.gender}
                  </span>
                )}
                {user?.dateOfBirth && (
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    {new Date(user.dateOfBirth).toLocaleDateString()}
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                  {user?.followersCount ?? 0} Followers
                </span>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                  {user?.followingCount ?? 0} Following
                </span>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                  {user?.bookmarksCount ?? 0} Saved
                </span>
              </div>
            </div>
          </div>

          <Link
            to="/change-password"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <KeyRound className="h-4 w-4" />
            <span>Change Password</span>
          </Link>
        </div>
      </section>

      <CreatePostForm onPostCreated={handlePostCreated} />

      <section className="space-y-4">
        <h2 className="text-base font-bold text-slate-900">My Posts ({posts.length})</h2>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loadingPosts ? (
          <div className="flex justify-center py-10">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500 shadow-xs">
            You haven&apos;t created any posts yet.
          </div>
        ) : (
          posts.map((post) => (
            <PostCard
              key={post._id || post.id}
              post={post}
              onUpdated={handlePostUpdated}
              onDeleted={handlePostDeleted}
            />
          ))
        )}
      </section>
    </div>
  );
}
