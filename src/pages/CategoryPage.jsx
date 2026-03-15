import { useState } from 'react';
import { useParams, useNavigate, useOutletContext } from 'react-router-dom';
import { ArrowLeft, MessageSquarePlus, X, Heart, MessageCircle } from 'lucide-react';
import { createThread } from '../services/forumService';
import { useCategoryById, useThreads } from '../queries/forumQueries';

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
        <div className="w-9 h-9 rounded-full bg-purple-300/20 flex items-center justify-center shrink-0">
            <span className="text-purple-200 font-semibold text-sm">{letter}</span>
        </div>
    );
}

function ThreadStats({ thread }) {
    const likes = thread.likeCount ?? thread.likes ?? 0;
    const replies = thread.postCount ?? thread.replyCount ?? thread.replies ?? 0;

    return (
        <div className="flex items-center gap-5">
            <div className="flex items-center gap-1.5 text-purple-700">
                <Heart className="w-4 h-4" />
                <span className="text-sm">{likes}</span>
            </div>
            <div className="flex items-center gap-1.5 text-purple-700">
                <MessageCircle className="w-4 h-4" />
                <span className="text-sm">{replies}</span>
            </div>
        </div>
    );
}

function CreateThreadModal({ categoryId, onClose, onCreated }) {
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
            const thread = await createThread({ title: title.trim(), content: content.trim(), categoryId });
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
                    <h2 className="text-xl font-bold text-foreground">New Thread</h2>
                    <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition cursor-pointer">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div>
                        <label className="block text-sm text-muted-foreground mb-1">Title</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Thread title..."
                            className="w-full bg-dark-hover border border-dark-border rounded-lg px-4 py-2.5 text-foreground placeholder-muted-foreground focus:outline-none focus:border-cyan-accent transition"
                        />
                    </div>

                    <div>
                        <label className="block text-sm text-muted-foreground mb-1">Content (optional)</label>
                        <textarea
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="What's on your mind?"
                            rows={4}
                            className="w-full bg-dark-hover border border-dark-border rounded-lg px-4 py-2.5 text-foreground placeholder-muted-foreground focus:outline-none focus:border-cyan-accent transition resize-none"
                        />
                    </div>

                    {error && <p className="text-red-400 text-sm">{error}</p>}

                    <div className="flex gap-3 justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2 rounded-lg bg-dark-hover text-muted-foreground hover:text-foreground transition text-sm font-medium cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-5 py-2 rounded-lg bg-cyan-accent text-foreground font-bold text-sm hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
                        >
                            {loading ? 'Creating...' : 'Create Thread'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function CategoryPage() {
    const { categoryId } = useParams();
    const { user } = useOutletContext();
    const navigate = useNavigate();

    const [showModal, setShowModal] = useState(false);
    const [createdThreads, setCreatedThreads] = useState([]);

    const { data: category, isLoading: categoryLoading, error: categoryError } = useCategoryById(categoryId);
    const { data: threadsData, isLoading: threadsLoading, error: threadsError } = useThreads();

    const allThreads = Array.isArray(threadsData)
        ? threadsData
        : (threadsData?.threads || threadsData?.content || threadsData?.data || []);

    const fetchedThreads = allThreads.filter((thread) => thread.categoryId === categoryId);
    const fetchedThreadIds = new Set(fetchedThreads.map((thread) => thread.id || thread.threadId));

    const optimisticThreads = createdThreads
        .filter((thread) => thread.categoryId === categoryId)
        .filter((thread) => !fetchedThreadIds.has(thread.id || thread.threadId));

    const threads = [...optimisticThreads, ...fetchedThreads];
    const loading = categoryLoading || threadsLoading;
    const error = categoryError?.message || threadsError?.message || '';

    const handleThreadCreated = (newThread) => {
        setCreatedThreads((prev) => [{ ...newThread, categoryId }, ...prev]);
    };

    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-4xl mx-auto">
                <button
                    onClick={() => navigate('/forum')}
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition mb-6 cursor-pointer text-sm"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Forum
                </button>

                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">
                            {categoryLoading ? 'Loading category...' : (category?.name || 'Unknown Category')}
                        </h1>
                        {category?.description && (
                            <p className="text-muted-foreground text-sm mt-1">{category.description}</p>
                        )}
                    </div>
                    {user && (
                        <button
                            onClick={() => setShowModal(true)}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-accent text-foreground font-bold text-sm hover:brightness-110 transition cursor-pointer"
                        >
                            <MessageSquarePlus className="w-4 h-4" />
                            New Thread
                        </button>
                    )}
                </div>

                {loading && (
                    <div className="text-center py-20 text-muted-foreground">Loading...</div>
                )}

                {!loading && error && threads.length === 0 && (
                    <div className="text-center py-6 text-red-400 text-sm bg-red-900/10 rounded-xl border border-red-900/30 mb-4 px-4">
                        {error}
                    </div>
                )}

                {!loading && (
                    <div className="rounded-xl overflow-hidden border border-dark-border">
                        <div className="grid grid-cols-[3fr_1fr] px-6 py-3 bg-dark-sidebar border-b border-dark-border">
                            <span className="text-foreground text-sm font-bold">Thread</span>
                            <span className="text-foreground text-sm font-bold">Activity</span>
                        </div>

                        {threads.length === 0 ? (
                            <div className="py-16 text-center text-muted-foreground bg-dark-sidebar">
                                No threads yet. Be the first to start one!
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2 p-3 bg-dark-sidebar">
                                {threads.map((thread) => {
                                    const id = thread.id || thread.threadId;
                                    return (
                                        <button
                                            key={id}
                                            onClick={() => navigate(`/forum/${categoryId}/${id}`)}
                                            className="grid grid-cols-[3fr_1fr] items-center px-5 py-4 bg-dark-hover rounded-xl hover:bg-white/5 transition cursor-pointer text-left w-full border border-dark-border"
                                        >
                                            <div className="flex items-center gap-3 min-w-0 mr-6">
                                                <ThreadInitial title={thread.title} />
                                                <div className="flex flex-col min-w-0">
                                                    <span className="text-foreground font-bold truncate">{thread.title}</span>
                                                    <span className="text-xs text-muted-foreground">
                                                        by {thread.authorName || thread.authorUsername || thread.author || 'Unknown'}
                                                    </span>
                                                    {thread.createdAt && (
                                                        <span className="flex items-center gap-1 text-xs text-muted-foreground/70 mt-0.5">
                                                            {formatDate(thread.createdAt)}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <ThreadStats thread={thread} />
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {showModal && (
                <CreateThreadModal
                    categoryId={categoryId}
                    onClose={() => setShowModal(false)}
                    onCreated={handleThreadCreated}
                />
            )}
        </main>
    );
}
