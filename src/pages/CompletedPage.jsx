import { useEffect, useState, useRef } from "react";
import { getCompletedCategories } from "../services/meService";
import { getContentByTag } from "../services/contentService";
import { submitFlag, getUserFlags } from "../services/flagService";
import HLSVideoPlayer from "../components/HLSVideoPlayer";
import VideoCommentPanel from "../components/VideoCommentPanel";
import QuizModal from "../components/QuizModal";
import FlagModal from "../components/FlagModal";
import { showToast } from "../components/Toast";
import { getAuth } from "firebase/auth";
import { toast } from "sonner";
import { CheckCircle, X, Search } from "lucide-react";
import { Text } from "@/components/retroui/Text";
import { Input } from "@/components/retroui/Input";
import { Button } from "@/components/retroui/Button";
import { Badge } from "@/components/retroui/Badge";
import { Card } from "@/components/retroui/Card";
import { Loader } from "@/components/retroui/Loader";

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
    const [flaggedContentIds, setFlaggedContentIds] = useState([]);
    const containerRef = useRef(null);
    const videoRefs = useRef([]);

    const handleFlagSubmit = async (contentId, reason, comment) => {
        try {
            await submitFlag(contentId, reason, comment);
            setFlaggedContentIds((prev) => [...prev, contentId]);
            toast.success("Video reported successfully");
            const nextIndex = currentVideoIndex + 1;
            if (nextIndex < content.length) {
                setCurrentVideoIndex(nextIndex);
                if (videoRefs.current[nextIndex]) {
                    videoRefs.current[nextIndex].scrollIntoView({ behavior: "smooth" });
                }
            }
        } catch (error) {
            toast.error("Failed to report video. Please try again.");
            throw error;
        }
    };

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

    const handleResetFilter = () => {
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

    useEffect(() => {
        getUserFlags()
            .then(setFlaggedContentIds)
            .catch((error) => console.error("Error fetching flagged content:", error));
    }, []);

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
                    <div className="completed-scroll w-80 h-[90%] bg-card border-2 border-border rounded-base shadow-md p-6 overflow-y-auto">
                        {/* Header */}
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <CheckCircle className="w-6 h-6 text-primary" />
                                <Text as="h4">Completed</Text>
                            </div>
                            {selectedCategoryId && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleResetFilter}
                                    className="flex items-center gap-1"
                                >
                                    <X className="w-3 h-3" />
                                    Clear
                                </Button>
                            )}
                        </div>

                        {/* Search Bar */}
                        <div className="relative mb-4">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                            <Input
                                type="text"
                                placeholder="Search categories..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-9 pr-9"
                            />
                            {searchQuery && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setSearchQuery("")}
                                    className="absolute right-1 top-1/2 -translate-y-1/2 w-7 h-7"
                                >
                                    <X className="w-4 h-4" />
                                </Button>
                            )}
                        </div>

                        {/* Categories List */}
                        <div className="space-y-3">
                            {filteredCategories.length > 0 ? (
                                filteredCategories.map((cat, index) => {
                                    const isSelected = selectedCategoryId === cat.tagId;
                                    return (
                                        <Card
                                            key={cat.tagId || index}
                                            onClick={() => handleCategoryClick(cat)}
                                            className={`w-full cursor-pointer p-4 ${
                                                isSelected
                                                    ? "bg-primary text-primary-foreground shadow-none translate-x-0.75 translate-y-0.75"
                                                    : "hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-sm"
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <CheckCircle className={`w-4 h-4 shrink-0 ${isSelected ? "text-primary-foreground" : "text-primary"}`} />
                                                        <Text as="h6" className={`wrap-break-word ${isSelected ? "text-primary-foreground" : ""}`}>
                                                            {cat.category}
                                                        </Text>
                                                    </div>
                                                </div>
                                                <Badge variant={isSelected ? "solid" : "outline"} size="sm">
                                                    #{index + 1}
                                                </Badge>
                                            </div>
                                        </Card>
                                    );
                                })
                            ) : (
                                <div className="flex flex-col items-center justify-center py-12">
                                    <CheckCircle className="w-12 h-12 mb-3 text-muted-foreground opacity-50" />
                                    <Text as="p" className="text-sm text-center text-muted-foreground">
                                        {searchQuery
                                            ? `No categories found for "${searchQuery}"`
                                            : "No completed categories yet"}
                                    </Text>
                                </div>
                            )}
                        </div>

                        <style>{`
                            .completed-scroll::-webkit-scrollbar { width: 6px; }
                            .completed-scroll::-webkit-scrollbar-track { background: var(--muted); border-left: 2px solid var(--border); }
                            .completed-scroll::-webkit-scrollbar-thumb { background: var(--primary); border: 2px solid var(--border); }
                            .completed-scroll::-webkit-scrollbar-thumb:hover { background: var(--primary-hover); }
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
                                    <div className="h-full w-full px-8 flex items-center justify-center">
                                        <div className="relative w-150 max-w-full h-[90%] bg-black rounded-xl overflow-hidden transition-all duration-300">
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
                                                onComment={() => setIsCommentsOpen(!isCommentsOpen)}
                                                onQuiz={() => setShowQuiz(true)}
                                                flagSlot={
                                                    <FlagModal
                                                        contentId={item.contentId}
                                                        isFlagged={flaggedContentIds.includes(item.contentId)}
                                                        onBeforeOpen={() => {
                                                            const auth = getAuth();
                                                            if (!auth.currentUser) {
                                                                showToast("You must be logged in to flag a video", "error");
                                                                return false;
                                                            }
                                                            if (flaggedContentIds.includes(item.contentId)) {
                                                                showToast("You've already reported this video", "info");
                                                                return false;
                                                            }
                                                            return true;
                                                        }}
                                                        onSubmit={handleFlagSubmit}
                                                    />
                                                }
                                                onMuteToggle={handleMuteToggle}
                                                onTogglePlayPause={handleTogglePlayPause}
                                                // onPlay={() => console.log(`Video ${index} started playing`)}
                                                // onPause={() => console.log(`Video ${index} paused`)}
                                            />

                                            {/* Quiz Overlay - within video box */}
                                            {index === currentVideoIndex && showQuiz && (
                                                <QuizModal
                                                    onClose={() => setShowQuiz(false)}
                                                    category={categories.find(cat => cat.tagId === selectedCategoryId)?.category}
                                                />
                                            )}
                                        </div>
                                    </div>

                                    {/* Scroll Indicator */}
                                    {index === 0 && content.length > 1 && (
                                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 animate-bounce z-50">
                                            <div className="w-6 h-10 border-2 border-border bg-background/20 backdrop-blur-sm flex items-start justify-center pt-2">
                                                <div className="w-1 h-2 bg-primary" />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))
                        ) : isLoadingContent ? (
                            <div className="flex flex-col items-center justify-center h-full w-full gap-4">
                                <Loader size="lg" />
                                <Text as="p" className="text-lg">Loading videos...</Text>
                            </div>
                        ) : (
                            <div className="flex items-center justify-center h-full w-full">
                                <Text as="p" className="text-lg">
                                    {selectedCategoryId
                                        ? "No completed videos in this category"
                                        : "Select a category to view completed videos"}
                                </Text>
                            </div>
                        )}
                    </div>

                    {/* Right Panel for comments */}
                    <div
                        className={`absolute top-0 right-0 h-full bg-card border-l border-border transition-transform duration-300 shadow-2xl z-40 ${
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

            <style>{`
                .scrollbar-hide::-webkit-scrollbar { display: none; }
                .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>
        </>
    );
}
