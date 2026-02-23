import { useState, useRef, useEffect } from "react";
import { Play, Heart, MessageCircle, Share2, Bookmark, HelpCircle } from "lucide-react";
import QuizModal from "../components/QuizModal";

const videoCards = [
    { id: 1, thumbnail: "/thumbnails/1.jpg", views: "583.2M", caption: "#1: 67" },
    { id: 2, thumbnail: "/thumbnails/2.jpg", views: "119.3M", caption: "#2: brainrot" },
    { id: 3, thumbnail: "/thumbnails/3.jpg", views: "87.4M", caption: "#3: skibidi" },
    { id: 4, thumbnail: "/thumbnails/4.jpg", views: "62.1M", caption: "#4: rizz" },
    { id: 5, thumbnail: "/thumbnails/5.jpg", views: "45.8M", caption: "#5: sigma" },
    { id: 6, thumbnail: "/thumbnails/6.jpg", views: "31.2M", caption: "#6: ohio" },
];

export default function HomePage() {
    const [activeTab, setActiveTab] = useState("Trending");
    const [showPlayButton, setShowPlayButton] = useState(false);
    const [showQuiz, setShowQuiz] = useState(false);
    const videoRef = useRef(null);

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        const tryPlay = async () => {
            try {
                await video.play();
                setShowPlayButton(false);
            } catch {
                setShowPlayButton(true);
            }
        };

        tryPlay();
    }, []);

    const handlePlayClick = () => {
        const video = videoRef.current;
        if (video) {
            video.play();
            setShowPlayButton(false);
        }
    };

    return (
        <main className="flex-1 h-full flex gap-4 p-4 overflow-hidden">
            {/* Left: 2x3 Video Grid */}
            <div className="flex flex-col h-full flex-1">
                <div className="flex-1 grid grid-cols-3 grid-rows-2 gap-3">
                    {videoCards.map((card) => (
                        <div key={card.id} className="group cursor-pointer flex flex-col min-h-0">
                            <div className="relative flex-1 rounded-lg overflow-hidden bg-dark-hover min-h-0">
                                <img
                                    src={card.thumbnail}
                                    alt={card.caption}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        e.target.style.display = "none";
                                    }}
                                />
                                <div className="absolute bottom-1 left-1 flex items-center gap-1 text-white text-xs">
                                    <Play className="w-3 h-3 fill-white" />
                                    <span className="font-medium">{card.views}</span>
                                </div>
                                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <p className="mt-1 text-xs text-text-secondary truncate">
                                {card.caption}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Right: Video Player - Primary Focus */}
            <div className="flex flex-col h-full w-7/20 shrink-0">
                <div className="flex items-center justify-center gap-4 mb-2">
                    {["Trending", "For You"].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`text-lg font-bold transition-colors hover:cursor-pointer ${
                                activeTab === tab
                                    ? "text-white"
                                    : "text-text-muted hover:text-text-secondary"
                            }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                <div className="relative flex-1 rounded-xl overflow-hidden bg-dark-hover min-h-0">
                    <video
                        ref={videoRef}
                        src="/videos/trending.mp4"
                        poster="/videos/trending-poster.jpg"
                        autoPlay
                        muted
                        loop
                        playsInline
                        className="w-full h-full object-cover"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30 pointer-events-none" />

                    {showPlayButton && (
                        <button
                            onClick={handlePlayClick}
                            className="absolute inset-0 flex items-center justify-center bg-black/40"
                        >
                            <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur flex items-center justify-center">
                                <Play className="w-8 h-8 text-white fill-white" />
                            </div>
                            <span className="absolute mt-24 text-white text-sm font-medium">
                                Tap to play
                            </span>
                        </button>
                    )}

                    <div className="absolute right-3 bottom-20 flex flex-col gap-4">
                        <button className="flex flex-col items-center gap-1 text-white">
                            <Heart className="w-7 h-7" />
                            <span className="text-xs">24.5K</span>
                        </button>
                        <button className="flex flex-col items-center gap-1 text-white">
                            <MessageCircle className="w-7 h-7" />
                            <span className="text-xs">1.2K</span>
                        </button>
                        <button className="flex flex-col items-center gap-1 text-white">
                            <Bookmark className="w-7 h-7" />
                            <span className="text-xs">892</span>
                        </button>
                        <button className="flex flex-col items-center gap-1 text-white">
                            <Share2 className="w-7 h-7" />
                            <span className="text-xs">Share</span>
                        </button>
                        <button
                            onClick={() => setShowQuiz(true)}
                            className="flex flex-col items-center gap-1 text-white hover:text-cyan-accent transition-colors cursor-pointer"
                        >
                            <HelpCircle className="w-7 h-7" />
                            <span className="text-xs">Quiz</span>
                        </button>
                    </div>

                    <div className="absolute left-3 bottom-4 right-16 text-white">
                        <p className="font-semibold text-sm">@creator_name</p>
                        <p className="text-xs text-white/80 mt-1 line-clamp-2">
                            Trending video caption #trending #viral #fyp
                        </p>
                    </div>
                </div>
            </div>

            <QuizModal
                isOpen={showQuiz}
                onClose={() => setShowQuiz(false)}
                category="Memes"
            />
        </main>
    );
}
