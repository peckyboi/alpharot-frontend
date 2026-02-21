import { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { MessageSquarePlus, X } from 'lucide-react';
import { getThreads, createThread } from '../services/forumService';

function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const year = String(d.getFullYear()).slice(2);
    const hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const h = hours % 12 || 12;
    return `${month}-${day}-${year}, ${h}:${minutes}${ampm}`;
}

function ThreadInitial({ title }) {
    const letter = title?.charAt(0)?.toUpperCase() || '?';
    return (
        <div className="w-9 h-9 rounded-full bg-purple-300/30 flex items-center justify-center shrink-0">
            <span className="text-purple-200 font-semibold text-sm">{letter}</span>
        </div>
    );
}

function LastPostInfo({ post }) {
    if (!post) {
        return <span className="text-text-muted text-sm italic">No posts yet</span>;
    }

    const avatarUrl = post.authorProfilePicture || post.authorAvatar || post.profilePictureUrl;
    const username = post.authorUsername || post.author || post.username || 'Unknown';
    const title = post.title || post.content?.slice(0, 40) || '';
    const date = formatDate(post.createdAt || post.timestamp);

    return (
        <div className="flex items-center gap-3">
            {avatarUrl ? (
                <img
                    src={avatarUrl}
                    alt={username}
                    className="w-9 h-9 rounded-full object-cover shrink-0"
                    onError={(e) => { e.target.style.display = 'none'; }}
                />
            ) : (
                <div className="w-9 h-9 rounded-full bg-gray-700 flex items-center justify-center shrink-0">
                    <span className="text-xs text-gray-400">{username.charAt(0).toUpperCase()}</span>
                </div>
            )}
            <div className="flex flex-col min-w-0">
                <span className="text-sm text-white truncate max-w-[200px]">
                    {title ? `Title: ${title}` : 'No title'}
                </span>
                <span className="text-xs text-text-muted">by {username}</span>
                <span className="text-xs text-text-muted">{date}</span>
            </div>
        </div>
    );
}

function CreateThreadModal({ onClose, onCreated }) {
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!title.trim()) { setError('Title is required'); return; }
        setLoading(true);
        setError('');
        try {
            const thread = await createThread({ title: title.trim(), content: content.trim() });
            onCreated(thread);
            onClose();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-dark-sidebar border border-dark-border rounded-xl w-full max-w-lg mx-4 p-6">
                <div className="flex items-center justify-between mb-5">
                    <h2 className="text-xl font-bold text-white">New Thread</h2>
                    <button onClick={onClose} className="text-text-muted hover:text-white transition cursor-pointer">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div>
                        <label className="block text-sm text-text-muted mb-1">Title</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Thread title..."
                            className="w-full bg-dark-hover border border-dark-border rounded-lg px-4 py-2.5 text-white placeholder-text-muted focus:outline-none focus:border-cyan-accent transition"
                        />
                    </div>

                    <div>
                        <label className="block text-sm text-text-muted mb-1">Content (optional)</label>
                        <textarea
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="What's on your mind?"
                            rows={4}
                            className="w-full bg-dark-hover border border-dark-border rounded-lg px-4 py-2.5 text-white placeholder-text-muted focus:outline-none focus:border-cyan-accent transition resize-none"
                        />
                    </div>

                    {error && <p className="text-red-400 text-sm">{error}</p>}

                    <div className="flex gap-3 justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2 rounded-lg bg-dark-hover text-text-secondary hover:text-white transition text-sm font-medium cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-5 py-2 rounded-lg bg-cyan-accent text-dark-bg font-bold text-sm hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
                        >
                            {loading ? 'Creating...' : 'Create Thread'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function ForumPage() {
    const { user } = useOutletContext();
    const navigate = useNavigate();
    const [threads, setThreads] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showModal, setShowModal] = useState(false);

    useEffect(() => {
        fetchThreads();
    }, [user]);

    const fetchThreads = async () => {
        setLoading(true);
        setError('');
        try {
            const data = await getThreads();
            if (Array.isArray(data)) {
                setThreads(data);
            } else if (data && typeof data === 'object') {
                setThreads(data.threads || data.content || data.data || []);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleThreadCreated = (newThread) => {
        setThreads((prev) => [newThread, ...prev]);
    };

    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-4xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                    <h1 className="text-3xl font-bold text-white">Our Amazing Forum</h1>
                    {user && (
                        <button
                            onClick={() => setShowModal(true)}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-accent text-dark-bg font-bold text-sm hover:brightness-110 transition cursor-pointer"
                        >
                            <MessageSquarePlus className="w-4 h-4" />
                            New Thread
                        </button>
                    )}
                </div>

                {loading && (
                    <div className="text-center py-20 text-text-muted">Loading...</div>
                )}

                {!loading && error && threads.length === 0 && (
                    <div className="text-center py-6 text-red-400 text-sm bg-red-900/10 rounded-xl border border-red-900/30 mb-4 px-4">
                        {error}
                    </div>
                )}

                {!loading && (
                    <div className="rounded-xl overflow-hidden border border-dark-border">
                        {/* Table header */}
                        <div className="grid grid-cols-2 px-6 py-3 bg-dark-sidebar border-b border-dark-border">
                            <span className="text-text-muted text-sm font-medium">Category</span>
                            <span className="text-text-muted text-sm font-medium">Last Post</span>
                        </div>

                        {threads.length === 0 ? (
                            <div className="py-16 text-center text-text-muted bg-dark-sidebar">
                                No threads yet. Be the first to start one!
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2 p-3 bg-dark-sidebar">
                                {threads.map((thread) => (
                                    <button
                                        key={thread.id || thread.threadId}
                                        onClick={() => navigate(`/forum/${thread.id || thread.threadId}`)}
                                        className="grid grid-cols-2 items-center px-5 py-4 bg-dark-hover rounded-xl hover:bg-white/5 transition cursor-pointer text-left w-full border border-dark-border"
                                    >
                                        <div className="flex items-center gap-3">
                                            <ThreadInitial title={thread.title} />
                                            <div className="flex flex-col min-w-0">
                                                <span className="text-white font-medium truncate">{thread.title}</span>
                                                {thread.postCount != null && (
                                                    <span className="text-xs text-text-muted">{thread.postCount} posts</span>
                                                )}
                                            </div>
                                        </div>
                                        <LastPostInfo post={thread.lastPost || thread.latestPost} />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {showModal && (
                <CreateThreadModal
                    onClose={() => setShowModal(false)}
                    onCreated={handleThreadCreated}
                />
            )}
        </main>
    );
}
