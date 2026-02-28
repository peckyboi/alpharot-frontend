import { useState, useRef, useEffect } from "react";
import QuizModal from "../components/QuizModal";
import HLSVideoPlayer from "../components/HLSVideoPlayer";

import { getContents } from "../services/contentService";

export default function HomePage() {
    const [showQuiz, setShowQuiz] = useState(false);
    const [content, setContent] = useState([]);
    const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
    const [isMuted, setIsMuted] = useState(true); // Global mute state
    const [isPaused, setIsPaused] = useState(false); // Track if video is manually paused
    const containerRef = useRef(null);
    const videoRefs = useRef([]);

    const handleMuteToggle = () => {
        setIsMuted(!isMuted);
    };

    const handleTogglePlayPause = (shouldPlay) => {
        setIsPaused(!shouldPlay);
    };

    useEffect(() => {
        const fetchContent = async () => {
            try {
                const response = await getContents();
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
            <div 
                ref={containerRef}
                className="flex-1 h-full w-full overflow-y-scroll snap-y snap-mandatory scrollbar-hide"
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
                            <div className="h-full max-w-7xl px-8 flex items-center">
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
                                        onLike={() => console.log('Like clicked')}
                                        onComment={() => console.log('Comment clicked')}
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

            <QuizModal
                isOpen={showQuiz}
                onClose={() => setShowQuiz(false)}
                category="Memes"
            />

            {/* Hide scrollbar with CSS */}
            <style jsx>{`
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
