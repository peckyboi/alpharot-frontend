import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getModerationQueue } from '../services/forumService';
import { showToast } from '../components/Toast';
import {
    getFlaggedComments,
    getCommentFlags,
    dismissCommentFlags,
    deleteVideoComment,
} from "../services/videoCommentService.js";

export default function ModerationQueue() {
    const [postsQueue, setPostsQueue] = useState([]);
    const [commentsQueue, setCommentsQueue] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [commentsFetchError, setCommentsFetchError] = useState('');
    const [actionLoading, setActionLoading] = useState(null);
    const [flagsLoading, setFlagsLoading] = useState(null);
    const [selectedCommentForFlags, setSelectedCommentForFlags] = useState(null);
    const [loadedCommentFlags, setLoadedCommentFlags] = useState([]);
    const navigate = useNavigate();

    //state for currentTab
    const [contentMode, setContentMode] = useState("posts");

    const getPreview = (text) => {
        if (!text) return 'No content';
        return text.length > 50 ? `${text.substring(0, 50)}...` : text;
    };

    useEffect(() => {
        const fetchQueue = async () => {
            try {
                const [forumResult, commentsResult] = await Promise.allSettled([
                    getModerationQueue(),
                    getFlaggedComments(),
                ]);

                if (forumResult.status === 'rejected') {
                    throw forumResult.reason;
                }

                const { threads, posts } = forumResult.value;
                const normalizedThreads = (Array.isArray(threads) ? threads : []).map(t => ({
                    id: t.threadId,
                    type: 'Thread',
                    previewText: t.title ? getPreview(t.title) : getPreview(t.content),
                    author: t.authorName || t.authorUsername || t.author || t.authorId || 'Unknown',
                    flagCount: t.flagCount || 0,
                    route: `/moderation/threads/${t.threadId}/review`
                }));

                const normalizedPosts = (Array.isArray(posts) ? posts : []).map(p => ({
                    id: p.postId,
                    threadId: p.threadId,
                    type: 'Post',
                    previewText: getPreview(p.content),
                    author: p.authorName || p.authorUsername || p.author || p.authorId || 'Unknown',
                    flagCount: p.flagCount || 0,
                    route: `/moderation/threads/${p.threadId}/posts/${p.postId}/review`
                }));

                const combinedPosts = [...normalizedThreads, ...normalizedPosts].sort(
                    (a, b) => b.flagCount - a.flagCount
                );

                setPostsQueue(combinedPosts);
                if (commentsResult.status === 'fulfilled') {
                    const normalizedComments = (Array.isArray(commentsResult.value) ? commentsResult.value : []).map(c => ({
                        id: c.commentId,
                        videoId: c.videoId,
                        type: 'Comment',
                        previewText: getPreview(c.content),
                        author: c.authorName || c.authorId || 'Unknown',
                        flagCount: c.flagCount || 0,
                    }));

                    const combinedComments = normalizedComments.sort(
                        (a, b) => b.flagCount - a.flagCount
                    );
                    setCommentsQueue(combinedComments);
                    setCommentsFetchError('');
                } else {
                    setCommentsQueue([]);
                    setCommentsFetchError(commentsResult.reason?.message || 'Unable to load flagged comments right now.');
                    console.error('Error fetching flagged comments:', commentsResult.reason);
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchQueue();
    }, []);

    const getBadgeColor = (count) => {
        if (count >= 10) return 'bg-red-500';
        if (count >= 5) return 'bg-orange-500';
        return 'bg-green-500';
    };

    const formatFlagDate = (timestamp) => {
        if (!timestamp) return 'Unknown time';

        let ms = timestamp;
        if (timestamp._seconds) ms = timestamp._seconds * 1000;
        else if (timestamp.seconds) ms = timestamp.seconds * 1000;

        const date = new Date(ms);
        if (Number.isNaN(date.getTime())) return 'Unknown time';
        return date.toLocaleString();
    };

    const activeQueue = contentMode === 'comments' ? commentsQueue : postsQueue;

    const handleViewCommentFlags = async (item) => {
        if (!item?.videoId || !item?.id) return;
        setFlagsLoading(item.id);
        try {
            const flags = await getCommentFlags(item.videoId, item.id);
            setSelectedCommentForFlags(item);
            setLoadedCommentFlags(Array.isArray(flags) ? flags : []);
        } catch (err) {
            showToast(err.message || 'Failed to load comment flags', 'error');
        } finally {
            setFlagsLoading(null);
        }
    };

    const handleDismissCommentFlags = async (item) => {
        if (!item?.videoId || !item?.id) return;
        setActionLoading(`dismiss-${item.id}`);
        try {
            await dismissCommentFlags(item.videoId, item.id);
            setCommentsQueue((prev) => prev.filter((comment) => comment.id !== item.id));
            if (selectedCommentForFlags?.id === item.id) {
                closeFlagsModal();
            }
            showToast('Comment flags dismissed successfully', 'success');
        } catch (err) {
            showToast(err.message || 'Failed to dismiss comment flags', 'error');
        } finally {
            setActionLoading(null);
        }
    };

    const handleDeleteComment = async (item) => {
        if (!item?.videoId || !item?.id) return;
        if (!window.confirm('Delete this comment? This action is permanent.')) return;

        setActionLoading(`delete-${item.id}`);
        try {
            await deleteVideoComment(item.videoId, item.id);
            setCommentsQueue((prev) => prev.filter((comment) => comment.id !== item.id));
            if (selectedCommentForFlags?.id === item.id) {
                closeFlagsModal();
            }
            showToast('Comment deleted successfully', 'success');
        } catch (err) {
            showToast(err.message || 'Failed to delete comment', 'error');
        } finally {
            setActionLoading(null);
        }
    };

    const closeFlagsModal = () => {
        setSelectedCommentForFlags(null);
        setLoadedCommentFlags([]);
    };

    if (loading) return <main className="flex-1 overflow-y-auto p-8 text-center text-text-muted">Loading queue...</main>;
    if (error) return <main className="flex-1 overflow-y-auto p-8 text-center text-red-400">{error}</main>;

    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-5xl mx-auto">
                <h1 className="text-3xl font-bold text-white mb-8">Flagged Content</h1>

                <div className="flex gap-8 border-b border-dark-border mb-6">
                    <button
                        onClick={() => setContentMode('posts')}
                        className={`pb-3 text-xl font-bold transition ${
                            contentMode === 'posts'
                                ? 'text-white border-b-2 border-cyan-accent'
                                : 'text-text-muted hover:text-white'
                        }`}
                    >
                        Flagged Posts
                    </button>
                    <button
                        onClick={() => setContentMode('comments')}
                        className={`pb-3 text-xl font-bold transition ${
                            contentMode === 'comments'
                                ? 'text-white border-b-2 border-cyan-accent'
                                : 'text-text-muted hover:text-white'
                        }`}
                    >
                        Flagged Comments
                    </button>
                </div>


                <div className="rounded-xl overflow-hidden border border-dark-border">
                    {/*table headers*/}
                    <div className="grid grid-cols-[1fr_3fr_1.5fr_1fr_1fr] px-6 py-3 bg-dark-sidebar border-b border-dark-border">
                        <span className="text-text-muted text-sm font-medium">Content Type</span>
                        <span className="text-text-muted text-sm font-medium">Preview Text</span>
                        <span className="text-text-muted text-sm font-medium">Author</span>
                        <span className="text-text-muted text-sm font-medium text-center">Flag Count</span>
                        <span className="text-text-muted text-sm font-medium text-right">Action</span>
                    </div>

                    <div className="flex flex-col bg-dark-sidebar">
                        {activeQueue.length === 0 ? (
                            <div className="p-8 text-center text-text-muted text-sm">
                                {contentMode === 'comments'
                                    ? (commentsFetchError || 'No flagged comments in the queue.')
                                    : 'No flagged posts in the queue.'}
                            </div>
                        ) : (
                            activeQueue.map((item) => (
                                <div
                                    key={`${item.type}-${item.id}`}
                                    className="grid grid-cols-[1fr_3fr_1.5fr_1fr_1fr] items-center px-6 py-4 bg-dark-hover border-b border-dark-border/50 hover:bg-white/5 transition"
                                >
                                    <span className="text-white font-medium text-sm">{item.type}</span>
                                    <span className="text-text-muted text-sm truncate pr-4">{item.previewText}</span>
                                    <span className="text-text-muted text-sm truncate">{item.author}</span>
                                    <div className="flex justify-center">
                                        <span className={`inline-flex items-center justify-center px-3 py-1 rounded text-white text-xs font-bold min-w-[3rem] ${getBadgeColor(item.flagCount)}`}>
                                            {item.flagCount}
                                        </span>
                                    </div>
                                    <div className="flex justify-end">
                                        {contentMode === 'comments' ? (
                                            <div className="flex items-center gap-3">
                                                <button
                                                    onClick={() => handleViewCommentFlags(item)}
                                                    disabled={flagsLoading === item.id}
                                                    className="text-text-muted hover:text-white text-sm transition cursor-pointer disabled:opacity-50"
                                                >
                                                    {flagsLoading === item.id ? 'loading...' : 'view flags'}
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                onClick={() => item.route && navigate(item.route)}
                                                className="text-text-muted hover:text-white text-sm transition cursor-pointer"
                                            >
                                                review flags &gt;
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {selectedCommentForFlags ? (
                <div
                    className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
                    onClick={closeFlagsModal}
                >
                    <div
                        className="w-full max-w-2xl bg-dark-sidebar border border-dark-border rounded-xl shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-border">
                            <h2 className="text-lg font-bold text-white">Comment Flag Reports</h2>
                            <button
                                onClick={closeFlagsModal}
                                className="text-text-muted hover:text-white transition text-sm cursor-pointer"
                            >
                                Close
                            </button>
                        </div>

                        <div className="px-5 py-4 border-b border-dark-border">
                            <p className="text-xs text-text-muted mb-1">Comment Preview</p>
                            <p className="text-sm text-text-secondary break-words">{selectedCommentForFlags.previewText}</p>
                            <div className="mt-2 text-xs text-text-muted">
                                <span>Author: {selectedCommentForFlags.author}</span>
                                <span className="mx-2">•</span>
                                <span>Video ID: {selectedCommentForFlags.videoId}</span>
                            </div>
                        </div>

                        <div className="max-h-[50vh] overflow-y-auto px-5 py-4 space-y-4">
                            {loadedCommentFlags.length === 0 ? (
                                <p className="text-sm text-text-muted">No flag details found.</p>
                            ) : (
                                loadedCommentFlags.map((flag, index) => (
                                    <div key={`${flag.flaggedByUserId || 'unknown'}-${index}`} className="border border-dark-border rounded-lg p-3 bg-dark-hover">
                                        <div className="text-xs text-text-muted mb-1">{formatFlagDate(flag.timestamp)}</div>
                                        <div className="text-sm text-white font-semibold">
                                            {flag.flaggerUsername || flag.flaggedByUserId || 'Unknown user'}
                                        </div>
                                        <p className="text-sm text-text-secondary mt-2 break-words">
                                            {flag.reason || 'No reason provided.'}
                                        </p>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="px-5 py-4 border-t border-dark-border bg-dark-sidebar/60">
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    onClick={() => handleDismissCommentFlags(selectedCommentForFlags)}
                                    disabled={actionLoading === `dismiss-${selectedCommentForFlags.id}`}
                                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-green-600 hover:bg-green-500 text-white font-semibold transition disabled:opacity-50 cursor-pointer"
                                >
                                    <span>✓</span>
                                    <span>{actionLoading === `dismiss-${selectedCommentForFlags.id}` ? 'Dismissing...' : 'Dismiss Flags'}</span>
                                </button>
                                <button
                                    onClick={() => handleDeleteComment(selectedCommentForFlags)}
                                    disabled={actionLoading === `delete-${selectedCommentForFlags.id}`}
                                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold transition disabled:opacity-50 cursor-pointer"
                                >
                                    <span>✕</span>
                                    <span>{actionLoading === `delete-${selectedCommentForFlags.id}` ? 'Deleting...' : 'Delete Comment'}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}
        </main>
    );
}
