/**
 * Get status badge styling based on content status
 * @param {string} status - PENDING, APPROVED, or DENIED
 * @returns {object} Badge configuration with text and className
 */
export function getStatusBadge(status) {
    switch (status) {
        case 'PENDING':
            return {
                text: 'Pending',
                className: 'bg-yellow-100 border-yellow-600 text-yellow-800'
            };
        case 'APPROVED':
            return {
                text: 'Approved',
                className: 'bg-green-100 border-green-600 text-green-800'
            };
        case 'DENIED':
            return {
                text: 'Denied',
                className: 'bg-red-100 border-red-600 text-red-800'
            };
        case 'AI':
            return {
                text: 'AI Slop',
                className: 'bg-purple-100 border-purple-600 text-purple-800'
            };
        default:
            return {
                text: status || 'Unknown',
                className: 'bg-muted border-border text-muted-foreground'
            };
    }
}

/**
 * Get video thumbnail URL with fallback
 * @param {object} video - Video object
 * @returns {string} Thumbnail URL
 */
export function getVideoThumbnail(video) {
    return video.thumbnailUrl || video.thumbnail || '/placeholder-video.png';
}

/**
 * Get video title with fallback
 * @param {object} video - Video object
 * @returns {string} Video title
 */
export function getVideoTitle(video) {
    return video.title || video.videoTitle || 'Untitled Video';
}

/**
 * Check if user has permission for action
 * @param {string} userRole - USER, CONTRIBUTOR, MODERATOR, ADMIN
 * @param {string} requiredRole - Minimum required role
 * @returns {boolean}
 */
export function hasPermission(userRole, requiredRole) {
    const roleHierarchy = {
        'USER': 0,
        'CONTRIBUTOR': 1,
        'MODERATOR': 2,
        'ADMIN': 3
    };
    
    const userLevel = roleHierarchy[userRole] || 0;
    const requiredLevel = roleHierarchy[requiredRole] || 0;
    
    return userLevel >= requiredLevel;
}
