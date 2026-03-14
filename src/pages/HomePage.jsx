import { useState, useRef, useEffect } from "react";
import { Loader } from "../components/retroui/Loader";
import { Text } from "../components/retroui/Text";
import QuizModal from "../components/QuizModal";
import FlagModal from "../components/FlagModal";
import { showToast } from "../components/Toast";
import HLSVideoPlayer from "../components/HLSVideoPlayer";
import TrendingTopics from "../components/TrendingTopics";
import VideoCommentPanel from "../components/VideoCommentPanel";

import { getApprovedContents, getContentByTag } from "../services/contentService";
import { getTagsBytrending } from "../services/tagService";
import { getAuth } from "firebase/auth";

const API_URL = import.meta.env.VITE_API_URL;

export default function HomePage() {
    const [showQuiz, setShowQuiz] = useState(false);
    const [flaggedContentIds, setFlaggedContentIds] = useState([]);
    const [content, setContent] = useState([]);
    const [tags, setTags] = useState([]);
    const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
    const [isMuted, setIsMuted] = useState(true);
    const [isPaused, setIsPaused] = useState(false);
    const [isCommentsOpen, setIsCommentsOpen] = useState(false);
    const [selectedTagId, setSelectedTagId] = useState(null);
    const [isLoadingContent, setIsLoadingContent] = useState(false);
    const containerRef = useRef(null);
    const videoRefs = useRef([]);

    const handleMuteToggle = () => {
        setIsMuted(!isMuted);
        console.log(`All videos ${!isMuted ? "muted" : "unmuted"}`);
    };

    const handleTopicClick = async (tagId) => {
        try {
            setSelectedTagId(tagId);
            setCurrentVideoIndex(0);
            setIsLoadingContent(true);
            const response = await getContentByTag(tagId);
            if (response?.data) {
                setContent(response.data);
                console.log("Fetched content for tag:", tagId, response.data);
                if (containerRef.current) {
                    containerRef.current.scrollTop = 0;
                }
            }
        } catch (error) {
            console.error("Error fetching content by tag:", error);
            setContent([]);
        } finally {
            setIsLoadingContent(false);
        }
    };

    const handleResetFilter = async () => {
        try {
            setSelectedTagId(null);
            setCurrentVideoIndex(0);
            setIsLoadingContent(true);
            const response = await getApprovedContents();
            if (response?.data) {
                setContent(response.data);
                console.log("Reset to all content");
                if (containerRef.current) {
                    containerRef.current.scrollTop = 0;
                }
            }
        } catch (error) {
            console.error("Error fetching all content:", error);
        } finally {
            setIsLoadingContent(false);
        }
    };

    const handleTogglePlayPause = (shouldPlay) => {
        setIsPaused(!shouldPlay);
    };

    const handleFlagSubmit = async (contentId, reason, comment) => {
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/flags/submit`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ contentId, reason, comment }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || "Failed to submit flag");
            }

            // Add to flagged content IDs
            setFlaggedContentIds([...flaggedContentIds, contentId]);

            const nextIndex = currentVideoIndex + 1;
            if (nextIndex < content.length) {
                setCurrentVideoIndex(nextIndex);
                if (videoRefs.current[nextIndex]) {
                    videoRefs.current[nextIndex].scrollIntoView({ behavior: "smooth" });
                }
            }
        } catch (error) {
            console.error("Error submitting flag:", error);
            throw error;
        }
    };

    useEffect(() => {
        const getTrendingTopics = async () => {
            try {
                setIsLoadingContent(true);
                const response = await getTagsBytrending();
                if (response?.data && response.data.length > 0) {
                    setTags(response.data);
                    // Automatically select and load the first trending topic
                    const firstTag = response.data[0];
                    setSelectedTagId(firstTag.tagId);

                    // Fetch content for the first trending topic
                    const contentResponse = await getContentByTag(firstTag.tagId);
                    if (contentResponse?.data) {
                        setContent(contentResponse.data);
                        console.log("Auto-loaded first trending topic:", firstTag.tagName);
                    }
                }
            } catch (error) {
                console.log(error);
                // Fallback to all approved content if trending topics fail
                try {
                    const response = await getApprovedContents();
                    if (response?.data) {
                        setContent(response.data);
                    }
                } catch (fallbackError) {
                    console.error("Error fetching fallback content:", fallbackError);
                }
            } finally {
                setIsLoadingContent(false);
            }
        };
        getTrendingTopics();
    }, []);

    useEffect(() => {
        const fetchFlaggedContent = async () => {
            try {
                const auth = getAuth();
                const token = await auth.currentUser.getIdToken();

                const response = await fetch(`${API_URL}/flags/user-flags`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                });

                if (response.ok) {
                    const data = await response.json();
                    setFlaggedContentIds(data.flaggedContentIds || []);
                }
            } catch (error) {
                console.error("Error fetching flagged content:", error);
            }
        };
        fetchFlaggedContent();
    }, []);

    useEffect(() => {
        setShowQuiz(false);
    }, [currentVideoIndex]);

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
                {/* Fixed Trending Topics Sidebar */}
                <div className="h-full flex items-center justify-center pl-8">
                    <TrendingTopics
                        topics={tags}
                        onTopicClick={handleTopicClick}
                        onReset={handleResetFilter}
                        selectedTagId={selectedTagId}
                    />
                </div>

                {/* Wrapper that keeps everything in view */}
                <div className="relative h-full w-full overflow-hidden flex">
                    {/* Left feed */}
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
                                        {/* Video Card */}
                                        <div className="relative w-[600px] max-w-full h-[90%] bg-black rounded-xl overflow-hidden transition-all duration-300">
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
                                                onPlay={() => console.log(`Video ${index} started playing`)}
                                                onPause={() => console.log(`Video ${index} paused`)}
                                            />

                                            {/* Quiz Overlay - translucent over video */}
                                            {index === currentVideoIndex && showQuiz && (
                                                <QuizModal
                                                    onClose={() => setShowQuiz(false)}
                                                    category={tags.find(tag => tag.tagId === selectedTagId)?.tagName}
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
                                <Loader size="lg" variant="default" />
                                <Text as="p" className="text-lg text-foreground">Loading videos...</Text>
                            </div>
                        ) : (
                            <div className="flex items-center justify-center h-full w-full text-white">
                                <p className="text-lg">No videos available</p>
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

            {/* Hide scrollbar with CSS */}
            <style>{`
                .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                }
                .scrollbar-hide {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>
        </>
    );
}