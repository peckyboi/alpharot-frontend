import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getModerationQueue } from '../services/forumService';

export default function ModerationQueue() {
    const [queue, setQueue] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        const fetchQueue = async () => {
            try {
                const { threads, posts } = await getModerationQueue();

                const getPreview = (text) => {
                    if (!text) return 'No content';
                    return text.length > 50 ? text.substring(0, 50) + '...' : text;
                };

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

                const combined = [...normalizedThreads, ...normalizedPosts].sort(
                    (a, b) => b.flagCount - a.flagCount
                );

                setQueue(combined);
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

    if (loading) return <main className="flex-1 overflow-y-auto p-8 text-center text-text-muted">Loading queue...</main>;
    if (error) return <main className="flex-1 overflow-y-auto p-8 text-center text-red-400">{error}</main>;

    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-5xl mx-auto">
                <h1 className="text-3xl font-bold text-white mb-8">Flagged Content</h1>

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
                        {queue.length === 0 ? (
                            <div className="p-8 text-center text-text-muted text-sm">No flagged content in the queue.</div>
                        ) : (
                            queue.map((item) => (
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
                                        <button
                                            onClick={() => navigate(item.route)}
                                            className="text-text-muted hover:text-white text-sm transition cursor-pointer"
                                        >
                                            review flags &gt;
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
}