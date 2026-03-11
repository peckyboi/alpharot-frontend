import { useState } from "react";
import { TrendingUp, Hash, X, Search } from "lucide-react";

/**
 * TrendingTopics - Displays trending topics/tags
 * @param {Array} topics - Array of trending tag objects
 * @param {Function} onTopicClick - Callback when a topic is clicked
 * @param {Function} onReset - Callback to reset filter and show all content
 * @param {Number} selectedTagId - Currently selected tag ID
 */
export default function TrendingTopics({ topics = [], onTopicClick, onReset, selectedTagId }) {
    const [searchQuery, setSearchQuery] = useState("");

    // Filter topics based on search query
    const filteredTopics = topics.filter(topic =>
        topic.tagName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (topic.tagDesc && topic.tagDesc.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    return (
        <div className="w-80 h-[90%] bg-dark-sidebar backdrop-blur-sm rounded-xl p-6 overflow-y-auto">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
                <TrendingUp className="w-6 h-6 text-gray-400" />
                <h2 className="text-xl font-bold text-white">Trending Topics</h2>
            </div>

            {/* Search Bar */}
            <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                    type="text"
                    placeholder="Search topics..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-gray-800/50 border border-gray-700/50 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:border-gray-600 focus:bg-gray-700/50 transition-colors"
                />
                {searchQuery && (
                    <button
                        onClick={() => setSearchQuery("")}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-300"
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>

            {/* Trending Topics List */}
            <div className="space-y-3">
                {filteredTopics.length > 0 ? (
                    filteredTopics.map((topic, index) => {
                        const isSelected = selectedTagId === topic.tagId;
                        return (
                            <div
                                key={topic.tagId || index}
                                onClick={() => onTopicClick && onTopicClick(topic.tagId)}
                                className={`group rounded-lg p-4 cursor-pointer transition-all duration-200 hover:scale-105 border ${
                                    isSelected 
                                        ? 'bg-gray-700/60 border-gray-600 shadow-lg shadow-gray-900/50' 
                                        : 'bg-gray-800/50 hover:bg-gray-700/70 border-gray-700/50 hover:border-gray-600/70'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <Hash className={`w-4 h-4 flex-shrink-0 ${isSelected ? 'text-green-400' : 'text-gray-400'}`} />
                                            <span className={`font-semibold truncate ${isSelected ? 'text-white' : 'text-white'}`}>
                                                {topic.tagName}
                                            </span>
                                        </div>
                                        {topic.tagDesc && (
                                            <p className={`text-sm line-clamp-2 ${isSelected ? 'text-gray-300' : 'text-gray-400'}`}>
                                                {topic.tagDesc}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex flex-col items-end flex-shrink-0">
                                        <span className={`text-xs font-semibold ${isSelected ? 'text-gray-300' : 'text-gray-400'}`}>
                                            #{index + 1}
                                        </span>
                                        {topic.contentCount !== undefined && (
                                            <span className="text-xs text-gray-500 mt-1">
                                                {topic.contentCount} {topic.contentCount === 1 ? 'video' : 'videos'}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                        <TrendingUp className="w-12 h-12 mb-3 opacity-50" />
                        <p className="text-sm text-center">
                            {searchQuery
                                ? `No topics found for "${searchQuery}"`
                                : "No trending topics available"}
                        </p>
                    </div>
                )}
            </div>

            {/* Scrollbar styling */}
            <style>{`
                div::-webkit-scrollbar {
                    width: 6px;
                }
                div::-webkit-scrollbar-track {
                    background: rgba(31, 41, 55, 0.5);
                    border-radius: 10px;
                }
                div::-webkit-scrollbar-thumb {
                    background: rgba(107, 114, 128, 0.5);
                    border-radius: 10px;
                }
                div::-webkit-scrollbar-thumb:hover {
                    background: rgba(107, 114, 128, 0.7);
                }
            `}</style>
        </div>
    );
}
