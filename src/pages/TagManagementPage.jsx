import { useEffect, useState, useCallback } from "react";
import { getAuth } from "firebase/auth";
import { Check, Loader2, RefreshCw, Search, Tag, X, Plus } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL;

export default function TagManagementPage() {
    const [tags, setTags] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [scope, setScope] = useState("pending");
    const [searchQuery, setSearchQuery] = useState("");
    const [actionTagId, setActionTagId] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);

    // Tag creation state
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newTagName, setNewTagName] = useState("");
    const [newTagDesc, setNewTagDesc] = useState("");
    const [creating, setCreating] = useState(false);


    const fetchTags = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const endpoint =
                scope === "all"
                    ? `${API_URL}/tags`
                    : scope === "approved"
                      ? `${API_URL}/tags/approved`
                      : `${API_URL}/tags/pending`;

            const response = await fetch(endpoint, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (!response.ok) {
                throw new Error("Failed to fetch tags");
            }

            const data = await response.json();
            setTags(Array.isArray(data) ? data : []);
        } catch (fetchError) {
            console.error("Error fetching tags:", fetchError);
            setError(fetchError.message || "Failed to load tags");
        } finally {
            setLoading(false);
        }
    }, [scope]);

    useEffect(() => {
        fetchTags();
    }, [scope, refreshKey, fetchTags]);

    const handleTagAction = async (tagId, action) => {
        setActionTagId(tagId);
        setError(null);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            let endpoint = `${API_URL}/tags/${tagId}/reject`;
            let method = "PATCH";

            if (action === "approve") {
                endpoint = `${API_URL}/tags/${tagId}/approve`;
                method = "PATCH";
            } else if (action === "reject") {
                endpoint = `${API_URL}/tags/${tagId}/reject`;
                method = "PATCH";
            }

            const response = await fetch(endpoint, {
                method,
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (!response.ok) {
                const text = await response.text();
                throw new Error(text || `Failed to ${action} tag`);
            }

            setRefreshKey((prev) => prev + 1);
        } catch (actionError) {
            console.error(`Error performing ${action} on tag:`, actionError);
            setError(actionError.message || `Failed to ${action} tag`);
        } finally {
            setActionTagId(null);
        }
    };

    const handleCreateTag = async (e) => {
        e.preventDefault();
        if (!newTagName.trim()) return;

        setCreating(true);
        setError(null);

        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/tags`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    tagName: newTagName.trim(),
                    tagDesc: newTagDesc.trim() || null,
                }),
            });

            if (!response.ok) {
                const text = await response.text();
                throw new Error(text || "Failed to create tag");
            }

            setNewTagName("");
            setNewTagDesc("");
            setShowCreateModal(false);
            setRefreshKey((prev) => prev + 1);
        } catch (createError) {
            console.error("Error creating tag:", createError);
            setError(createError.message || "Failed to create tag");
        } finally {
            setCreating(false);
        }
    };

    const filteredTags = tags.filter((tag) =>
        (tag.tagName || "").toLowerCase().includes(searchQuery.trim().toLowerCase()),
    );

    const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    const renderStatusBadge = (isApproved) => (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                isApproved
                    ? "bg-green-900/40 border border-green-700 text-green-300"
                    : "bg-yellow-900/30 border border-yellow-700 text-yellow-300"
            }`}
        >
            {isApproved ? "Approved" : "Pending"}
        </span>
    );

    return (
        <div className="bg-black text-white min-h-screen">
            <div className="p-8">
                <div className="max-w-7xl mx-auto">
                    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-6">
                        <div>
                            <h1 className="text-3xl font-bold mb-2">Tag Management</h1>
                            <p className="text-text-secondary">
                                Review and moderate tags
                            </p>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setShowCreateModal(true)}
                                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-cyan-accent text-dark-bg text-sm font-semibold hover:brightness-110"
                            >
                                <Plus className="w-4 h-4" />
                                Create Tag
                            </button>
                            <button
                                onClick={() => setRefreshKey((prev) => prev + 1)}
                                disabled={loading}
                                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-dark-sidebar border border-dark-border text-sm hover:bg-dark-hover disabled:opacity-50"
                            >
                                {loading ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <RefreshCw className="w-4 h-4" />
                                )}
                                Refresh
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4 mb-6">
                        <div>
                            <label className="block text-sm text-text-secondary mb-2">
                                Scope
                            </label>
                            <select
                                value={scope}
                                onChange={(e) => setScope(e.target.value)}
                                className="w-full bg-dark-sidebar border border-dark-border text-white px-3 py-2 rounded focus:outline-none focus:border-cyan-accent"
                            >
                                <option value="pending">Pending</option>
                                <option value="approved">Approved</option>
                                <option value="all">All</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm text-text-secondary mb-2">
                                Search
                            </label>
                            <div className="relative">
                                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search tags by name..."
                                    className="w-full pl-9 pr-3 py-2 rounded bg-dark-sidebar border border-dark-border text-white text-sm placeholder:text-text-muted focus:outline-none focus:border-cyan-accent"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="bg-dark-sidebar border border-dark-border rounded-lg overflow-hidden">
                        <div className="px-4 py-3 border-b border-dark-border flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Tag className="w-4 h-4 text-cyan-accent" />
                                <span className="font-semibold">Tags</span>
                            </div>
                            <span className="text-sm text-text-secondary">
                                {filteredTags.length} shown
                            </span>
                        </div>

                        {loading && tags.length === 0 ? (
                            <div className="p-8 flex items-center justify-center gap-2 text-text-secondary">
                                <Loader2 className="w-5 h-5 animate-spin" />
                                Loading tags...
                            </div>
                        ) : filteredTags.length === 0 ? (
                            <div className="p-8 text-center text-text-secondary">
                                {searchQuery.trim()
                                    ? "No tags match your search"
                                    : "No tags found for this scope"}
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-dark-bg border-b border-dark-border">
                                        <tr>
                                            <th className="text-left px-4 py-3 text-sm font-semibold text-text-secondary">
                                                Tag
                                            </th>
                                            <th className="text-left px-4 py-3 text-sm font-semibold text-text-secondary">
                                                Status
                                            </th>
                                            <th className="text-left px-4 py-3 text-sm font-semibold text-text-secondary">
                                                Created
                                            </th>
                                            <th className="text-left px-4 py-3 text-sm font-semibold text-text-secondary min-w-60">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredTags.map((tag) => {
                                            const busy = actionTagId === tag.tagId;
                                            return (
                                                <tr
                                                    key={tag.tagId}
                                                    className="border-b border-dark-border last:border-b-0 hover:bg-dark-hover/40"
                                                >
                                                    <td className="px-4 py-3">
                                                        <div className="font-medium">{tag.tagName}</div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {renderStatusBadge(tag.isApproved)}
                                                    </td>
                                                    <td className="px-4 py-3 text-sm text-text-secondary">
                                                        {formatDate(tag.createdAt)}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex flex-wrap gap-2">
                                                            {!tag.isApproved && (
                                                                <button
                                                                    onClick={() =>
                                                                        handleTagAction(tag.tagId, "approve")
                                                                    }
                                                                    disabled={busy}
                                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-green-700 hover:bg-green-600 text-white text-sm disabled:opacity-50"
                                                                >
                                                                    {busy ? (
                                                                        <Loader2 className="w-4 h-4 animate-spin" />
                                                                    ) : (
                                                                        <Check className="w-4 h-4" />
                                                                    )}
                                                                    Approve
                                                                </button>
                                                            )}

                                                            {tag.isApproved && (
                                                                <button
                                                                    onClick={() =>
                                                                        handleTagAction(tag.tagId, "reject")
                                                                    }
                                                                    disabled={busy}
                                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-yellow-700 hover:bg-yellow-600 text-white text-sm disabled:opacity-50"
                                                                >
                                                                    {busy ? (
                                                                        <Loader2 className="w-4 h-4 animate-spin" />
                                                                    ) : (
                                                                        <X className="w-4 h-4" />
                                                                    )}
                                                                    Reject
                                                                </button>
                                                            )}

                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Error Modal */}
            {error && (
                <div
                    className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
                    onClick={() => setError(null)}
                >
                    <div
                        className="bg-red-950 border border-red-500 rounded-lg w-full max-w-md p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                                <X className="w-5 h-5 text-red-500" />
                            </div>
                            <h2 className="text-xl font-bold text-red-500">
                                Error
                            </h2>
                        </div>
                        <p className="text-red-200 mb-6">{error}</p>
                        <button
                            onClick={() => setError(null)}
                            className="w-full px-4 py-2 rounded bg-red-600/70 hover:bg-red-700/70 text-white font-semibold transition"
                        >
                            Dismiss
                        </button>
                    </div>
                </div>
            )}

            {/* Create Tag Modal */}
            {showCreateModal && (
                <div
                    className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
                    onClick={() => setShowCreateModal(false)}
                >
                    <div
                        className="bg-dark-sidebar border border-dark-border rounded-lg w-full max-w-md p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 rounded-full bg-cyan-accent/20 flex items-center justify-center">
                                <Tag className="w-5 h-5 text-cyan-accent" />
                            </div>
                            <h2 className="text-xl font-bold text-white">
                                Create New Tag
                            </h2>
                        </div>

                        <form onSubmit={handleCreateTag}>
                            <div className="mb-4">
                                <label className="block text-sm text-text-secondary mb-2">
                                    Tag Name *
                                </label>
                                <input
                                    type="text"
                                    value={newTagName}
                                    onChange={(e) => setNewTagName(e.target.value)}
                                    placeholder="Enter tag name..."
                                    className="w-full px-3 py-2 rounded bg-dark-bg border border-dark-border text-white text-sm placeholder:text-text-muted focus:outline-none focus:border-cyan-accent"
                                    required
                                    autoFocus
                                />
                            </div>

                            <div className="mb-6">
                                <label className="block text-sm text-text-secondary mb-2">
                                    Description (optional)
                                </label>
                                <textarea
                                    value={newTagDesc}
                                    onChange={(e) => setNewTagDesc(e.target.value)}
                                    placeholder="Enter tag description..."
                                    rows={3}
                                    className="w-full px-3 py-2 rounded bg-dark-bg border border-dark-border text-white text-sm placeholder:text-text-muted focus:outline-none focus:border-cyan-accent resize-none"
                                />
                            </div>

                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    className="flex-1 px-4 py-2 rounded bg-dark-hover text-white text-sm hover:bg-dark-border transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={!newTagName.trim() || creating}
                                    className="flex-1 px-4 py-2 rounded bg-cyan-accent text-dark-bg text-sm font-semibold hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {creating ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Creating...
                                        </>
                                    ) : (
                                        "Create Tag"
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
