/**
 * Format a timestamp to readable date string
 * @param {number|string|object} timestamp - Can be ms, ISO string, or Firestore timestamp
 * @returns {string} Formatted date string
 */
export function formatDate(timestamp) {
    if (!timestamp) return '';
    
    let ms = timestamp;
    
    // Handle Firestore timestamp format
    if (timestamp._seconds) {
        ms = timestamp._seconds * 1000;
    } else if (timestamp.seconds) {
        ms = timestamp.seconds * 1000;
    } else if (typeof timestamp === 'string') {
        ms = new Date(timestamp).getTime();
    }
    
    const d = new Date(ms);
    if (isNaN(d.getTime())) return '';
    
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const year = String(d.getFullYear()).slice(2);
    const hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const h = hours % 12 || 12;
    
    return `${month}/${day}/${year}, ${h}:${minutes}${ampm}`;
}

/**
 * Format timestamp to relative time (e.g., "2 hours ago")
 * @param {number|string|object} timestamp 
 * @returns {string} Relative time string
 */
export function formatRelativeTime(timestamp) {
    if (!timestamp) return '';
    
    let ms = timestamp;
    
    // Handle Firestore timestamp format
    if (timestamp._seconds) {
        ms = timestamp._seconds * 1000;
    } else if (timestamp.seconds) {
        ms = timestamp.seconds * 1000;
    } else if (typeof timestamp === 'string') {
        ms = new Date(timestamp).getTime();
    }
    
    const now = Date.now();
    const diff = now - ms;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'just now';
}
