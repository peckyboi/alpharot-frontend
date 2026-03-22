import { Search, BookA } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { toast } from 'sonner';
import { Input } from '@/components/retroui/Input';
import { Text } from '@/components/retroui/Text';
import { useDefinitionCards } from '../queries/dictionaryQueries';
import DefinitionCard from "../components/definition/DefinitionCard";
import DefinitionAlphabetSidebar from "../components/definition/DefinitionAlphabetSidebar";

export default function DefinitionPage() {
    const navigate = useNavigate();
    const { user } = useOutletContext();
    const [search, setSearch] = useState('');
    const [selectedLetter, setSelectedLetter] = useState('#');
    const [likedById, setLikedById] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('definitionLikes') || '{}');
        } catch {
            return {};
        }
    });

    useEffect(() => {
        localStorage.setItem('definitionLikes', JSON.stringify(likedById));
    }, [likedById]);

    useEffect(() => {
        if (search.trim() && selectedLetter !== '#') {
            setSelectedLetter('#');
        }
    }, [search, selectedLetter]);

    const { data: tags = [], isLoading, error } = useDefinitionCards();

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        const searched = q
            ? tags.filter((t) => (t.word || '').toLowerCase().includes(q))
            : tags;

        if (selectedLetter === '#') return searched;

        return searched.filter((t) => {
            const firstChar = (t.word || '').trim().charAt(0).toUpperCase();
            return firstChar === selectedLetter;
        });
    }, [search, selectedLetter, tags]);

    const openTag = (item) => {
        navigate(`/definition/${item.id}`);
    };

    const handleSelectLetter = (letter) => {
        setSearch('');
        setSelectedLetter(letter);
    };

    const toggleLike = (id) => {
        if (!user) {
            toast.error('Please log in to like definitions.');
            return;
        }
        setLikedById((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    return (
        <main className="flex-1 bg-background">
            <div className="sticky top-0 z-20 border-b-2 border-black bg-muted">
                <div className="w-full px-6 py-3 flex items-center gap-6">
                    <div className="w-80 shrink-0 flex items-center gap-3">
                        <BookA /><Text as="h3" className="font-black tracking-tight">Definition</Text>
                    </div>
                    <div className="flex-1 max-w-5xl">
                        <div className="relative w-full max-w-xl ml-auto">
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
            </div>
            <div className="w-full px-6 py-6 flex gap-6 items-start">
                <DefinitionAlphabetSidebar
                    selectedLetter={selectedLetter}
                    onSelectLetter={handleSelectLetter}
                />

                <section className="flex-1 max-w-5xl space-y-5">
                    {isLoading && <Text as="p" className="text-muted-foreground">Loading tags...</Text>}
                    {error && <Text as="p" className="text-red-500">{error.message}</Text>}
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
                </section>
            </div>
        </main>
    );
}
