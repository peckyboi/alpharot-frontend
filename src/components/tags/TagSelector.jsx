import { useState, useEffect } from "react";
import { getAuth } from "firebase/auth";
import { Tag as TagIcon, Loader2 } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL;

/**
 * Searchable tag dropdown selector
 * Filters out already-selected tags
 * 
 * @param {array} excludedTagIds - Tag IDs already selected
 * @param {function} onSelectTag - Handler when tag is selected
 * @param {boolean} disabled - Disable selection
 */
export default function TagSelector({ excludedTagIds = [], onSelectTag, disabled = false }) {
    const [allTags, setAllTags] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchAllTags();
    }, []);

    const fetchAllTags = async () => {
        setLoading(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/tags/approved`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAllTags(data || []);
            }
        } catch (error) {
            console.error("Error fetching tags:", error);
        } finally {
            setLoading(false);
        }
    };

    const availableTags = allTags
        .filter(tag =>
            tag.tagName.toLowerCase().includes(searchQuery.toLowerCase()) &&
            !excludedTagIds.includes(tag.tagId)
        );

    if (loading) {
        return (
            <div className="mt-3 p-3 bg-dark-card border border-dark-border rounded flex justify-center">
                <Loader2 className="w-4 h-4 animate-spin text-text-muted" />
            </div>
        );
    }

    return (
        <div className="mt-3 p-3 bg-dark-card border border-dark-border rounded">
            <input
                type="text"
                placeholder="Search tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3 py-2 bg-dark-sidebar border border-dark-border rounded text-white placeholder-text-secondary mb-2 focus:outline-none focus:border-cyan-accent transition"
            />
            <div className="max-h-48 overflow-y-auto space-y-1">
                {availableTags.length > 0 ? (
                    availableTags.map(tag => (
                        <button
                            key={tag.tagId}
                            onClick={() => {
                                onSelectTag(tag.tagId);
                                setSearchQuery("");
                            }}
                            disabled={disabled}
                            className="w-full text-left px-3 py-2 text-white hover:bg-dark-hover rounded transition disabled:opacity-50"
                        >
                            <TagIcon className="w-3 h-3 inline mr-2" />
                            {tag.tagName}
                        </button>
                    ))
                ) : (
                    <p className="text-text-secondary text-sm text-center py-2">
                        {searchQuery ? "No matching tags found" : "All approved tags already added"}
                    </p>
                )}
            </div>
        </div>
    );
}
