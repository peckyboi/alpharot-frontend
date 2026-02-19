import React, { useState, useEffect, useRef } from 'react';
import { X } from "lucide-react";
import { getTagsByName } from '../../services/tagService';

export default function VideoDetailsForm({ file, onSubmit, isLoading = false }) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [tags, setTags] = useState(["skibidi", "sigma"]);
    const [tagInput, setTagInput] = useState("");
    const [tagSuggestions, setTagSuggestions] = useState([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [isLoadingTags, setIsLoadingTags] = useState(false);
    const searchTimeoutRef = useRef(null);

    // Throttled search for tags - triggers 3 seconds after user stops typing
    useEffect(() => {
        if (tagInput.trim().length > 0) {
            // Clear previous timeout
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }

            // Set new timeout for 3 seconds
            searchTimeoutRef.current = setTimeout(async () => {
                setIsLoadingTags(true);
                try {
                    const response = await getTagsByName(tagInput.trim());
                    if (response.data && Array.isArray(response.data)) {
                        setTagSuggestions(response.data);
                        setShowDropdown(true);
                    }
                } catch (error) {
                    console.error('Error fetching tags:', error);
                    setTagSuggestions([]);
                } finally {
                    setIsLoadingTags(false);
                }
            }, 1000); // 3 seconds throttle
        } else {
            setTagSuggestions([]);
            setShowDropdown(false);
        }

        // Cleanup function
        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, [tagInput]);

    const handleSelectTag = (tagName) => {
        const normalizedTag = tagName.trim().toLowerCase();
        if (!tags.includes(normalizedTag)) {
            setTags([...tags, normalizedTag]);
        }
        setTagInput("");
        setShowDropdown(false);
        setTagSuggestions([]);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const newTag = tagInput.trim().toLowerCase();
            if (newTag && !tags.includes(newTag)) {
                setTags([...tags, newTag]);
            }
            setTagInput("");
            setShowDropdown(false);
            setTagSuggestions([]);
        } else if (e.key === 'Escape') {
            setShowDropdown(false);
        }
    };

    const handleRemoveTag = (tagToRemove) => {
        setTags(tags.filter(tag => tag !== tagToRemove));
    };

    return (
        <div className="w-full max-w-md animate-fade-in mx-auto mt-8">
            <h2 className="text-2xl font-bold text-center text-white mb-2">Video Details</h2>
            <p className="text-center text-cyan-400 text-sm mb-8 font-medium">
                Selected File: {file?.name}
            </p>

            <div className="space-y-6">
                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-400">Video Title</label>
                    <input
                        type="text"
                        placeholder="Title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full bg-transparent border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-400 transition-colors"
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-400">Brainrot Category</label>
                    <div className="flex flex-wrap gap-2 mb-3">
                        {tags.map(tag => (
                            <span key={tag} className="flex items-center gap-1.5 bg-gray-800 text-gray-300 text-sm px-3 py-1.5 rounded-md border border-gray-700">
                                {tag}
                                <button onClick={() => handleRemoveTag(tag)} className="text-gray-500 hover:text-white transition-colors cursor-pointer focus:outline-none">
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </span>
                        ))}
                    </div>
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Add Custom Category + (Press Enter)"
                            value={tagInput}
                            onChange={(e) => setTagInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            className="w-full bg-gray-900/50 border border-gray-700 text-gray-300 text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-cyan-400 transition-colors"
                        />
                        {isLoadingTags && (
                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                <div className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
                            </div>
                        )}
                        {showDropdown && tagSuggestions.length > 0 && (
                            <div className="absolute z-10 w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                                {tagSuggestions.map((tag, index) => (
                                    <div
                                        key={tag.tagId || index}
                                        onClick={() => handleSelectTag(tag.tagName)}
                                        className="px-4 py-2 hover:bg-gray-700 cursor-pointer text-gray-300 text-sm border-b border-gray-700 last:border-b-0 transition-colors"
                                    >
                                        {tag.tagName}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-400">Description</label>
                    <textarea
                        placeholder="Description"
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full bg-transparent border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-400 resize-none transition-colors"
                    />
                </div>

                <button
                    onClick={() => onSubmit({ title, tags, description, file })}
                    disabled={isLoading}
                    className={`w-full font-bold py-3.5 rounded-lg transition shadow-[0_0_15px_rgba(0,229,255,0.2)] mt-4 flex items-center justify-center gap-2 ${
                        isLoading 
                            ? 'bg-gray-600 text-gray-400 cursor-not-allowed' 
                            : 'bg-cyan-500 text-white hover:bg-cyan-400 cursor-pointer'
                    }`}
                >
                    {isLoading && (
                        <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                    )}
                    {isLoading ? 'Uploading...' : 'Submit Request'}
                </button>
            </div>
        </div>
    );
}