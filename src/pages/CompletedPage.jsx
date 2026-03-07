import { useEffect, useState, useRef } from "react";
import { getCompletedCategories } from "../services/meService";
import { getContentByTag } from "../services/contentService";
import HLSVideoPlayer from "../components/HLSVideoPlayer";
import VideoCommentPanel from "../components/VideoCommentPanel";
import QuizModal from "../components/QuizModal";
import { CheckCircle, X, Search, Loader2 } from "lucide-react";

export default function CompletedPage() {
    const [categories, setCategories] = useState([]);
    const [selectedCategoryId, setSelectedCategoryId] = useState(null);
    const [content, setContent] = useState([]);
    const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
    const [isMuted, setIsMuted] = useState(true);
    const [isPaused, setIsPaused] = useState(false);
    const [isCommentsOpen, setIsCommentsOpen] = useState(false);
    const [showQuiz, setShowQuiz] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [isLoadingContent, setIsLoadingContent] = useState(false);
    const containerRef = useRef(null);
    const videoRefs = useRef([]);

    const handleMuteToggle = () => {
        setIsMuted(!isMuted);
    };

    const handleTogglePlayPause = (shouldPlay) => {
        setIsPaused(!shouldPlay);
    };

    const handleCategoryClick = async (category) => {
        try {
            setSelectedCategoryId(category.tagId);
            setCurrentVideoIndex(0);
            setIsLoadingContent(true);
            const response = await getContentByTag(category.tagId);
            if (response?.data) {
                setContent(response.data);
            }
            if (containerRef.current) {
                containerRef.current.scrollTop = 0;
            }
        } catch (error) {
            console.error("Error fetching content by tag:", error);
            setContent([]);
        } finally {
            setIsLoadingContent(false);
        }
    };

    const handleResetFilter = async () => {
        setSelectedCategoryId(null);
        setCurrentVideoIndex(0);
        setContent([]);
        if (containerRef.current) {
            containerRef.current.scrollTop = 0;
        }
    };

    useEffect(() => {
        const fetchCategories = async () => {
            const response = await getCompletedCategories();
            if (response?.data) {
                setCategories(response.data);
            }
        };
        fetchCategories();
    }, []);

    // Filter categories based on search query
    const filteredCategories = categories.filter(cat =>
        cat.category.toLowerCase().includes(searchQuery.toLowerCase())
    );

    useEffect(() => {
        const options = {
            root: containerRef.current,
            threshold: 0.7,
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const index = Number(entry.target.dataset.index);
                    setCurrentVideoIndex(index);
                    setIsPaused(false);
                }
            });
        }, options);

        videoRefs.current.forEach((ref) => {
            if (ref) observer.observe(ref);
        });

        return () => observer.disconnect();
    }, [content]);

    return (
        <>
            <div className="flex h-full w-full">
                {/* Category Sidebar */}
                <div className="h-full flex items-center justify-center pl-8">
                    <div className="w-80 h-[90%] bg-dark-sidebar backdrop-blur-sm rounded-xl p-6 overflow-y-auto">
                        {/* Header */}
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <CheckCircle className="w-6 h-6 text-gray-400" />
                                <h2 className="text-xl font-bold text-white">Completed</h2>
                            </div>
                            {selectedCategoryId && (
                                <button
                                    onClick={handleResetFilter}
                                    className="flex items-center gap-1 px-2 py-1 bg-gray-700/50 hover:bg-gray-600/50 text-gray-300 text-xs rounded-lg transition-colors"
                                    title="Clear selection"
                                >
                                    <X className="w-3 h-3" />
                                    Clear
                                </button>
                            )}
                        </div>

                        {/* Search Bar */}
                        <div className="relative mb-4">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search categories..."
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

                        {/* Categories List */}
                        <div className="space-y-3">
                            {filteredCategories.length > 0 ? (
                                filteredCategories.map((cat, index) => {
                                    const isSelected = selectedCategoryId === cat.tagId;
                                    return (
                                        <div
                                            key={cat.tagId || index}
                                            onClick={() => handleCategoryClick(cat)}
                                            className={`group rounded-lg p-4 cursor-pointer transition-all duration-200 hover:scale-105 border ${
                                                isSelected 
                                                    ? 'bg-gray-700/60 border-gray-600 shadow-lg shadow-gray-900/50' 
                                                    : 'bg-gray-800/50 hover:bg-gray-700/70 border-gray-700/50 hover:border-gray-600/70'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <CheckCircle className={`w-4 h-4 flex-shrink-0 ${isSelected ? 'text-green-400' : 'text-gray-400'}`} />
                                                        <span className={`font-semibold truncate ${isSelected ? 'text-white' : 'text-white'}`}>
                                                            {cat.category}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex flex-col items-end flex-shrink-0">
                                                    <span className={`text-xs font-semibold ${isSelected ? 'text-gray-300' : 'text-gray-400'}`}>
                                                        #{index + 1}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                                    <CheckCircle className="w-12 h-12 mb-3 opacity-50" />
                                    <p className="text-sm text-center">
                                        {searchQuery
                                            ? `No categories found for "${searchQuery}"`
                                            : "No completed categories yet"}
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
                </div>

                {/* Wrapper for video feed and comment panel */}
                <div className="relative h-full w-full overflow-hidden flex">
                    {/* Video Feed */}
                    <div
                        ref={containerRef}
                        className={`h-full overflow-y-scroll snap-y snap-mandatory scrollbar-hide transition-all duration-300 flex-1 ${
                            isCommentsOpen ? "max-w-[calc(100%-400px)]" : "max-w-full"
                        }`}
                    >
                        {content.length > 0 ? (
                            content.map((item, index) => (
                                <div
                                    key={item.contentId || index}
                                    ref={(el) => (videoRefs.current[index] = el)}
                                    data-index={index}
                                    className="relative w-full h-full snap-start flex-shrink-0 flex items-center justify-center"
                                >
                                    {/* Content container */}
                                    <div className="h-full w-full px-8 flex items-center justify-center">
                                        {/* Video box */}
                                        <div className="w-[600px] max-w-full h-[90%] bg-black rounded-xl overflow-hidden transition-all duration-300">
                                            <HLSVideoPlayer
                                                url={item.hlsUrl}
                                                playing={index === currentVideoIndex && !isPaused}
                                                muted={isMuted}
                                                loop={true}
                                                controls={false}
                                                className="w-full h-full"
                                                showActionButtons={true}
                                                contentName={item.contentName}
                                                contentDesc={item.contentDesc}
                                                tags={item.tags || []}
                                                onLike={() => console.log('Like clicked')}
                                                onComment={() => setIsCommentsOpen(!isCommentsOpen)}
                                                onSave={() => console.log('Save clicked')}
                                                onShare={() => console.log('Share clicked')}
                                                onQuiz={() => setShowQuiz(true)}
                                                onMuteToggle={handleMuteToggle}
                                                onTogglePlayPause={handleTogglePlayPause}
                                                onPlay={() => console.log(`Video ${index} started playing`)}
                                                onPause={() => console.log(`Video ${index} paused`)}
                                            />
                                        </div>
                                    </div>

                                    {/* Scroll Indicator */}
                                    {index === 0 && content.length > 1 && (
                                        <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 animate-bounce z-50">
                                            <div className="w-6 h-10 border-2 border-white/50 rounded-full flex items-end justify-center pb-2">
                                                <div className="w-1 h-2 bg-white/50 rounded-full" />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))
                        ) : isLoadingContent ? (
                            <div className="flex flex-col items-center justify-center h-full w-full text-white">
                                <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
                                <p className="text-lg">Loading videos...</p>
                            </div>
                        ) : (
                            <div className="flex items-center justify-center h-full w-full text-white">
                                <p className="text-lg">
                                    {selectedCategoryId
                                        ? "No completed videos in this category"
                                        : "Select a category to view completed videos"}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Right Panel for comments */}
                    <div
                        className={`absolute top-0 right-0 h-full bg-dark-sidebar border-l border-dark-border transition-transform duration-300 shadow-2xl z-40 ${
                            isCommentsOpen ? "translate-x-0" : "translate-x-full"
                        }`}
                        style={{ width: "400px" }}
                    >
                        {content.length > 0 && (
                            <VideoCommentPanel
                                videoId={content[currentVideoIndex]?.contentId}
                                isOpen={isCommentsOpen}
                                onClose={() => setIsCommentsOpen(false)}
                            />
                        )}
                    </div>
                </div>
            </div>

            <QuizModal
                isOpen={showQuiz}
                onClose={() => setShowQuiz(false)}
                category="Completed"
            />
        </>
    );
}
