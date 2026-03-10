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
                className: 'bg-yellow-900/30 border-yellow-600 text-yellow-300'
            };
        case 'APPROVED':
            return {
                text: 'Approved',
                className: 'bg-green-900/30 border-green-600 text-green-300'
            };
        case 'DENIED':
            return {
                text: 'Denied',
                className: 'bg-red-900/30 border-red-600 text-red-300'
            };
        default:
            return {
                text: status || 'Unknown',
                className: 'bg-gray-900/30 border-gray-600 text-gray-300'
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
