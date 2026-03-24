import { useQuery } from '@tanstack/react-query';
import { getApprovedDictionaryTags, getTagDictionaryEntry } from '../services/dictionaryService';

function toPreview(definition) {
    const text = (definition || '').trim();
    if (!text) return 'No definition yet. Be the first to suggest one.';
    return text.length > 180 ? `${text.slice(0, 180)}...` : text;
}

function formatDate(dateValue) {
    if (!dateValue) return '';
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function isRecentlyCreated(dateValue, days = 7) {
    if (!dateValue) return false;

    const createdAt = new Date(dateValue);
    if(Number.isNaN(createdAt.getTime())) return false;

    const now = Date.now();
    const ageInDays = (now-createdAt.getTime()) / (1000*60*60*24);
    return ageInDays>=0 && ageInDays<days;
}

function toDefinitionCards(apiResponse) {
    const tags = Array.isArray(apiResponse) ? apiResponse : [];

    return tags.map((tag) => ({
        id: tag.tagId || tag.id,
        word: tag.tagName || 'Untitled',
        hasDefinition: !!(tag.definition || '').trim(),
        preview: toPreview(tag.definition),
        createdAt: tag.createdAt || null,
        date: formatDate(tag.createdAt),
        isNew: isRecentlyCreated(tag.createdAt),
        upvotes: tag.likeCount ?? 0,
    }));
}

export function useDefinitionCards() {
    return useQuery({
        queryKey: ['dictionary', 'cards'],
        queryFn: async () => {
            const response = await getApprovedDictionaryTags();
            if (response instanceof Error) {
                throw response;
            }
            return toDefinitionCards(response).sort(
                (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
            );
        },
        staleTime: 5 * 60 * 1000,
        gcTime: 15 * 60 * 1000,
        refetchOnWindowFocus: false,
    });
}

export function useTagDictionaryEntry(tagId) {
    return useQuery({
        queryKey: ['dictionary', 'entry', tagId],
        queryFn: () => getTagDictionaryEntry(tagId),
        enabled: !!tagId,
        staleTime: 2 * 60 * 1000,
        gcTime: 10 * 60 * 1000,
        refetchOnWindowFocus: false,
    });
}
