import { ThumbsUp } from 'lucide-react';
import { Card } from '@/components/retroui/Card';
import { Button } from '@/components/retroui/Button';
import { Text } from '@/components/retroui/Text';

export default function DefinitionCard({ item, onReadMore, onToggleLike, liked, likes, canLike }) {
    return (
        <Card className="w-full rounded-xl border-2 border-black shadow-none overflow-hidden">
            <Card.Content className="p-6 md:p-8">
                <div className="mb-4">
                    <div className="flex items-center gap-3">
                        <Text as="h2" className="text-4xl font-black text-foreground">
                            {item.word}
                        </Text>
                        {item.isNew && (
                            <span className="inline-flex items-center rounded-full border border-black bg-[#FFE066] px-3 py-1 text-s font-black uppercase tracking-wide">
                                new!
                            </span>
                        )}
                    </div>
                </div>

                <Text as="p" className="text-2xl leading-relaxed whitespace-pre-line mb-6">
                    {item.preview}
                </Text>

                <Text as="p" className="text-sm text-muted-foreground mb-6">
                    {item.date ? <>Added {item.date}</> : 'Community tag'}
                </Text>

                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center rounded-full border border-border overflow-hidden">
                        <button
                            className={`px-4 py-2 flex items-center gap-2 transition ${liked ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'} ${!canLike ? 'opacity-60 cursor-not-allowed' : ''}`}
                            onClick={() => onToggleLike(item.id)}
                            disabled={!canLike}
                        >
                            <ThumbsUp className="w-4 h-4" />
                            <span className="text-sm font-semibold">{likes}</span>
                        </button>
                    </div>

                    <Button onClick={() => onReadMore(item)}>
                        Read More
                    </Button>
                </div>
            </Card.Content>
        </Card>
    );
}
