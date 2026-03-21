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
import { Button } from '../components/retroui/Button';
import { Text } from '../components/retroui/Text';
import { Badge } from '../components/retroui/Badge';
import { Dialog } from '../components/retroui/Dialog';
import { Loader } from '../components/retroui/Loader';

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
    const [deleteConfirmItem, setDeleteConfirmItem] = useState(null);
    const navigate = useNavigate();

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

                    setCommentsQueue(normalizedComments.sort((a, b) => b.flagCount - a.flagCount));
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

    const getFlagBadgeClass = (count) => {
        if (count >= 10) return 'bg-red-500 text-white';
        if (count >= 5) return 'bg-orange-400 text-white';
        return 'bg-green-500 text-white';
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
            if (selectedCommentForFlags?.id === item.id) closeFlagsModal();
            showToast('Comment flags dismissed successfully', 'success');
        } catch (err) {
            showToast(err.message || 'Failed to dismiss comment flags', 'error');
        } finally {
            setActionLoading(null);
        }
    };

    const handleDeleteComment = (item) => {
        if (!item?.videoId || !item?.id) return;
        setDeleteConfirmItem(item);
    };

    const confirmDeleteComment = async () => {
        const item = deleteConfirmItem;
        if (!item) return;
        setDeleteConfirmItem(null);
        setActionLoading(`delete-${item.id}`);
        try {
            await deleteVideoComment(item.videoId, item.id);
            setCommentsQueue((prev) => prev.filter((comment) => comment.id !== item.id));
            if (selectedCommentForFlags?.id === item.id) closeFlagsModal();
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

    if (loading) return (
        <main className="flex-1 overflow-y-auto p-8 flex items-center justify-center">
            <Loader size="md" />
        </main>
    );

    if (error) return (
        <main className="flex-1 overflow-y-auto p-8 text-center">
            <Text as="p" className="text-destructive">{error}</Text>
        </main>
    );

    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-5xl mx-auto">
                <Text as="h1" className="mb-8">Flagged Content</Text>

                {/* Tabs */}
                <div className="flex gap-2 mb-6">
                    <button
                        onClick={() => setContentMode('posts')}
                        className={`px-5 py-2 font-head font-bold border-2 border-black rounded transition-all cursor-pointer
                            ${contentMode === 'posts'
                                ? 'bg-primary text-primary-foreground shadow-md translate-x-0 translate-y-0'
                                : 'bg-background text-foreground shadow-md hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none'
                            }`}
                    >
                        Flagged Posts
                    </button>
                    <button
                        onClick={() => setContentMode('comments')}
                        className={`px-5 py-2 font-head font-bold border-2 border-black rounded transition-all cursor-pointer
                            ${contentMode === 'comments'
                                ? 'bg-primary text-primary-foreground shadow-md translate-x-0 translate-y-0'
                                : 'bg-background text-foreground shadow-md hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none'
                            }`}
                    >
                        Flagged Video Comments
                    </button>
                </div>

                {/* Table */}
                <div className="border-2 border-black rounded overflow-hidden shadow-md">
                    {/* Table Header */}
                    <div className="grid grid-cols-[1fr_3fr_1.5fr_1fr_1fr] px-6 py-3 bg-muted border-b-2 border-black">
                        <span className="text-sm font-medium text-muted-foreground">Type</span>
                        <span className="text-sm font-medium text-muted-foreground">Preview</span>
                        <span className="text-sm font-medium text-muted-foreground">Author</span>
                        <span className="text-sm font-medium text-muted-foreground text-center">Flags</span>
                        <span className="text-sm font-medium text-muted-foreground text-right">Action</span>
                    </div>

                    {/* Table Body */}
                    <div className="flex flex-col bg-background">
                        {activeQueue.length === 0 ? (
                            <div className="p-8 text-center text-muted-foreground text-sm font-sans">
                                {contentMode === 'comments'
                                    ? (commentsFetchError || 'No flagged comments in the queue.')
                                    : 'No flagged posts in the queue.'}
                            </div>
                        ) : (
                            activeQueue.map((item, idx) => (
                                <div
                                    key={`${item.type}-${item.id}`}
                                    className={`grid grid-cols-[1fr_3fr_1.5fr_1fr_1fr] items-center px-6 py-4 transition hover:bg-muted ${idx !== activeQueue.length - 1 ? 'border-b-2 border-black' : ''}`}
                                >
                                    <span className="text-foreground font-head font-semibold text-sm">{item.type}</span>
                                    <span className="text-muted-foreground text-sm truncate pr-4 font-sans">{item.previewText}</span>
                                    <span className="text-muted-foreground text-sm truncate font-sans">{item.author}</span>
                                    <div className="flex justify-center">
                                        <Badge
                                            size="sm"
                                            className={`min-w-10 text-center justify-center border-2 border-black ${getFlagBadgeClass(item.flagCount)}`}
                                        >
                                            {item.flagCount}
                                        </Badge>
                                    </div>
                                    <div className="flex justify-end">
                                        {contentMode === 'comments' ? (
                                            <button
                                                onClick={() => handleViewCommentFlags(item)}
                                                disabled={flagsLoading === item.id}
                                                className="text-muted-foreground hover:text-foreground text-sm font-sans transition cursor-pointer disabled:opacity-50 underline underline-offset-2"
                                            >
                                                {flagsLoading === item.id ? 'loading...' : 'view flags'}
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => item.route && navigate(item.route)}
                                                className="text-muted-foreground hover:text-foreground text-sm font-sans transition cursor-pointer underline underline-offset-2"
                                            >
                                                review &gt;
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Flags Modal */}
            <Dialog open={!!selectedCommentForFlags} onOpenChange={(open) => { if (!open) closeFlagsModal(); }}>
                <Dialog.Content size="lg">
                    <Dialog.Header>
                        <span className="font-head font-bold text-base">Comment Flag Reports</span>
                    </Dialog.Header>

                    {selectedCommentForFlags && (
                        <>
                            {/* Comment Preview */}
                            <div className="px-5 py-4 border-b-2 border-black bg-muted">
                                <p className="text-xs text-muted-foreground font-sans mb-1">Comment Preview</p>
                                <p className="text-sm text-foreground wrap-break-word font-sans">{selectedCommentForFlags.previewText}</p>
                                <div className="mt-2 text-xs text-muted-foreground font-sans flex gap-2">
                                    <span>Author: {selectedCommentForFlags.author}</span>
                                    <span>•</span>
                                    <span>Video ID: {selectedCommentForFlags.videoId}</span>
                                </div>
                            </div>

                            {/* Flag List */}
                            <div className="max-h-[40vh] overflow-y-auto px-5 py-4 space-y-3">
                                {loadedCommentFlags.length === 0 ? (
                                    <p className="text-sm text-muted-foreground font-sans">No flag details found.</p>
                                ) : (
                                    loadedCommentFlags.map((flag, index) => (
                                        <div
                                            key={`${flag.flaggedByUserId || 'unknown'}-${index}`}
                                            className="border-2 border-black rounded p-3 bg-background shadow-sm"
                                        >
                                            <div className="text-xs text-muted-foreground font-sans mb-1">{formatFlagDate(flag.timestamp)}</div>
                                            <div className="text-sm text-foreground font-head font-semibold">
                                                {flag.flaggerUsername || flag.flaggedByUserId || 'Unknown user'}
                                            </div>
                                            <p className="text-sm text-muted-foreground mt-1 wrap-break-word font-sans">
                                                {flag.reason || 'No reason provided.'}
                                            </p>
                                        </div>
                                    ))
                                )}
                            </div>

                            {/* Actions */}
                            <Dialog.Footer>
                                <Button
                                    variant="outline"
                                    onClick={() => handleDismissCommentFlags(selectedCommentForFlags)}
                                    disabled={actionLoading === `dismiss-${selectedCommentForFlags.id}`}
                                    className="border-2 border-black text-green-700 hover:bg-green-100"
                                >
                                    {actionLoading === `dismiss-${selectedCommentForFlags.id}` ? 'Dismissing...' : '✓ Dismiss Flags'}
                                </Button>
                                <Button
                                    onClick={() => handleDeleteComment(selectedCommentForFlags)}
                                    disabled={actionLoading === `delete-${selectedCommentForFlags.id}`}
                                    className="bg-destructive text-white border-2 border-black hover:bg-red-600"
                                >
                                    {actionLoading === `delete-${selectedCommentForFlags.id}` ? 'Deleting...' : '✕ Delete Comment'}
                                </Button>
                            </Dialog.Footer>
                        </>
                    )}
                </Dialog.Content>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={!!deleteConfirmItem} onOpenChange={(open) => { if (!open) setDeleteConfirmItem(null); }}>
                <Dialog.Content size="sm">
                    <Dialog.Header>
                        <span className="font-head font-bold text-base">Delete Comment</span>
                    </Dialog.Header>
                    <div className="px-5 py-5">
                        <p className="text-sm text-foreground font-sans mb-1">Are you sure you want to delete this comment?</p>
                        <p className="text-xs text-muted-foreground font-sans">This action is permanent and cannot be undone.</p>
                    </div>
                    <Dialog.Footer>
                        <Button variant="outline" onClick={() => setDeleteConfirmItem(null)} className="border-2 border-black">
                            Cancel
                        </Button>
                        <Button onClick={confirmDeleteComment} className="bg-destructive text-white border-2 border-black hover:bg-red-600">
                            Delete
                        </Button>
                    </Dialog.Footer>
                </Dialog.Content>
            </Dialog>
        </main>
    );
}
