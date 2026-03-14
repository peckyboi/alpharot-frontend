import { Play, X } from "lucide-react";
import { getStatusBadge } from "../../utils/videoHelpers";

/**
 * Flexible video detail modal component
 * Used by: AllVideosTab, FlaggedContentTab, VideoReviewPage
 *
 * Supports:
 * - Video playback (16:9 aspect ratio)
 * - Video info display
 * - Custom tag management UI (drag-and-drop or any other)
 * - Custom action buttons
 * - Custom extra sections (e.g., flags)
 */
export default function VideoDetailModal({
                                             video,
                                             onClose,
                                             children,
                                             // Custom tag management UI (optional)
                                             tagManagementUI = null,
                                             // Action buttons (optional)
                                             actions = null,
                                             // Layout variant
                                             variant = "single", // "single" or "split"
                                             isDragging = false,
                                         }) {
    if (!video) return null;

    const statusBadge = getStatusBadge(video.status);

    // Single column layout (AllVideosTab, VideoReviewPage)
    if (variant === "single") {
        return (
            <div
                className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
                onClick={onClose}
            >
                <div
                    className="bg-background border-2 border-black rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-shadow"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="p-6">
                        {/* Header */}
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h2 className="text-2xl font-bold text-foreground mb-2">
                                    {video.contentName || "Untitled"}
                                </h2>
                                <div className="flex items-center gap-2">
                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusBadge.className}`}>
                                        {statusBadge.text}
                                    </span>
                                    {video.isDeleted && (
                                        <span className="px-3 py-1 bg-red-100 border-2 border-red-600 text-red-800 rounded-full text-xs font-semibold">
                                            Deleted
                                        </span>
                                    )}
                                </div>
                            </div>
                            <button
                                onClick={onClose}
                                className="text-muted-foreground hover:text-foreground transition"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        {/* Video Player - 16:9 aspect ratio */}
                        <div className="aspect-video bg-muted rounded-lg mb-4 border-2 border-black overflow-hidden">
                            {video.url ? (
                                <video
                                    src={video.url}
                                    controls
                                    className="w-full h-full"
                                    autoPlay
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                    <Play className="w-16 h-16 text-muted-foreground" />
                                </div>
                            )}
                        </div>

                        {/* Description */}
                        <div className="mb-4">
                            <h3 className="text-sm font-semibold text-foreground mb-2">Description</h3>
                            <p className="text-muted-foreground text-sm">
                                {video.contentDesc || "No description provided"}
                            </p>
                        </div>

                        {/* Custom Tag Management UI */}
                        {tagManagementUI && (
                            <div className="mb-6">
                                {tagManagementUI}
                            </div>
                        )}

                        {/* Custom children content */}
                        {children}

                        {/* Action Buttons (optional) */}
                        {actions && (
                            <div className="pt-4 border-t-2 border-black">
                                {actions}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // Split column layout (FlaggedContentTab)
    if (variant === "split") {
        return (
            <div
                className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
                onClick={onClose}
            >
                <div
                    className="bg-background border-2 border-black rounded-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto shadow-shadow"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="grid grid-cols-2 gap-6 p-6">
                        {/* Left Column - Video */}
                        <div>
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h2 className="text-2xl font-bold text-foreground mb-2">
                                        {video.contentName || "Untitled"}
                                    </h2>
                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusBadge.className}`}>
                                        {statusBadge.text}
                                    </span>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="text-muted-foreground hover:text-foreground transition"
                                >
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            {/* Video Player - 16:9 aspect ratio */}
                            <div className="aspect-video bg-muted rounded-lg mb-4 border-2 border-black overflow-hidden">
                                {video.url ? (
                                    <video
                                        src={video.url}
                                        controls
                                        className="w-full h-full"
                                        autoPlay
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <Play className="w-16 h-16 text-muted-foreground" />
                                    </div>
                                )}
                            </div>

                            {/* Description */}
                            <div className="mb-4">
                                <h3 className="text-sm font-semibold text-foreground mb-2">Description</h3>
                                <p className="text-muted-foreground text-sm">
                                    {video.contentDesc || "No description provided"}
                                </p>
                            </div>

                            {/* Custom Tag Management UI */}
                            {tagManagementUI && (
                                <div className="mb-4">
                                    {tagManagementUI}
                                </div>
                            )}

                            {/* Action Buttons (optional) */}
                            {actions && (
                                <div>
                                    {actions}
                                </div>
                            )}
                        </div>

                        {/* Right Column - Custom Content */}
                        <div className="border-l-2 border-black pl-6">
                            {children}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return null;
}
