import { ThumbsUp } from 'lucide-react';
import { Card } from '@/components/retroui/Card';
import { Button } from '@/components/retroui/Button';
import { Text } from '@/components/retroui/Text';

export default function DefinitionCard({ item, onReadMore, onToggleLike, liked, likes, canLike }) {
    return (
        <Card className="w-full rounded-lg border-2 border-black shadow-none overflow-hidden">
            <Card.Content className="p-4">
                <div className="mb-2">
                    <div className="flex items-center gap-2">
                        <Text as="h2" className="text-xl font-black text-foreground">
                            {item.word}
                        </Text>
                        {item.isNew && (
                            <span className="inline-flex items-center rounded-full border border-black bg-[#FFE066] px-2 py-0.5 text-xs font-black uppercase tracking-wide text-black">
                                new!
                            </span>
                        )}
                    </div>
                </div>

                <Text as="p" className="text-sm leading-relaxed whitespace-pre-line mb-3">
                    {item.preview}
                </Text>

                <Text as="p" className="text-xs text-muted-foreground mb-3">
                    {item.date ? <>Added {item.date}</> : 'Community tag'}
                </Text>

                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center rounded-full border border-border overflow-hidden">
                        <button
                            className={`px-3 py-1.5 flex items-center gap-1.5 transition ${liked ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'} ${!canLike ? 'opacity-60 cursor-not-allowed' : ''}`}
                            onClick={() => onToggleLike(item.id)}
                            disabled={!canLike}
                        >
                            <ThumbsUp className="w-3 h-3" />
                            <span className="text-xs font-semibold">{likes}</span>
                        </button>
                    </div>

                    <Button size="sm" onClick={() => onReadMore(item)}>
                        Read More
                    </Button>
                </div>
            </Card.Content>
        </Card>
    );
}