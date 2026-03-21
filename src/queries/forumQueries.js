import { useQuery } from '@tanstack/react-query';
import { getThreads } from '../services/forumService';
import { getApprovedTags } from '../services/tagService';

function toCategoryList(apiResponse) {
    let tags = [];

    if (apiResponse && Array.isArray(apiResponse.data)) {
        tags = apiResponse.data;
    } else if (Array.isArray(apiResponse)) {
        tags = apiResponse;
    }

    return tags
        .filter((tag) => tag && (tag.isApproved === undefined || tag.isApproved === true))
        .map((tag) => ({
            id: tag.tagId || tag.id,
            name: tag.tagName || tag.name || 'Untitled Category',
            description: tag.description || '',
        }))
        .filter((category) => Boolean(category.id));
}

export function useApprovedCategories() {
    return useQuery({
        queryKey: ['forum', 'categories'],
        queryFn: async () => {
            const response = await getApprovedTags();
            if (response instanceof Error) {
                throw response;
            }
            return toCategoryList(response);
        },
        staleTime: 5 * 60 * 1000,
        gcTime: 15 * 60 * 1000,
        refetchOnWindowFocus: false,
    });
}

export function useThreads() {
    return useQuery({
        queryKey: ['forum', 'threads'],
        queryFn: getThreads,
        staleTime: 30 * 1000,
        gcTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
    });
}

export function useCategoryById(categoryId) {
    const categoriesQuery = useApprovedCategories();
    const matchedCategory =
        categoriesQuery.data?.find((category) => category.id === categoryId) ?? null;

    return {
        ...categoriesQuery,
        data: matchedCategory,
    };
}
