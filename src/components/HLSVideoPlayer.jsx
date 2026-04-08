import { useState, useRef, useEffect } from "react";
import ReactPlayer from "react-player";
import { Play, Pause, Volume2, VolumeX, MessageCircle, HelpCircle, Flag } from "lucide-react";
import { Button } from "@/components/retroui/Button";
import { Text } from "@/components/retroui/Text";
import { Badge } from "@/components/retroui/Badge";
import { Loader } from "@/components/retroui/Loader";

/**
 * HLS Video Player Component
 *
 * A reusable video player component that supports HLS streaming (.m3u8 playlists)
 * and standard video formats (MP4, WebM, etc.)
 *
 * @param {string} url - HLS playlist URL (.m3u8) or standard video URL
 * @param {string} poster - Optional poster image URL
 * @param {boolean} playing - Control playing state from parent (optional)
 * @param {boolean} autoPlay - Auto-play video on mount (default: false)
 * @param {boolean} loop - Loop video playback (default: false)
 * @param {boolean} muted - Start muted (default: false)
 * @param {boolean} controls - Show built-in controls (default: true)
 * @param {string} className - Additional CSS classes
 * @param {function} onReady - Callback when player is ready
 * @param {function} onPlay - Callback when playback starts
 * @param {function} onPause - Callback when playback pauses
 * @param {function} onEnded - Callback when playback ends
 */
const HLSVideoPlayer = ({
    url,
    poster,
    playing: externalPlaying,
    autoPlay = false,
    loop = false,
    muted = false,
    controls = true,
    className = "",
    onReady,
    onPlay,
    onPause,
    onEnded,
    onTogglePlayPause,
    showCustomControls = false,
    showActionButtons = false,
    contentName,
    contentDesc,
    tags = [],
    onComment,
    commentDisabled = false,
    onQuiz,
    quizDisabled = false,
    onMuteToggle,
    onFlag,
    flagDisabled = false,
    isFlagged = false,
    flagSlot,
}) => {
    const [internalPlaying, setInternalPlaying] = useState(autoPlay);
    const playing = externalPlaying !== undefined ? externalPlaying : internalPlaying;
    const [internalMuted, setInternalMuted] = useState(muted);
    const isMuted = onMuteToggle ? muted : internalMuted;
    const [showPlayButton, setShowPlayButton] = useState(!autoPlay);
    const [error, setError] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const playerRef = useRef(null);

    // Retry play when the video element is ready — works around react-player v3's
    // uncaught play() AbortError that prevents playback after content switches.
    useEffect(() => {
        if (!externalPlaying || !playerRef.current) return;

        const el = playerRef.current;
        const tryPlay = () => {
            if (el.paused) {
                el.play().catch(() => {});
            }
        };

        el.addEventListener("canplay", tryPlay);
        tryPlay();

        return () => {
            el.removeEventListener("canplay", tryPlay);
        };
    }, [externalPlaying, url]);

    const handlePlayPause = () => {
        if (externalPlaying === undefined) {
            setInternalPlaying(!playing);
        } else if (onTogglePlayPause) {
            onTogglePlayPause(!playing);
        }
        setShowPlayButton(false);
    };

    const handleMuteToggle = () => {
        if (onMuteToggle) {
            onMuteToggle();
        } else {
            setInternalMuted(!isMuted);
        }
    };

    const handlePlay = () => {
        if (externalPlaying === undefined) setInternalPlaying(true);
        setShowPlayButton(false);
        setError(null);
        if (onPlay) onPlay();
    };

    const handlePause = () => {
        if (externalPlaying === undefined) setInternalPlaying(false);
        if (onPause) onPause();
    };

    const handleError = (e) => {
        console.error("Video player error:", e);
        setError("Failed to load video");
        if (externalPlaying === undefined) setInternalPlaying(false);
    };

    const handleReady = () => {
        setIsLoading(false);
        if (onReady) onReady();
    };

    const handleBuffer = () => setIsLoading(true);
    const handleBufferEnd = () => setIsLoading(false);

    if (!url) {
        return (
            <div className={`flex items-center justify-center bg-muted ${className}`}>
                <Text as="p" className="text-muted-foreground">No video available</Text>
            </div>
        );
    }

    if (error) {
        return (
            <div className={`flex flex-col items-center justify-center bg-muted gap-3 ${className}`}>
                <Text as="p" className="text-destructive">{error}</Text>
                <Button
                    variant="default"
                    size="sm"
                    onClick={() => {
                        setError(null);
                        if (externalPlaying === undefined) setInternalPlaying(true);
                    }}
                >
                    Retry
                </Button>
            </div>
        );
    }

    if (showActionButtons) {
        return (
            <div className="flex items-center gap-6 h-full">
                {/* Video Container */}
                <div className={`relative ${className}`}>
                    <ReactPlayer
                        ref={playerRef}
                        src={url}
                        playing={playing}
                        loop={loop}
                        muted={isMuted}
                        controls={controls && !showCustomControls}
                        width="100%"
                        height="100%"
                        playsInline
                        onReady={handleReady}
                        onPlay={handlePlay}
                        onPause={handlePause}
                        onEnded={onEnded}
                        onError={handleError}
                        onBuffer={handleBuffer}
                        onBufferEnd={handleBufferEnd}
                        config={{
                            file: {
                                attributes: {
                                    poster,
                                    preload: "auto",
                                    controlsList: "nodownload",
                                },
                                hlsOptions: {
                                    maxBufferLength: 30,
                                    maxMaxBufferLength: 60,
                                    startLevel: -1,
                                    enableWorker: true,
                                },
                                forceHLS: true,
                            },
                        }}
                        style={{ position: "absolute", top: 0, left: 0 }}
                    />

                    {/* Loading overlay */}
                    {/* {isLoading && (
                        <div
                            className="absolute inset-0 flex items-center justify-center bg-black/40 pointer-events-none"
                            style={{ zIndex: 70 }}
                        >
                            <Loader size="lg" variant="default" />
                        </div>
                    )} */}

                    {/* Click overlay for play/pause */}
                    <div
                        onClick={handlePlayPause}
                        className="absolute inset-0 cursor-pointer"
                        style={{ zIndex: 50 }}
                    />

                    {/* Pause indicator */}
                    {!playing && (
                        <div
                            className="absolute inset-0 flex items-center justify-center pointer-events-none"
                            style={{ zIndex: 60 }}
                        >
                            <div className="w-20 h-20 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center">
                                <Play className="w-10 h-10 text-white fill-white" />
                            </div>
                        </div>
                    )}

                    {/* Video Info Overlay */}
                    {(contentName || contentDesc || tags.length > 0) && (
                        <div
                            className="absolute left-4 bottom-6 right-4 pointer-events-none"
                            style={{ zIndex: 55 }}
                        >
                            {contentName && (
                                <Text as="h6" className="text-white font-bold mb-1 drop-shadow">
                                    {contentName}
                                </Text>
                            )}
                            {contentDesc && (
                                <Text as="p" className="text-sm text-white/90 line-clamp-2 mb-2 drop-shadow">
                                    {contentDesc}
                                </Text>
                            )}
                            {tags.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                    {tags.map((tag, i) => (
                                        <Badge
                                            key={i}
                                            variant="surface"
                                            size="sm"
                                            className="bg-primary/80 text-primary-foreground border-0"
                                        >
                                            #{tag}
                                        </Badge>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Gradient Overlay */}
                    <div
                        className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-black/30 pointer-events-none"
                        style={{ zIndex: 5 }}
                    />
                </div>

                {/* TikTok-style Action Buttons */}
                <div className="flex flex-col gap-5 mr-1">
                    {onComment && (
                        <button
                            onClick={onComment}
                            disabled={commentDisabled}
                            className={`flex flex-col items-center gap-1 transition-all ${
                                commentDisabled
                                    ? "text-white/40 cursor-not-allowed"
                                    : "text-white hover:text-primary hover:scale-110"
                            }`}
                        >
                            <MessageCircle className="w-8 h-8" />
                            <Text as="p" className="text-xs font-semibold text-inherit">Comment</Text>
                        </button>
                    )}
                    {onQuiz && (
                        <button
                            onClick={onQuiz}
                            disabled={quizDisabled}
                            className={`flex flex-col items-center gap-1 transition-all ${
                                quizDisabled
                                    ? "text-white/40 cursor-not-allowed"
                                    : "text-white hover:text-primary hover:scale-110"
                            }`}
                        >
                            <HelpCircle className="w-8 h-8" />
                            <Text as="p" className="text-xs font-semibold text-inherit">Quiz</Text>
                        </button>
                    )}
                    {flagSlot || (onFlag && (
                        <button
                            onClick={onFlag}
                            disabled={flagDisabled}
                            className={`flex flex-col items-center gap-1 transition-all ${
                                flagDisabled
                                    ? "text-white/40 cursor-not-allowed"
                                    : (isFlagged ? "text-destructive hover:scale-110" : "text-white hover:text-destructive hover:scale-110")
                            }`}
                        >
                            <Flag className={`w-8 h-8 ${isFlagged ? "fill-destructive" : ""}`} />
                            <Text as="p" className="text-xs font-semibold text-inherit">
                                {isFlagged ? "Flagged" : "Flag"}
                            </Text>
                        </button>
                    ))}
                    <button
                        onClick={handleMuteToggle}
                        className="flex flex-col items-center gap-1 text-white hover:text-primary hover:scale-110 transition-all"
                    >
                        {isMuted ? <VolumeX className="w-8 h-8" /> : <Volume2 className="w-8 h-8" />}
                        <Text as="p" className="text-xs font-semibold text-inherit">
                            {isMuted ? "Unmute" : "Mute"}
                        </Text>
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={`relative ${className}`}>
            <ReactPlayer
                ref={playerRef}
                src={url}
                playing={playing}
                loop={loop}
                muted={isMuted}
                controls={controls && !showCustomControls}
                width="100%"
                height="100%"
                playsInline
                onReady={handleReady}
                onPlay={handlePlay}
                onPause={handlePause}
                onEnded={onEnded}
                onError={handleError}
                onBuffer={handleBuffer}
                onBufferEnd={handleBufferEnd}
                config={{
                    file: {
                        attributes: {
                            poster,
                            preload: "auto",
                            controlsList: "nodownload",
                        },
                        hlsOptions: {
                            maxBufferLength: 30,
                            maxMaxBufferLength: 60,
                            startLevel: -1,
                            enableWorker: true,
                        },
                        forceHLS: true,
                    },
                }}
                style={{ position: "absolute", top: 0, left: 0 }}
            />

            {/* Loading overlay */}
            {isLoading && (
                <div
                    className="absolute inset-0 flex items-center justify-center bg-black/40 pointer-events-none"
                    style={{ zIndex: 70 }}
                >
                    <Loader size="lg" variant="default" />
                </div>
            )}

            {/* Custom Play/Pause Overlay */}
            {showCustomControls && showPlayButton && (
                <button
                    onClick={handlePlayPause}
                    className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 hover:bg-black/50 transition-opacity"
                >
                    <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur flex items-center justify-center">
                        <Play className="w-8 h-8 text-white fill-white" />
                    </div>
                    <Text as="p" className="mt-3 text-white text-sm font-medium">
                        Tap to play
                    </Text>
                </button>
            )}

            {/* Custom Controls */}
            {showCustomControls && (
                <div className="absolute bottom-4 left-4 flex gap-2 z-10">
                    <Button
                        onClick={handlePlayPause}
                        variant="ghost"
                        size="icon"
                        className="w-10 h-10 rounded-full bg-black/50 backdrop-blur text-white hover:bg-black/70 border-0 shadow-none hover:translate-x-0 hover:translate-y-0"
                    >
                        {playing
                            ? <Pause className="w-5 h-5" />
                            : <Play className="w-5 h-5 fill-white" />}
                    </Button>
                    <Button
                        onClick={handleMuteToggle}
                        variant="ghost"
                        size="icon"
                        className="w-10 h-10 rounded-full bg-black/50 backdrop-blur text-white hover:bg-black/70 border-0 shadow-none hover:translate-x-0 hover:translate-y-0"
                    >
                        {isMuted
                            ? <VolumeX className="w-5 h-5" />
                            : <Volume2 className="w-5 h-5" />}
                    </Button>
                </div>
            )}
        </div>
    );
};

export default HLSVideoPlayer;
