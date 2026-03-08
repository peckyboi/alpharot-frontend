import { useState, useRef, useEffect } from "react";
import QuizModal from "../components/QuizModal";
import FlagModal from "../components/FlagModal";
import { showToast } from "../components/Toast";
import HLSVideoPlayer from "../components/HLSVideoPlayer";
import TrendingTopics from "../components/TrendingTopics";

import { getApprovedContents, getContentByTag } from "../services/contentService";
import { getTagsBytrending } from "../services/tagService";
import { getAuth } from "firebase/auth";

const API_URL = import.meta.env.VITE_API_URL;

export default function HomePage() {
    const [showQuiz, setShowQuiz] = useState(false);
    const [showFlagModal, setShowFlagModal] = useState(false);
    const [flaggedContentId, setFlaggedContentId] = useState(null);
    const [flaggedContentIds, setFlaggedContentIds] = useState([]); // List of already flagged content IDs
    const [toast, setToast] = useState(null); // { message, type }
    const [content, setContent] = useState([]);
    const [tags, setTags] = useState([]);
    const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
    const [isMuted, setIsMuted] = useState(true); // Global mute state
    const [selectedTagId, setSelectedTagId] = useState(null); // Track selected tag
    const [isPaused, setIsPaused] = useState(false); // Track if video is manually paused
    const containerRef = useRef(null);
    const videoRefs = useRef([]);

    const handleMuteToggle = () => {
        setIsMuted(!isMuted);
        console.log(`All videos ${!isMuted ? "muted" : "unmuted"}`);
    };

    const handleTopicClick = async (tagId) => {
        try {
            setSelectedTagId(tagId);
            setCurrentVideoIndex(0); // Reset to first video
            const response = await getContentByTag(tagId);
            if (response?.data) {
                setContent(response.data);
                console.log("Fetched content for tag:", tagId, response.data);
                // Scroll to top
                if (containerRef.current) {
                    containerRef.current.scrollTop = 0;
                }
            }
        } catch (error) {
            console.error("Error fetching content by tag:", error);
        }
    };

    const handleResetFilter = async () => {
        try {
            setSelectedTagId(null);
            setCurrentVideoIndex(0);
            const response = await getApprovedContents();
            if (response?.data) {
                setContent(response.data);
                console.log("Reset to all content");
                // Scroll to top
                if (containerRef.current) {
                    containerRef.current.scrollTop = 0;
                }
            }
        } catch (error) {
            console.error("Error fetching all content:", error);
        }
    };

    const handleTogglePlayPause = (shouldPlay) => {
        setIsPaused(!shouldPlay);
    };

    const handleFlagClick = (contentId, videoIndex) => {
        // Check if user already flagged this content
        if (flaggedContentIds.includes(contentId)) {
            // Show toast notification
            showToast("You've already reported this video", "info");
            return;
        }

        setFlaggedContentId(contentId);
        setShowFlagModal(true);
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
        const fetchContent = async () => {
            try {
                const response = await getApprovedContents();
                if (response?.data) {
                    console.log(response.data);

                    setContent(response.data);
                    console.log("Fetched content:", response.data);
                }
            } catch (error) {
                console.error("Error fetching content:", error);
            }
        };

        fetchContent();
    }, []);

    useEffect(() => {
        const getTrendingTopics = async () => {
            try {
                const response = await getTagsBytrending();
                if (response?.data) {
                    setTags(response.data);
                }
            } catch (error) {
                console.log(error);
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
        const options = {
            root: containerRef.current,
            threshold: 0.7, // Video must be 70% visible to be considered "in view"
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const index = Number(entry.target.dataset.index);
                    console.log(`Setting current video index to: ${index}`);
                    setCurrentVideoIndex(index);
                    setIsPaused(false); // Reset pause when switching videos
                    console.log("Video in view:", index);
                }
            });
        }, options);

        // Observe all video containers
        videoRefs.current.forEach((ref) => {
            if (ref) observer.observe(ref);
        });

        return () => observer.disconnect();
    }, [content]); // Re-run when content changes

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

                {/* Scrollable Video Content */}
                <div
                    ref={containerRef}
                    className="flex-1 h-full overflow-y-scroll snap-y snap-mandatory scrollbar-hide"
                >
                    {content.length > 0 ? (
                        content.map((item, index) => (
                            <div
                                key={item.contentId || index}
                                ref={(el) => (videoRefs.current[index] = el)}
                                data-index={index}
                                className="relative w-full h-full snap-start flex-shrink-0 flex items-center justify-center"
                            >
                                {/* Centered Content Container */}
                                <div className="h-full max-w-7xl px-8 flex items-center justify-center">
                                    <div className="w-[600px] h-[90%] bg-black rounded-xl overflow-hidden">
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
                                            onLike={() =>
                                                console.log("Like clicked")
                                            }
                                            onComment={() =>
                                                console.log("Comment clicked")
                                            }
                                            onSave={() =>
                                                console.log("Save clicked")
                                            }
                                            onShare={() =>
                                                console.log("Share clicked")
                                            }
                                            onQuiz={() => setShowQuiz(true)}
                                            onFlag={() => handleFlagClick(item.contentId, index)}
                                            onMuteToggle={handleMuteToggle}
                                            onTogglePlayPause={handleTogglePlayPause}
                                            onPlay={() => console.log(`Video ${index} started playing`)}
                                            onPause={() => console.log(`Video ${index} paused`)}
                                        />
                                    </div>
                                </div>

                                {/* Scroll Indicator (only show on first video) */}
                                {index === 0 && content.length > 1 && (
                                    <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 animate-bounce z-50">
                                        <div className="w-6 h-10 border-2 border-white/50 rounded-full flex items-end justify-center pb-2">
                                            <div className="w-1 h-2 bg-white/50 rounded-full" />
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className="flex items-center justify-center h-full w-full text-white">
                            <p className="text-lg">Loading content...</p>
                        </div>
                    )}
                </div>
            </div>

            <QuizModal
                isOpen={showQuiz}
                onClose={() => setShowQuiz(false)}
                category="Memes"
            />

            {showFlagModal && (
                <FlagModal
                    contentId={flaggedContentId}
                    onClose={() => setShowFlagModal(false)}
                    onSubmit={handleFlagSubmit}
                />
            )}

            {/* Toast Notification */}
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}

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
