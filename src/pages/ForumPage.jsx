import { useNavigate } from 'react-router-dom';
import { useApprovedCategories, useThreads } from '../queries/forumQueries';
import { Avatar } from '@/components/retroui/Avatar';
import { Card } from '@/components/retroui/Card';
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

function CategoryInitial({ name }) {
    const letter = name?.charAt(0)?.toUpperCase() || '?';
    return (
        <Avatar className="w-9 h-9 shrink-0">
            <Avatar.Fallback className="text-sm font-semibold">{letter}</Avatar.Fallback>
        </Avatar>
    );
}

function LastThreadInfo({ thread }) {
    if (!thread) {
        return <p className="text-muted-foreground text-sm italic">No posts yet</p>;
    }

    const avatarUrl = thread.authorAvatarUrl || thread.authorProfilePicture || thread.authorAvatar || thread.profilePictureUrl;
    const username = thread.authorName || thread.authorUsername || thread.author || thread.username || 'Unknown';
    const date = formatDate(thread.createdAt || thread.timestamp);

    return (
        <div className="flex items-start gap-3 overflow-hidden">
            <Avatar className="w-9 h-9 shrink-0 mt-0.5">
                {avatarUrl && <Avatar.Image src={avatarUrl} alt={username} />}
                <Avatar.Fallback className="text-xs">{username.charAt(0).toUpperCase()}</Avatar.Fallback>
            </Avatar>
            <div className="flex flex-col min-w-0 flex-1">
                <span className="text-sm text-foreground truncate">{thread.title}</span>
                <span className="text-xs text-muted-foreground mt-0.5 truncate">by {username}</span>
                <span className="text-xs text-muted-foreground">{date}</span>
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
                <Text as="h2" className="mb-8">Our Amazing Forum</Text>

                <Card className="w-full rounded-xl overflow-hidden shadow-none">
                    <div className="grid grid-cols-[3fr_1fr] px-6 py-3 bg-muted border-b-2 border-black">
                        <span className="text-muted-foreground text-sm font-bold">Category</span>
                        <span className="text-muted-foreground text-sm font-bold">Last Post</span>
                    </div>

                    <div className="flex flex-col gap-2 p-3">
                        {loading ? (
                            <p className="px-3 py-6 text-sm text-muted-foreground">Loading forum categories...</p>
                        ) : error ? (
                            <p className="px-3 py-6 text-sm text-red-400">{error}</p>
                        ) : categories.length === 0 ? (
                            <p className="px-3 py-6 text-sm text-muted-foreground">No approved categories available yet.</p>
                        ) : categories.map((cat) => (
                            <button
                                key={cat.id}
                                onClick={() => navigate(`/forum/${cat.id}`)}
                                className="grid grid-cols-[3fr_1fr] items-center px-5 py-4 rounded-xl border-2 border-black bg-card hover:bg-muted transition cursor-pointer text-left w-full shadow-shadow hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none"
                            >
                                <div className="flex items-center gap-3">
                                    <CategoryInitial name={cat.name} />
                                    <span className="text-foreground font-bold">{cat.name}</span>
                                </div>
                                <LastThreadInfo thread={latestByCategory[cat.id]} />
                            </button>
                        ))}
                    </div>
                </Card>
            </div>
        </main>
    );
}
