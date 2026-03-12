import { useState, useEffect } from "react";
import { User } from "lucide-react";
import { userCache, fetchUserById } from "../tags/UserUtils";

/**
 * Display uploader information with avatar
 * Fetches user data with caching
 * 
 * @param {string} userId - User ID to display
 * @param {boolean} showAvatar - Show user avatar (default: true)
 */
export default function UploaderInfo({ userId, showAvatar = true }) {
    const [user, setUser] = useState(userCache.get(userId) || null);
    const [loading, setLoading] = useState(!userCache.has(userId));

    useEffect(() => {
        if (userCache.has(userId)) {
            setUser(userCache.get(userId));
            setLoading(false);
            return;
        }

        let cancelled = false;

        fetchUserById(userId).then((data) => {
            if (!cancelled && data) {
                setUser(data);
            }
            if (!cancelled) {
                setLoading(false);
            }
        });

        return () => {
            cancelled = true;
        };
    }, [userId]);

    if (loading) {
        return (
            <div className="flex items-center gap-2">
                {showAvatar && (
                    <div className="w-6 h-6 rounded-full bg-dark-border animate-pulse" />
                )}
                <span className="text-text-muted text-sm">Loading...</span>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="flex items-center gap-2">
                {showAvatar && (
                    <div className="w-6 h-6 rounded-full bg-dark-border flex items-center justify-center">
                        <User className="w-4 h-4 text-text-muted" />
                    </div>
                )}
                <span className="text-text-secondary text-sm">Unknown</span>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-2">
            {showAvatar &&
                (user.profilePictureUrl ? (
                    <img
                        src={user.profilePictureUrl}
                        alt={user.name}
                        className="w-6 h-6 rounded-full object-cover"
                    />
                ) : (
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold">
                        {user.name?.charAt(0).toUpperCase() || "U"}
                    </div>
                ))}
            <span className="text-text-secondary text-sm">
                {user.name || user.username}
            </span>
        </div>
    );
}
