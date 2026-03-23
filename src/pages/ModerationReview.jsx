import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { getThreadReview, getPostReview, dismissThreadFlags, dismissPostFlags, deleteThread, deletePost, editThread } from '../services/forumService';
import { getUserProfile } from '../services/userService';
import { toast } from 'sonner';
import { Button } from '../components/retroui/Button';
import { Text } from '../components/retroui/Text';
import { Card } from '../components/retroui/Card';
import { Loader } from '../components/retroui/Loader';
import { Dialog } from '../components/retroui/Dialog';

function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const year = String(d.getFullYear()).slice(2);
    const hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const h = hours % 12 || 12;
    return `${month}-${day}-${year}, ${h}:${minutes}${ampm}`;
}

function formatFlagDate(timestamp) {
    if (!timestamp) return 'Unknown Time';
    let ms = timestamp;
    if (timestamp._seconds) ms = timestamp._seconds * 1000;
    else if (timestamp.seconds) ms = timestamp.seconds * 1000;
    const formatted = formatDate(ms);
    return formatted || 'Unknown Time';
}

function Avatar({ url, username, size = 10 }) {
    const letter = username?.charAt(0)?.toUpperCase() || '?';
    if (url) {
        return (
            <img src={url} alt={username} className={`w-${size} h-${size} rounded-full object-cover shrink-0`} onError={(e) => { e.target.style.display = 'none'; }} />
        );
    }
    return (
        <div className={`w-${size} h-${size} rounded-full bg-muted border-2 border-black flex items-center justify-center shrink-0 text-foreground font-semibold text-sm`}>
            {letter}
        </div>
    );
}

export default function ModerationReview() {
    const { threadId, postId } = useParams();
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [fallbackUsernames, setFallbackUsernames] = useState({});
    const [isEditing, setIsEditing] = useState(false);
    const [editTitle, setEditTitle] = useState('');
    const [editContent, setEditContent] = useState('');
    const [savingEdit, setSavingEdit] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const isPostReview = !!postId;

    useEffect(() => {
        const fetchReviewData = async () => {
            try {
                const result = isPostReview
                    ? await getPostReview(threadId, postId)
                    : await getThreadReview(threadId);
                setData(result);
                const contentObj = isPostReview ? result.post : result.thread;
                if (contentObj) {
                    setEditTitle(contentObj.title || '');
                    setEditContent(contentObj.content || '');
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        fetchReviewData();
    }, [threadId, postId, isPostReview]);

    useEffect(() => {
        if (!data || !data.flags) return;
        const resolveNames = async () => {
            const map = {};
            let updated = false;
            for (const flag of data.flags) {
                const uid = flag.flaggedByUserId;
                if (!flag.flaggerUsername && uid) {
                    try {
                        const profile = await getUserProfile(uid);
                        map[uid] = profile.name || profile.username || uid;
                    } catch {
                        map[uid] = uid;
                    }
                    updated = true;
                }
            }
            if (updated) setFallbackUsernames(map);
        };
        resolveNames();
    }, [data]);

    const handleSaveEdit = async () => {
        if (isPostReview) return;
        setSavingEdit(true);
        try {
            await editThread(threadId, { title: editTitle, content: editContent });
            setData(prev => ({ ...prev, thread: { ...prev.thread, title: editTitle, content: editContent } }));
            setIsEditing(false);
        } catch (err) {
            console.error("Failed to save edit:", err);
            toast.error("Failed to save edit. Please try again.");
        } finally {
            setSavingEdit(false);
        }
    };

    const handleDismiss = async () => {
        try {
            if (isPostReview) await dismissPostFlags(threadId, postId);
            else await dismissThreadFlags(threadId);
            toast.success('Flags dismissed successfully');
            navigate('/moderation');
        } catch (err) {
            console.error(err);
            toast.error('Failed to dismiss flags');
        }
    };

    const handleDelete = async () => {
        setDeleting(true);
        try {
            if (isPostReview) {
                const flagReasons = data?.flags?.map(f => f.reason).filter(Boolean).join('; ');
                await deletePost(threadId, postId, flagReasons || 'Removed by moderator');
            } else {
                // Summarise flag reasons for the email notification
                const flagReasons = data?.flags?.map(f => f.reason).filter(Boolean).join('; ');
                await deleteThread(threadId, flagReasons || 'Removed by moderator');
            }
            toast.success(`${isPostReview ? 'Post' : 'Thread'} deleted successfully`);
            setDeleteDialogOpen(false);
            navigate('/moderation');
        } catch (err) {
            console.error(err);
            toast.error(`Failed to delete ${isPostReview ? 'post' : 'thread'}`);
        } finally {
            setDeleting(false);
        }
    };

    if (loading) return (
        <main className="flex-1 overflow-y-auto p-8 flex items-center justify-center">
            <Loader />
        </main>
    );
    if (error) return (
        <main className="flex-1 overflow-y-auto p-8 text-center">
            <Text className="text-red-600">{error}</Text>
        </main>
    );
    if (!data) return null;

    const mainContent = isPostReview ? data.post : data.thread;
    const parentThreadContext = isPostReview ? data.parentThread : null;
    const flagsList = data.flags || [];
    const username = mainContent.authorName || mainContent.authorUsername || mainContent.author || 'Unknown';
    const avatarUrl = mainContent.authorAvatarUrl || mainContent.authorProfilePicture;

    return (
        <main className="flex-1 overflow-y-auto p-8 flex flex-col h-full">
            <div className="w-full flex justify-between items-center mb-6">
                <button
                    onClick={() => navigate('/moderation')}
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition cursor-pointer text-sm font-semibold"
                >
                    <ArrowLeft className="w-4 h-4" /> Back to flagged
                </button>
            </div>

            <div className="w-full grid grid-cols-2 gap-6 items-start">

                {/* Left column — content */}
                <Card className="p-6">
                    {isPostReview && parentThreadContext && (
                        <div className="mb-4 border-b-2 border-black pb-4">
                            <Text className="text-xl font-bold">{parentThreadContext.title}</Text>
                            {parentThreadContext.content && (
                                <Text className="text-sm text-muted-foreground whitespace-pre-wrap break-words mt-2">
                                    {parentThreadContext.content}
                                </Text>
                            )}
                        </div>
                    )}

                    <div className="flex gap-4">
                        <Avatar url={avatarUrl} username={username} />
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex flex-col">
                                    {!isPostReview && mainContent.title && !isEditing && (
                                        <Text className="text-xl font-bold mb-1">{mainContent.title}</Text>
                                    )}
                                    <div className="flex items-center gap-2">
                                        <Text className="font-semibold text-sm">{username}</Text>
                                        <Text className="text-muted-foreground text-xs">
                                            {formatDate(mainContent.createdAt || mainContent.timestamp)}
                                        </Text>
                                    </div>
                                </div>
                                {!isEditing && (
                                    <div className="flex items-center gap-2">
                                        {!isPostReview && (
                                            <button
                                                onClick={() => setIsEditing(true)}
                                                className="text-muted-foreground hover:text-foreground transition cursor-pointer"
                                                title="Edit content (Admin)"
                                            >
                                                <Pencil className="w-4 h-4" />
                                            </button>
                                        )}
                                        <button
                                            onClick={() => setDeleteDialogOpen(true)}
                                            className="text-muted-foreground hover:text-red-600 transition cursor-pointer"
                                            title="Delete content (Admin)"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                )}
                            </div>

                            {mainContent.replyToUsername && !isEditing && (
                                <Text className="text-xs text-muted-foreground mb-2 italic">
                                    Replying to {mainContent.replyToUsername}...
                                </Text>
                            )}

                            {isEditing && !isPostReview ? (
                                <div className="flex flex-col gap-3 mt-3">
                                    <input
                                        type="text"
                                        value={editTitle}
                                        onChange={(e) => setEditTitle(e.target.value)}
                                        placeholder="Thread Title"
                                        className="border-2 border-black rounded-lg px-4 py-2 text-foreground font-bold bg-background focus:outline-none w-full"
                                    />
                                    <textarea
                                        value={editContent}
                                        onChange={(e) => setEditContent(e.target.value)}
                                        rows={4}
                                        placeholder="Content..."
                                        className="border-2 border-black rounded-lg px-4 py-2 text-foreground text-sm bg-background focus:outline-none resize-none w-full"
                                    />
                                    <div className="flex gap-2">
                                        <Button
                                            onClick={handleSaveEdit}
                                            disabled={savingEdit}
                                        >
                                            {savingEdit ? 'Saving...' : 'Save Changes'}
                                        </Button>
                                        <Button
                                            variant="neutral"
                                            onClick={() => {
                                                setIsEditing(false);
                                                setEditTitle(mainContent.title || '');
                                                setEditContent(mainContent.content || '');
                                            }}
                                        >
                                            Cancel
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <Text className="text-sm text-muted-foreground whitespace-pre-wrap break-words mt-2">
                                    {mainContent.content}
                                </Text>
                            )}
                        </div>
                    </div>
                </Card>

                {/* Right column — flags */}
                <Card className="p-6">
                    <div className="flex justify-between items-center mb-4 border-b-2 border-black pb-4">
                        <Text className="text-xl font-bold">FLAGS</Text>
                        <Button onClick={handleDismiss}>Dismiss Flags</Button>
                    </div>

                    <div className="flex flex-col gap-6">
                        {flagsList.length === 0 ? (
                            <Text className="text-muted-foreground italic text-sm">No flag details found.</Text>
                        ) : (
                            flagsList.map((flag, index) => (
                                <div key={index} className="flex flex-col gap-1">
                                    <Text className="text-xs text-muted-foreground">
                                        {formatFlagDate(flag.timestamp)}
                                    </Text>
                                    <Text className="font-semibold text-sm">
                                        {flag?.flaggerUsername || fallbackUsernames?.[flag?.flaggedByUserId] || flag?.flaggedByUserId || 'Unknown'}
                                    </Text>
                                    <Text className="text-sm mt-1">
                                        {flag.reason || 'No reason provided.'}
                                    </Text>
                                </div>
                            ))
                        )}
                    </div>
                </Card>

            </div>

            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <Dialog.Content size="sm">
                    <Dialog.Header>
                        <span className="font-semibold text-sm">Confirm Deletion</span>
                    </Dialog.Header>
                    <div className="p-4">
                        <Text as="p" className="text-sm text-muted-foreground">
                            Are you sure you want to delete this {isPostReview ? 'post' : 'thread'}? This action is permanent.
                        </Text>
                    </div>
                    <Dialog.Footer>
                        <Button variant="outline" size="sm" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>
                            Cancel
                        </Button>
                        <Button size="sm" onClick={handleDelete} disabled={deleting}>
                            {deleting ? 'Deleting...' : 'Delete'}
                        </Button>
                    </Dialog.Footer>
                </Dialog.Content>
            </Dialog>
        </main>
    );
}
