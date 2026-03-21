import { ArrowLeft, Search, ThumbsUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { Button } from '@/components/retroui/Button';
import { Card } from '@/components/retroui/Card';
import { Input } from '@/components/retroui/Input';
import { Text } from '@/components/retroui/Text';
import { useTagDictionaryEntry } from '../queries/dictionaryQueries';

const EXAMPLE_PREVIEW_LIMIT = 220;
const EXAMPLES_PER_PAGE = 3;

export default function DefinitionDetailPage() {
    const navigate = useNavigate();
    const { userRole } = useOutletContext();
    const { id } = useParams();
    const [likedById, setLikedById] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('definitionLikes') || '{}');
        } catch {
            return {};
        }
    });
    const [expandedExamples, setExpandedExamples] = useState({});
    const [examplePage, setExamplePage] = useState(0);

    const { data, isLoading, error } = useTagDictionaryEntry(id);

    const tag = data?.tag;
    const examples = Array.isArray(data?.examples) ? data.examples : [];
    const hasDefinition = !!(tag?.definition || '').trim();
    const likes = (tag?.likeCount ?? 0) + (likedById[id] ? 1 : 0);
    const canSuggest = ['contributor', 'moderator', 'admin'].includes((userRole || '').toLowerCase());
    const totalExamplePages = Math.max(1, Math.ceil(examples.length / EXAMPLES_PER_PAGE));
    const paginatedExamples = examples.slice(
        examplePage * EXAMPLES_PER_PAGE,
        (examplePage + 1) * EXAMPLES_PER_PAGE
    );

    useEffect(() => {
        localStorage.setItem('definitionLikes', JSON.stringify(likedById));
    }, [likedById]);

    useEffect(() => {
        setExamplePage(0);
        setExpandedExamples({});
    }, [id, examples.length]);

    const toggleLike = () => {
        setLikedById((prev) => ({ ...prev, [id]: !prev[id] }));
    };
    const toggleExample = (exampleId) => {
        setExpandedExamples((prev) => ({ ...prev, [exampleId]: !prev[exampleId] }));
    };
    const renderExamplePagination = () => (
        <div className="flex items-center gap-2">
            {Array.from({ length: totalExamplePages }).map((_, i) => (
                <Button
                    key={i}
                    variant={examplePage === i ? 'default' : 'outline'}
                    onClick={() => setExamplePage(i)}
                    className="min-w-10"
                >
                    {i + 1}
                </Button>
            ))}
        </div>
    );

    return (
        <main className="flex-1 bg-background">
            <div className="sticky top-0 z-20 border-b-2 border-black bg-background">
                <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
                    <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate('/definition')}>
                        <ArrowLeft className="w-4 h-4" />
                        Back
                    </Button>
                    <div className="relative flex-1 max-w-xl ml-auto">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input placeholder="Type any word..." className="pl-9 border-black" />
                    </div>
                </div>
            </div>

            <div className="max-w-5xl mx-auto px-4 py-6">
                {isLoading && <Text as="p" className="text-muted-foreground">Loading definition...</Text>}
                {error && <Text as="p" className="text-red-500">{error.message}</Text>}

                {!isLoading && !error && tag && (
                    <Card className="w-full rounded-xl border-2 border-black shadow-none overflow-hidden">
                        <Card.Content className="p-8 md:p-10 space-y-7">
                            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                                <Text as="h1" className="text-6xl font-black text-foreground">
                                    {tag.tagName}
                                </Text>

                                <div className="flex flex-wrap items-center justify-end gap-2">
                                    <button
                                        className={`px-4 py-2 flex items-center gap-2 rounded-full border border-border transition ${likedById[id] ? 'bg-primary text-primary-foreground border-primary' : 'hover:bg-muted'}`}
                                        onClick={toggleLike}
                                    >
                                        <ThumbsUp className="w-4 h-4" />
                                        <span className="text-sm font-semibold">{likes}</span>
                                    </button>
                                    {canSuggest && (
                                        <Button
                                            variant="outline"
                                            onClick={() => navigate(`/definition/${id}/suggest`)}
                                        >
                                            Suggest New Definition / Example
                                        </Button>
                                    )}
                                </div>
                            </div>

                            {hasDefinition ? (
                                <section className="space-y-4">
                                    <Text as="h2" className="text-5xl font-black">Definition</Text>
                                    <Text as="p" className="text-2xl leading-relaxed whitespace-pre-line">{tag.definition}</Text>
                                </section>
                            ) : (
                                <section className="space-y-4">
                                    <Text as="h2" className="text-5xl font-black">Definition coming soon</Text>
                                    <Text as="p" className="text-2xl leading-relaxed">
                                        This term does not have an approved definition yet.
                                        You can submit one using the button above.
                                    </Text>
                                </section>
                            )}

                            <section className="space-y-4">
                                <Text as="h3" className="text-4xl font-black">Examples</Text>
                                {examples.length === 0 ? (
                                    <Text as="p" className="text-2xl leading-relaxed">
                                        No examples have been shared yet.
                                    </Text>
                                ) : (
                                    <div className="space-y-3">
                                        {paginatedExamples.map((example, index) => {
                                            const absoluteIndex = examplePage * EXAMPLES_PER_PAGE + index;
                                            const exampleId = example.exampleId || example.id || `example-${absoluteIndex}`;
                                            const content = (example.example || '').trim();
                                            const isLong = content.length > EXAMPLE_PREVIEW_LIMIT;
                                            const isExpanded = !!expandedExamples[exampleId];
                                            const textToShow = isLong && !isExpanded
                                                ? `${content.slice(0, EXAMPLE_PREVIEW_LIMIT)}...`
                                                : content;

                                            return (
                                                <div
                                                    key={exampleId}
                                                    className="w-full rounded-lg border-2 border-black bg-muted px-4 py-3"
                                                >
                                                    <Text as="p" className="text-xl leading-relaxed">
                                                        {textToShow}
                                                    </Text>
                                                    {isLong && (
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleExample(exampleId)}
                                                            className="mt-2 text-sm font-semibold text-primary hover:underline"
                                                        >
                                                            {isExpanded ? 'View less' : 'View more'}
                                                        </button>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                                {examples.length > 0 && totalExamplePages > 1 && (
                                    <div className="flex justify-center gap-2 pt-2">
                                        <Button
                                            variant="outline"
                                            onClick={() => setExamplePage((p) => Math.max(0, p - 1))}
                                            disabled={examplePage === 0}
                                        >
                                            Previous
                                        </Button>
                                        {renderExamplePagination()}
                                        <Button
                                            variant="outline"
                                            onClick={() => setExamplePage((p) => Math.min(totalExamplePages - 1, p + 1))}
                                            disabled={examplePage === totalExamplePages - 1}
                                        >
                                            Next
                                        </Button>
                                    </div>
                                )}
                            </section>
                        </Card.Content>
                    </Card>
                )}
            </div>
        </main>
    );
}
