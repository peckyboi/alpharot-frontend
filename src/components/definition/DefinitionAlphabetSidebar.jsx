import { Button } from '@/components/retroui/Button';
import { Text } from '@/components/retroui/Text';
import { Tags } from 'lucide-react';

const LETTER_FILTERS = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];

export default function DefinitionAlphabetSidebar({ selectedLetter, onSelectLetter }) {
    return (
        <aside className="trending-scroll w-80 h-[85vh] bg-card border-2 border-border rounded-base shadow-md p-6 overflow-y-auto sticky top-24">
            <div className="flex items-center gap-2 mb-4">
                <Tags className="w-5 h-5 text-primary" />
                <Text as="h4" className="mb-0 leading-none">Categories</Text>
            </div>
            <div className="grid grid-cols-3 gap-3">
                {LETTER_FILTERS.map((letter) => (
                    <Button
                        key={letter}
                        variant={selectedLetter === letter ? 'default' : 'outline'}
                        onClick={() => onSelectLetter(letter)}
                        className="h-12 px-0 text-base justify-center"
                    >
                        {letter}
                    </Button>
                ))}
            </div>
        </aside>
    );
}
