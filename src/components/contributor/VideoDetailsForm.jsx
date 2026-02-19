import React, { useState } from 'react';
import { X } from "lucide-react";

export default function VideoDetailsForm({ file, onSubmit }) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [tags, setTags] = useState(["skibidi", "sigma"]);
    const [tagInput, setTagInput] = useState("");

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const newTag = tagInput.trim().toLowerCase();
            if (newTag && !tags.includes(newTag)) {
                setTags([...tags, newTag]);
            }
            setTagInput("");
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
                    <input
                        type="text"
                        placeholder="Add Custom Category + (Press Enter)"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        className="w-full bg-gray-900/50 border border-gray-700 text-gray-300 text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-cyan-400 transition-colors"
                    />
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
                    className="w-full bg-cyan-500 text-white font-bold py-3.5 rounded-lg hover:bg-cyan-400 transition shadow-[0_0_15px_rgba(0,229,255,0.2)] cursor-pointer mt-4"
                >
                    Submit Request
                </button>
            </div>
        </div>
    );
}