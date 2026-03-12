import { useState, useEffect } from "react";
import { Tag, X, Loader2 } from "lucide-react";
import { tagCache, fetchTagById } from "./TagUtils";

/**
 * Advanced tag pill component with loading states and approval status
 * Based on VideoReviewPage implementation
 * 
 * @param {string} tagId - Tag ID to display
 * @param {function} onRemove - Optional remove handler
 * @param {boolean} removing - Loading state for remove action
 */
export default function EditableTagPill({ tagId, onRemove, removing }) {
    const [tag, setTag] = useState(tagCache.get(tagId) || null);
    const [loading, setLoading] = useState(!tagCache.has(tagId));

    useEffect(() => {
        if (tagCache.has(tagId)) {
            setTag(tagCache.get(tagId));
            setLoading(false);
            return;
        }

        let cancelled = false;

        fetchTagById(tagId).then((data) => {
            if (!cancelled && data) {
                setTag(data);
            }
            if (!cancelled) {
                setLoading(false);
            }
        });

        return () => {
            cancelled = true;
        };
    }, [tagId]);

    if (loading) {
        return (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-dark-bg border border-dark-border text-text-muted">
                <Loader2 className="w-3 h-3 animate-spin" />
            </span>
        );
    }

    if (!tag) {
        return null;
    }

    return (
        <span
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${
                tag.isApproved
                    ? "bg-cyan-900/30 border-cyan-700 text-cyan-300"
                    : "bg-yellow-900/30 border-yellow-600 text-yellow-300"
            }`}
        >
            <Tag className="w-3 h-3" />
            {tag.tagName}
            {!tag.isApproved && (
                <span className="text-yellow-400 text-[10px]">(pending)</span>
            )}
            {onRemove && (
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onRemove(tagId);
                    }}
                    disabled={removing}
                    className={`ml-1 p-0.5 rounded-full ${
                        tag.isApproved
                            ? "hover:bg-cyan-800 text-cyan-300 hover:text-cyan-200"
                            : "hover:bg-yellow-800 text-yellow-300 hover:text-yellow-200"
                    } transition disabled:opacity-50`}
                    title="Remove tag"
                >
                    {removing ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                        <X className="w-3 h-3" />
                    )}
                </button>
            )}
        </span>
    );
}
