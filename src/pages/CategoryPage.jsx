import { useEffect, useState } from 'react';
import { useParams, useNavigate, useOutletContext } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, MessageSquarePlus, Heart, MessageCircle } from 'lucide-react';
import { createThread } from '../services/forumService';
import { useCategoryById, useThreads } from '../queries/forumQueries';
import { toast } from 'sonner';
import { Avatar } from '@/components/retroui/Avatar';
import { Button } from '@/components/retroui/Button';
import { Card } from '@/components/retroui/Card';
import { Dialog } from '@/components/retroui/Dialog';
import { Input } from '@/components/retroui/Input';
import { Text } from '@/components/retroui/Text';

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
        <Avatar className="w-9 h-9 shrink-0">
            <Avatar.Fallback className="text-sm font-semibold">{letter}</Avatar.Fallback>
        </Avatar>
    );
}

function ThreadStats({ thread }) {
    const likes = thread.likeCount ?? thread.likes ?? 0;
    const replies = thread.postCount ?? thread.replyCount ?? thread.replies ?? 0;

    return (
        <div className="flex items-center gap-5">
            <div className="flex items-center gap-1.5 text-muted-foreground">
                <Heart className="w-4 h-4" />
                <span className="text-sm">{likes}</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
                <MessageCircle className="w-4 h-4" />
                <span className="text-sm">{replies}</span>
            </div>
        </div>
    );
}

function CreateThreadModal({ categoryId, open, onClose, onCreated }) {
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
            await onCreated(thread);
            setTitle('');
            setContent('');
            toast.success('Thread posted successfully!');
            onClose();
        } catch (err) {
            setError(err.message);
            toast.error('Failed to create thread.', { description: err.message });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
            <Dialog.Content size="md">
                <Dialog.Header>
                    <span className="font-semibold text-sm">New Thread</span>
                </Dialog.Header>

                <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-4">
                    <div>
                        <label className="block text-sm text-muted-foreground mb-1">Title</label>
                        <Input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Thread title..."
                        />
                    </div>

                    <div>
                        <label className="block text-sm text-muted-foreground mb-1">Content <span className="text-muted-foreground/60">(optional)</span></label>
                        <textarea
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="What's on your mind?"
                            rows={4}
                            className="w-full rounded border-2 px-4 py-2.5 text-sm bg-background placeholder-muted-foreground focus:outline-none resize-none"
                        />
                    </div>

                    {error && <p className="text-red-400 text-sm">{error}</p>}

                    <Dialog.Footer>
                        <Button type="button" variant="outline" size="sm" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" size="sm" disabled={loading}>
                            {loading ? 'Creating...' : 'Create Thread'}
                        </Button>
                    </Dialog.Footer>
                </form>
            </Dialog.Content>
        </Dialog>
    );
}

export default function CategoryPage() {
    const { categoryId } = useParams();
    const { user } = useOutletContext();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const [showModal, setShowModal] = useState(false);
    const [createdThreads, setCreatedThreads] = useState([]);
    const [currentPage, setCurrentPage] = useState(0);
    const pageSize = 8;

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
    const totalPages = Math.ceil(threads.length / pageSize);

    useEffect(() => {
        if (currentPage > totalPages - 1) {
            setCurrentPage(Math.max(totalPages - 1, 0));
        }
    }, [currentPage, totalPages]);

    const paginatedThreads = threads.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

    const handleThreadCreated = async (newThread) => {
        setCreatedThreads((prev) => [{ ...newThread, categoryId }, ...prev]);
        setCurrentPage(0);
        await queryClient.invalidateQueries({ queryKey: ['forum', 'threads'] });
    };

    const renderPagination = () => {
        const maxVisiblePages = 5;
        let startPage = Math.max(0, currentPage - 2);
        let endPage = Math.min(totalPages - 1, startPage + maxVisiblePages - 1);
        if (endPage - startPage < maxVisiblePages - 1) {
            startPage = Math.max(0, endPage - maxVisiblePages + 1);
        }

        const pages = [];
        for (let i = startPage; i <= endPage; i++) {
            pages.push(
                <Button
                    key={i}
                    variant={i === currentPage ? 'default' : 'outline'}
                    onClick={() => setCurrentPage(i)}
                    className="w-10 h-10 p-0 justify-center"
                >
                    {i + 1}
                </Button>
            );
        }
        return pages;
    };

    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-4xl mx-auto">
                <Button variant="outline" size="sm" onClick={() => navigate('/forum')} className="mb-6 gap-2">
                    <ArrowLeft className="w-4 h-4" />
                    Back to Forum
                </Button>

                <div className="flex items-center justify-between mb-8">
                    <div>
                        <Text as="h2" className="text-foreground">
                            {categoryLoading ? 'Loading...' : (category?.name || 'Unknown Category')}
                        </Text>
                        {category?.description && (
                            <p className="text-muted-foreground text-sm mt-1">{category.description}</p>
                        )}
                    </div>
                    {user && (
                        <Button onClick={() => setShowModal(true)} className="gap-2">
                            <MessageSquarePlus className="w-4 h-4" />
                            New Thread
                        </Button>
                    )}
                </div>

                {loading && (
                    <p className="text-center py-20 text-muted-foreground">Loading...</p>
                )}

                {!loading && error && threads.length === 0 && (
                    <p className="text-center py-6 text-red-400 text-sm bg-red-900/10 rounded-xl border border-red-900/30 mb-4 px-4">
                        {error}
                    </p>
                )}

                {!loading && (
                    <Card className="w-full rounded-xl overflow-hidden shadow-none">
                        <div className="grid grid-cols-[3fr_1fr] px-6 py-3 bg-muted border-b-2 border-black">
                            <span className="text-muted-foreground text-sm font-bold">Thread</span>
                            <span className="text-muted-foreground text-sm font-bold">Activity</span>
                        </div>

                        {threads.length === 0 ? (
                            <p className="py-16 text-center text-muted-foreground">
                                No threads yet. Be the first to start one!
                            </p>
                        ) : (
                            <div className="flex flex-col gap-2 p-3">
                                {paginatedThreads.map((thread) => {
                                    const id = thread.id || thread.threadId;
                                    return (
                                        <button
                                            key={id}
                                            onClick={() => navigate(`/forum/${categoryId}/${id}`)}
                                            className="grid grid-cols-[3fr_1fr] items-center px-5 py-4 rounded-xl border-2 border-black bg-card hover:bg-muted transition cursor-pointer text-left w-full shadow-shadow hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none"
                                        >
                                            <div className="flex items-center gap-3 min-w-0 mr-6">
                                                <ThreadInitial title={thread.title} />
                                                <div className="flex flex-col min-w-0">
                                                    <span className="text-foreground font-bold truncate">{thread.title}</span>
                                                    <span className="text-xs text-muted-foreground">
                                                        by {thread.authorName || thread.authorUsername || thread.author || 'Unknown'}
                                                    </span>
                                                    {thread.createdAt && (
                                                        <span className="text-xs text-muted-foreground/70 mt-0.5">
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
                    </Card>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex justify-center gap-2 mt-4">
                        <Button
                            variant="outline"
                            onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                            disabled={currentPage === 0}
                        >
                            Previous
                        </Button>
                        {renderPagination()}
                        <Button
                            variant="outline"
                            onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                            disabled={currentPage === totalPages - 1}
                        >
                            Next
                        </Button>
                    </div>
                )}
            </div>

            <CreateThreadModal
                categoryId={categoryId}
                open={showModal}
                onClose={() => setShowModal(false)}
                onCreated={handleThreadCreated}
            />
        </main>
    );
}
