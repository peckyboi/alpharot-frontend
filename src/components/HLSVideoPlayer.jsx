import { useState, useRef, useEffect } from "react";
import ReactPlayer from "react-player";
import { Play, Pause, Volume2, VolumeX, Heart, MessageCircle, Share2, Bookmark, HelpCircle, Flag } from "lucide-react";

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
                            onQuiz,
                            onMuteToggle,
                            onFlag,
                            isFlagged = false,
                        }) => {
    const [internalPlaying, setInternalPlaying] = useState(autoPlay);
    const playing = externalPlaying !== undefined ? externalPlaying : internalPlaying;
    const [internalMuted, setInternalMuted] = useState(muted);
    const isMuted = onMuteToggle ? muted : internalMuted;
    const [showPlayButton, setShowPlayButton] = useState(!autoPlay);
    const [error, setError] = useState(null);
    const playerRef = useRef(null);

    // Sync with external playing prop
    useEffect(() => {
        if (externalPlaying !== undefined) {
            console.log(`Video ${url} - external playing changed to:`, externalPlaying);
        }
    }, [externalPlaying, url]);

    const handlePlayPause = () => {
        if (externalPlaying === undefined) {
            setInternalPlaying(!playing);
        } else if (onTogglePlayPause) {
            // Notify parent to toggle play/pause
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
        if (externalPlaying === undefined) {
            setInternalPlaying(true);
        }
        setShowPlayButton(false);
        setError(null);
        console.log("Video playing:", url);
        if (onPlay) onPlay();
    };

    const handlePause = () => {
        if (externalPlaying === undefined) {
            setInternalPlaying(false);
        }
        if (onPause) onPause();
    };

    const handleError = (e) => {
        console.error("Video player error:", e);
        setError("Failed to load video");
        if (externalPlaying === undefined) {
            setInternalPlaying(false);
        }
    };

    const handleReady = () => {
        console.log("Video player ready:", url);
        if (onReady) onReady();
    };

    if (!url) {
        return (
            <div
                className={`flex items-center justify-center bg-dark-hover ${className}`}
            >
                <p className="text-text-muted">No video available</p>
            </div>
        );
    }

    if (error) {
        return (
            <div
                className={`flex flex-col items-center justify-center bg-dark-hover ${className}`}
            >
                <p className="text-red-500 mb-2">{error}</p>
                <button
                    onClick={() => {
                        setError(null);
                        if (externalPlaying === undefined) {
                            setInternalPlaying(true);
                        }
                    }}
                    className="px-4 py-2 bg-cyan-accent text-white rounded-lg"
                >
                    Retry
                </button>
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
                        config={{
                            file: {
                                attributes: {
                                    poster: poster,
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
                        style={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                        }}
                    />

                    {/* Clickable overlay for play/pause */}
                    <div
                        onClick={handlePlayPause}
                        className="absolute inset-0 cursor-pointer"
                        style={{ zIndex: 50 }}
                    />

                    {/* Play indicator when paused */}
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
                        <div className="absolute left-4 bottom-6 right-4 text-white pointer-events-none" style={{ zIndex: 55 }}>
                            {contentName && <p className="font-bold text-base mb-1">{contentName}</p>}
                            {contentDesc && (
                                <p className="text-sm text-white/90 line-clamp-2 mb-2">
                                    {contentDesc}
                                </p>
                            )}
                            {tags.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {tags.map((tag, i) => (
                                        <span key={i} className="text-xs text-cyan-accent font-semibold">
                                            #{tag}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30 pointer-events-none" style={{ zIndex: 5 }} />
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col gap-6">
                    {/* {onLike && (
                        <button
                            onClick={onLike}
                            className="flex flex-col items-center gap-1 text-white hover:scale-110 transition-transform"
                        >
                            <Heart className="w-8 h-8" />
                            <span className="text-xs font-semibold">Like</span>
                        </button>
                    )} */}
                    {onComment && (
                        <button
                            onClick={onComment}
                            className="flex flex-col items-center gap-1 text-white hover:scale-110 transition-transform"
                        >
                            <MessageCircle className="w-8 h-8" />
                            <span className="text-xs font-semibold">Comment</span>
                        </button>
                    )}
                    {onQuiz && (
                        <button
                            onClick={onQuiz}
                            className="flex flex-col items-center gap-1 text-white hover:text-cyan-accent hover:scale-110 transition-all"
                        >
                            <HelpCircle className="w-8 h-8" />
                            <span className="text-xs font-semibold">Quiz</span>
                        </button>
                    )}
                    {onFlag && (
                        <button
                            onClick={onFlag}
                            className={`flex flex-col items-center gap-1 hover:scale-110 transition-all ${isFlagged ? "text-red-500" : "text-white hover:text-red-500"}`}
                        >
                            <Flag className={`w-8 h-8 ${isFlagged ? "fill-red-500" : ""}`} />
                            <span className="text-xs font-semibold">{isFlagged ? "Flagged" : "Flag"}</span>
                        </button>
                    )}
                    {/* Mute/Unmute Button */}
                    <button
                        onClick={handleMuteToggle}
                        className="flex flex-col items-center gap-1 text-white hover:scale-110 transition-transform"
                    >
                        {isMuted ? (
                            <VolumeX className="w-8 h-8" />
                        ) : (
                            <Volume2 className="w-8 h-8" />
                        )}
                        <span className="text-xs font-semibold">{isMuted ? 'Unmute' : 'Mute'}</span>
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
                config={{
                    file: {
                        attributes: {
                            poster: poster,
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
                style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                }}
            />

            {/* Custom Play/Pause Overlay */}
            {showCustomControls && showPlayButton && (
                <button
                    onClick={handlePlayPause}
                    className="absolute inset-0 flex items-center justify-center bg-black/40 transition-opacity hover:bg-black/50"
                >
                    <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur flex items-center justify-center">
                        <Play className="w-8 h-8 text-white fill-white" />
                    </div>
                    <span className="absolute mt-24 text-white text-sm font-medium">
                        Tap to play
                    </span>
                </button>
            )}

            {/* Custom Controls Overlay */}
            {showCustomControls && (
                <div className="absolute bottom-4 left-4 flex gap-3 z-10">
                    <button
                        onClick={handlePlayPause}
                        className="w-10 h-10 rounded-full bg-black/50 backdrop-blur flex items-center justify-center hover:bg-black/70 transition-colors"
                    >
                        {playing ? (
                            <Pause className="w-5 h-5 text-white" />
                        ) : (
                            <Play className="w-5 h-5 text-white fill-white" />
                        )}
                    </button>
                    <button
                        onClick={handleMuteToggle}
                        className="w-10 h-10 rounded-full bg-black/50 backdrop-blur flex items-center justify-center hover:bg-black/70 transition-colors"
                    >
                        {isMuted ? (
                            <VolumeX className="w-5 h-5 text-white" />
                        ) : (
                            <Volume2 className="w-5 h-5 text-white" />
                        )}
                    </button>
                </div>
            )}
        </div>
    );
};

export default HLSVideoPlayer;
