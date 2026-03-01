import { TrendingUp, Hash, X } from "lucide-react";

/**
 * TrendingTopics - Displays trending topics/tags
 * @param {Array} topics - Array of trending tag objects
 * @param {Function} onTopicClick - Callback when a topic is clicked
 * @param {Function} onReset - Callback to reset filter and show all content
 * @param {Number} selectedTagId - Currently selected tag ID
 */
export default function TrendingTopics({ topics = [], onTopicClick, onReset, selectedTagId }) {
    return (
        <div className="w-80 h-[90%] bg-gray-900/80 backdrop-blur-sm rounded-xl p-6 overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <TrendingUp className="w-6 h-6 text-purple-500" />
                    <h2 className="text-xl font-bold text-white">Trending Topics</h2>
                </div>
                {selectedTagId && onReset && (
                    <button
                        onClick={onReset}
                        className="flex items-center gap-1 px-2 py-1 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 text-xs rounded-lg transition-colors"
                        title="Show all content"
                    >
                        <X className="w-3 h-3" />
                        Clear
                    </button>
                )}
            </div>

            {/* Trending Topics List */}
            <div className="space-y-3">
                {topics.length > 0 ? (
                    topics.map((topic, index) => {
                        const isSelected = selectedTagId === topic.tagId;
                        return (
                            <div
                                key={topic.tagId || index}
                                onClick={() => onTopicClick && onTopicClick(topic.tagId)}
                                className={`group rounded-lg p-4 cursor-pointer transition-all duration-200 hover:scale-105 border ${
                                    isSelected 
                                        ? 'bg-purple-600/40 border-purple-400 shadow-lg shadow-purple-500/20' 
                                        : 'bg-gray-800/50 hover:bg-gray-700/70 border-gray-700/50 hover:border-purple-500/50'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <Hash className={`w-4 h-4 flex-shrink-0 ${isSelected ? 'text-purple-300' : 'text-purple-400'}`} />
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
                                        <span className={`text-xs font-semibold ${isSelected ? 'text-purple-300' : 'text-purple-400'}`}>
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
                        <p className="text-sm text-center">No trending topics available</p>
                    </div>
                )}
            </div>

            {/* Scrollbar styling */}
            <style jsx>{`
                div::-webkit-scrollbar {
                    width: 6px;
                }
                div::-webkit-scrollbar-track {
                    background: rgba(31, 41, 55, 0.5);
                    border-radius: 10px;
                }
                div::-webkit-scrollbar-thumb {
                    background: rgba(147, 51, 234, 0.5);
                    border-radius: 10px;
                }
                div::-webkit-scrollbar-thumb:hover {
                    background: rgba(147, 51, 234, 0.7);
                }
            `}</style>
        </div>
    );
}
