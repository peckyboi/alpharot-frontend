import { useNavigate } from 'react-router-dom';
import { useApprovedCategories, useThreads } from '../queries/forumQueries';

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

function CategoryInitial({ name }) {
    const letter = name?.charAt(0)?.toUpperCase() || '?';
    return (
        <div className="w-9 h-9 rounded-full bg-purple-300/20 flex items-center justify-center shrink-0">
            <span className="text-purple-200 font-semibold text-sm">{letter}</span>
        </div>
    );
}

function LastThreadInfo({ thread }) {
    if (!thread) {
        return <div className="text-text-muted text-sm italic text-left w-full">No posts yet</div>;
    }

    const avatarUrl = thread.authorAvatarUrl || thread.authorProfilePicture || thread.authorAvatar || thread.profilePictureUrl;
    const username = thread.authorName || thread.authorUsername || thread.author || thread.username || 'Unknown';
    const date = formatDate(thread.createdAt || thread.timestamp);

    return (
        <div className="flex items-start justify-start gap-3 w-full text-left overflow-hidden">
            {avatarUrl ? (
                <img
                    src={avatarUrl}
                    alt={username}
                    className="w-9 h-9 rounded-full object-cover shrink-0 mt-0.5"
                    onError={(e) => { e.target.style.display = 'none'; }}
                />
            ) : (
                <div className="w-9 h-9 rounded-full bg-gray-700 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-xs text-gray-400">{username.charAt(0).toUpperCase()}</span>
                </div>
            )}
            <div className="flex flex-col min-w-0 flex-1">
                <span className="text-sm text-foreground truncate block w-full">
                    Title: {thread.title}
                </span>
                <span className="text-xs text-text-muted mt-1 truncate block w-full">
                    by {username}
                </span>
                <span className="text-xs text-text-muted block">
                    {date}
                </span>
            </div>
        </div>
    );
}

export default function ForumPage() {
    const navigate = useNavigate();
    const { data: categories = [], error: categoriesError, isLoading: categoriesLoading } = useApprovedCategories();
    const { data: threadsData, error: threadsError, isLoading: threadsLoading } = useThreads();

    const allThreads = Array.isArray(threadsData)
        ? threadsData
        : (threadsData?.threads || threadsData?.content || threadsData?.data || []);

    const validCategoryIds = new Set(categories.map((cat) => cat.id));
    const latestByCategory = {};
    allThreads.forEach((thread) => {
        const cat = thread.categoryId;
        if (!cat || !validCategoryIds.has(cat)) return;
        const existing = latestByCategory[cat];
        if (!existing || new Date(thread.createdAt) > new Date(existing.createdAt)) {
            latestByCategory[cat] = thread;
        }
    });

    const loading = categoriesLoading || threadsLoading;
    const error = categoriesError?.message || threadsError?.message || '';

    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-4xl mx-auto">
                <h1 className="text-3xl font-bold text-foreground mb-8">Our Amazing Forum</h1>

                <div className="rounded-xl overflow-hidden border border-dark-border">
                    <div className="grid grid-cols-[3fr_1fr] px-6 py-3 bg-dark-sidebar border-b border-dark-border">
                        <span className="text-text-muted text-sm font-bold">Category</span>
                        <span className="text-text-muted text-sm font-bold">Last Post</span>
                    </div>

                    <div className="flex flex-col gap-2 p-3 bg-dark-sidebar">
                        {loading ? (
                            <div className="px-3 py-6 text-sm text-text-muted">Loading forum categories...</div>
                        ) : error ? (
                            <div className="px-3 py-6 text-sm text-red-400">{error}</div>
                        ) : categories.length === 0 ? (
                            <div className="px-3 py-6 text-sm text-text-muted">No approved categories available yet.</div>
                        ) : categories.map((cat) => (
                            <button
                                key={cat.id}
                                onClick={() => navigate(`/forum/${cat.id}`)}
                                className="grid grid-cols-[3fr_1fr] items-center px-5 py-4 bg-dark-hover rounded-xl hover:bg-white/5 transition cursor-pointer text-left w-full border border-dark-border"
                            >
                                <div className="flex items-center gap-3">
                                    <CategoryInitial name={cat.name} />
                                    <span className="text-foreground font-bold">{cat.name}</span>
                                </div>
                                <LastThreadInfo thread={latestByCategory[cat.id]} />
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </main>
    );
}
