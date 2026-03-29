import { Search, BookA } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { toast } from 'sonner';
import { Input } from '@/components/retroui/Input';
import { Text } from '@/components/retroui/Text';
import { Loader } from '@/components/retroui/Loader';
import { useDefinitionCards } from '../queries/dictionaryQueries';
import DefinitionCard from "../components/definition/DefinitionCard";
import BossBattle from '../components/BossBattle';
import { getBosses, getBossQuestions } from '../services/bossBattleService';

// ── Module-level cache — persists for the entire browser session across navigation ──
// Once populated, re-visiting this page skips the fetch entirely
const bossCache = { bosses: [], questions: [], loaded: false, loading: false };

function preloadBossData() {
    if (bossCache.loaded || bossCache.loading) return;
    bossCache.loading = true;

    Promise.all([getBosses(), getBossQuestions()])
        .then(([bosses, questions]) => {
            bossCache.bosses    = bosses;
            bossCache.questions = questions;
            bossCache.loaded    = true;
            bossCache.loading   = false;
        })
        .catch(() => {
            bossCache.loading = false;
        });
}

export default function DefinitionPage() {
    const navigate = useNavigate();
    const { user } = useOutletContext();
    const [search, setSearch] = useState('');
    const [bossBattleOpen, setBossBattleOpen] = useState(false);
    const [likedById, setLikedById] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('definitionLikes') || '{}');
        } catch {
            return {};
        }
    });

    // ── Trigger preload on mount — uses cache so re-visits are instant ────────
    useEffect(() => {
        preloadBossData();
    }, []);

    useEffect(() => {
        localStorage.setItem('definitionLikes', JSON.stringify(likedById));
    }, [likedById]);

    const { data: tags = [], isLoading, error } = useDefinitionCards();

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return tags;
        return tags.filter((t) => (t.word || '').toLowerCase().includes(q));
    }, [search, tags]);

    const openTag = (item) => {
        navigate(`/dictionary/${item.id}`);
    };

    const toggleLike = (id) => {
        if (!user) {
            toast.error('Please log in to like definitions.');
            return;
        }
        setLikedById((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    return (
        <main className="flex-1 bg-background relative">
            <div className="sticky top-0 z-20 border-b-2 border-black bg-muted">
                <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
                    <BookA /><Text as="h3" className="font-black tracking-tight">Definition</Text>
                    <div className="relative flex-1 max-w-xl ml-auto">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Type any word..."
                            className="pl-9 border-black bg-background"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
                {isLoading && (
                    <div className="flex items-center justify-center min-h-[60vh]">
                        <Loader size="md" />
                    </div>
                )}
                {error && <Text as="p" className="text-destructive">{error.message}</Text>}
                {!isLoading && !error && filtered.length === 0 && (
                    <Text as="p" className="text-muted-foreground">No tags found.</Text>
                )}
                {filtered.map((item) => {
                    const isLiked = !!user && !!likedById[item.id];
                    const displayedLikes = item.upvotes + (likedById[item.id] ? 1 : 0);
                    return (
                        <DefinitionCard
                            key={item.id}
                            item={item}
                            onReadMore={openTag}
                            onToggleLike={toggleLike}
                            liked={isLiked}
                            likes={displayedLikes}
                            canLike={!!user}
                        />
                    );
                })}
            </div>

            {/* ── Boss Battle Sticker ─────────────────────────────────────────── */}
            <button
                onClick={() => setBossBattleOpen(true)}
                aria-label="Open Boss Battle minigame"
                className="
                    fixed bottom-6 right-6 z-30
                    flex flex-col items-center justify-center gap-0.5
                    w-16 h-16
                    bg-black
                    rounded-full
                    ring-2 ring-orange-500 ring-offset-2 ring-offset-background
                    shadow-[3px_3px_0px_0px_#000]
                    hover:shadow-[1px_1px_0px_0px_#000]
                    hover:translate-x-[2px] hover:translate-y-[2px]
                    active:shadow-none active:translate-x-[3px] active:translate-y-[3px]
                    transition-all duration-100
                    cursor-pointer
                    group
                    select-none
                "
            >
                <span className="text-xl leading-none group-hover:scale-125 transition-transform duration-150">
                    💀
                </span>
                <span className="text-[8px] font-black tracking-widest uppercase text-orange-500 leading-none">
                    BOSS
                </span>
                <span className="text-[8px] font-black tracking-widest uppercase text-white leading-none">
                    BATTLE
                </span>
            </button>

            {/* ── Boss Battle Modal ───────────────────────────────────────────── */}
            <BossBattle
                open={bossBattleOpen}
                onClose={() => setBossBattleOpen(false)}
                preloadedBosses={bossCache.bosses}
                preloadedQuestions={bossCache.questions}
            />
        </main>
    );
}