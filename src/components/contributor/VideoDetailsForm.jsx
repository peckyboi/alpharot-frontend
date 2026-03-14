import React, { useState, useEffect, useRef } from 'react';
import { X } from "lucide-react";
import { getTagsByName } from '../../services/tagService';
import { Button } from "@/components/retroui/Button";
import { Input } from "@/components/retroui/Input";
import { Label } from "@/components/retroui/Label";
import { Badge } from "@/components/retroui/Badge";
import { Text } from "@/components/retroui/Text";
import { Loader } from "@/components/retroui/Loader";

export default function VideoDetailsForm({ file, onSubmit, isLoading = false }) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [tags, setTags] = useState([]);
    const [tagInput, setTagInput] = useState("");
    const [tagSuggestions, setTagSuggestions] = useState([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [isLoadingTags, setIsLoadingTags] = useState(false);
    const searchTimeoutRef = useRef(null);

    useEffect(() => {
        if (tagInput.trim().length > 0) {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }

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
            }, 1000);
        } else {
            setTagSuggestions([]);
            setShowDropdown(false);
        }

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
            <Text as="h3" className="text-center mb-2">Video Details</Text>
            <Text as="p" className="text-center text-primary text-sm mb-8 font-medium">
                Selected File: {file?.name}
            </Text>

            <div className="space-y-6">
                <div className="space-y-2">
                    <Label>Video Title</Label>
                    <Input
                        placeholder="Title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                    />
                </div>

                <div className="space-y-2">
                    <Label>Brainrot Category</Label>
                    <div className="flex flex-wrap gap-2 mb-3">
                        {tags.map(tag => (
                            <Badge key={tag} variant="outline" size="sm" className="flex items-center gap-1.5">
                                {tag}
                                <button
                                    onClick={() => handleRemoveTag(tag)}
                                    className="hover:text-destructive transition-colors cursor-pointer focus:outline-none"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </Badge>
                        ))}
                    </div>
                    <div className="relative">
                        <Input
                            placeholder="Add Custom Category + (Press Enter)"
                            value={tagInput}
                            onChange={(e) => setTagInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                        {isLoadingTags && (
                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                <Loader size="sm" />
                            </div>
                        )}
                        {showDropdown && tagSuggestions.length > 0 && (
                            <div className="absolute z-10 w-full mt-1 bg-background border-2 border-black rounded shadow-shadow max-h-48 overflow-y-auto">
                                {tagSuggestions.map((tag, index) => (
                                    <div
                                        key={tag.tagId || index}
                                        onClick={() => handleSelectTag(tag.tagName)}
                                        className="px-4 py-2 hover:bg-muted cursor-pointer text-sm border-b border-border last:border-b-0 transition-colors"
                                    >
                                        {tag.tagName}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="space-y-2">
                    <Label>Description</Label>
                    <textarea
                        placeholder="Description"
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full border-2 border-black rounded px-4 py-3 bg-background text-foreground placeholder:text-muted-foreground focus:outline-none resize-none shadow-md focus:shadow-xs transition-shadow"
                    />
                </div>

                <Button
                    className="w-full justify-center mt-4"
                    onClick={() => onSubmit({ title, tags, description, file })}
                    disabled={isLoading}
                >
                    {isLoading ? <Loader size="sm" variant="secondary" /> : "Submit Request"}
                </Button>
            </div>
        </div>
    );
}
