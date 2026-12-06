import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ImagePlus, Send, X } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import PostCard from '../components/PostCard';
import CommentItem from '../components/CommentItem';

export default function PostDetailsPage() {
  const { postId } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentPage, setCommentPage] = useState(1);
  const [hasMoreComments, setHasMoreComments] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  // New comment form state
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [commentError, setCommentError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [postRes, commentsRes] = await Promise.all([
        api.get(`/posts/${postId}`),
        api.get(`/posts/${postId}/comments`, { params: { page: 1, limit: 20 } }),
      ]);
      setPost(postRes.data?.data?.post || null);
      const fetchedComments = commentsRes.data?.data?.comments || [];
      const pagination = commentsRes.data?.meta?.pagination;
      setComments(fetchedComments);
      setCommentPage(1);
      setHasMoreComments(
        pagination ? pagination.currentPage < pagination.numberOfPages : false
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load post details.'));
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const loadMoreComments = async () => {
    setLoadingMore(true);
    try {
      const nextPage = commentPage + 1;
      const res = await api.get(`/posts/${postId}/comments`, {
        params: { page: nextPage, limit: 20 },
      });
      const fetched = res.data?.data?.comments || [];
      const pagination = res.data?.meta?.pagination;
      setComments((prev) => [...prev, ...fetched]);
      setCommentPage(nextPage);
      setHasMoreComments(
        pagination ? pagination.currentPage < pagination.numberOfPages : false
      );
    } catch (err) {
      setCommentError(getApiErrorMessage(err, 'Failed to load more comments.'));
    } finally {
      setLoadingMore(false);
    }
  };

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
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    setCommentError('');

    if (!content.trim() && !imageFile) {
      setCommentError('Please write a comment or attach an image.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      if (content.trim()) formData.append('content', content.trim());
      if (imageFile) formData.append('image', imageFile);

      const res = await api.post(`/posts/${postId}/comments`, formData);
      const created = res.data?.data?.comment;
      if (created) {
        setComments((prev) => [created, ...prev]);
        setPost((prev) =>
          prev ? { ...prev, commentsCount: (prev.commentsCount ?? 0) + 1 } : prev
        );
      }
      setContent('');
      clearImage();
    } catch (err) {
      setCommentError(getApiErrorMessage(err, 'Failed to add comment.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCommentUpdated = (updatedComment) => {
    const updatedId = updatedComment._id || updatedComment.id;
    setComments((prev) =>
      prev.map((c) => ((c._id || c.id) === updatedId ? updatedComment : c))
    );
  };

  const handleCommentDeleted = (deletedId) => {
    setComments((prev) => prev.filter((c) => (c._id || c.id) !== deletedId));
    setPost((prev) =>
      prev ? { ...prev, commentsCount: Math.max(0, (prev.commentsCount ?? 1) - 1) } : prev
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error || 'Post not found.'}
        </div>
      </div>
    );
  }

  const postOwnerId = typeof post.user === 'object' ? post.user?._id || post.user?.id : post.user;

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>

      <PostCard
        post={post}
        showDetailsLink={false}
        onUpdated={(updated) => setPost(updated)}
        onDeleted={() => navigate('/', { replace: true })}
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="mb-4 text-base font-bold text-slate-900">
          Comments ({comments.length})
        </h2>

        <form onSubmit={handleAddComment} className="mb-6 space-y-3">
          <div className="flex gap-2">
            <textarea
              rows={2}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write a comment..."
              className="flex-1 resize-none rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm outline-none transition focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {previewUrl && (
            <div className="relative inline-block">
              <img
                src={previewUrl}
                alt="Comment preview"
                className="max-h-40 rounded-lg border border-slate-200 object-contain"
              />
              <button
                type="button"
                onClick={clearImage}
                className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/75 p-1 text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {commentError && (
            <p className="text-xs font-medium text-rose-600">{commentError}</p>
          )}

          <div className="flex items-center justify-between">
            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100">
              <ImagePlus className="h-4 w-4 text-blue-600" />
              <span>Attach Photo</span>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{submitting ? 'Commenting...' : 'Add Comment'}</span>
            </button>
          </div>
        </form>

        {comments.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No comments yet. Start the conversation!
          </p>
        ) : (
          <div className="space-y-3">
            {comments.map((comment) => (
              <CommentItem
                key={comment._id || comment.id}
                postId={postId}
                postOwnerId={postOwnerId}
                comment={comment}
                onUpdated={handleCommentUpdated}
                onDeleted={handleCommentDeleted}
              />
            ))}

            {hasMoreComments && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={loadMoreComments}
                  disabled={loadingMore}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  {loadingMore ? 'Loading...' : 'Load More Comments'}
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
