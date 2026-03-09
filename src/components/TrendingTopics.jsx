import { TrendingUp, Hash, X, Check } from "lucide-react";

/**
 * TrendingTopics - Displays trending topics/tags
 * @param {Array} topics - Array of trending tag objects
 * @param {Function} onTopicClick - Callback when a topic is clicked
 * @param {Function} onReset - Callback to reset filter and show all content
 * @param {Number} selectedTagId - Currently selected tag ID
 */
export default function TrendingTopics({ topics = [], onTopicClick, onReset, selectedTagId }) {
    return (
        <div className="w-80 h-[90%] bg-dark-sidebar backdrop-blur-sm rounded-xl p-6 overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <TrendingUp className="w-6 h-6 text-cyan-accent" />
                    <h2 className="text-xl font-bold text-white">Trending</h2>
                </div>
                {selectedTagId && onReset && (
                    <button
                        onClick={onReset}
                        className="flex items-center gap-1 px-2 py-1 bg-white/10 hover:bg-white/20 text-gray-300 text-xs rounded-lg transition-colors"
                        title="Show all content"
                    >
                        <X className="w-3 h-3" />
                        Clear
                    </button>
                )}
            </div>

            {/* Trending Topics List */}
            <div className="space-y-2">
                {topics.length > 0 ? (
                    topics.map((topic, index) => {
                        const isSelected = selectedTagId === topic.tagId;
                        return (
                            <div
                                key={topic.tagId || index}
                                onClick={() => onTopicClick && onTopicClick(topic.tagId)}
                                className={`group relative rounded-xl p-4 cursor-pointer transition-all duration-200 border-l-4 ${
                                    isSelected
                                        ? 'bg-cyan-accent/10 border-l-cyan-accent shadow-lg shadow-cyan-accent/10'
                                        : 'bg-white/5 hover:bg-white/10 border-l-transparent hover:border-l-white/30'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <Hash className={`w-4 h-4 flex-shrink-0 ${isSelected ? 'text-cyan-accent' : 'text-gray-500 group-hover:text-gray-400'}`} />
                                            <span className={`font-semibold truncate ${isSelected ? 'text-cyan-accent' : 'text-white'}`}>
                                                {topic.tagName}
                                            </span>
                                        </div>
                                        {topic.tagDesc && (
                                            <p className={`text-sm line-clamp-2 ml-6 ${isSelected ? 'text-white/70' : 'text-gray-500'}`}>
                                                {topic.tagDesc}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex flex-col items-end flex-shrink-0 gap-1">
                                        {isSelected ? (
                                            <div className="w-5 h-5 rounded-full bg-cyan-accent flex items-center justify-center">
                                                <Check className="w-3 h-3 text-dark-bg" />
                                            </div>
                                        ) : (
                                            <span className="text-xs font-bold text-gray-600">
                                                #{index + 1}
                                            </span>
                                        )}
                                        {topic.contentCount !== undefined && (
                                            <span className={`text-xs ${isSelected ? 'text-white/50' : 'text-gray-600'}`}>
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
