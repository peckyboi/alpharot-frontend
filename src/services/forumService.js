import { auth } from '../config/firebase';
import { getUserProfile } from './userService';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

const getAuthorInfo = async () => {
    const authorId = auth.currentUser?.uid;
    if (!authorId) return {};

    try {
        const profile = await getUserProfile(authorId);
        return {
            authorId,
            authorName: profile.name || profile.username || auth.currentUser.displayName || null,
            authorAvatarUrl: profile.profilePictureUrl || auth.currentUser.photoURL || null,
        };
    } catch {
        return {
            authorId,
            authorName: auth.currentUser?.displayName || null,
            authorAvatarUrl: auth.currentUser?.photoURL || null,
        };
    }
};

const getAuthHeaders = async () => {
    const headers = { 'Content-Type': 'application/json' };
    const token = await auth.currentUser.getIdToken();
    headers['Authorization'] = `Bearer ${token}`;
    return headers;
};

const checkOk = async (res, label) => {
    if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
            throw new Error(`${label}: not authorized (${res.status}). Please log out and log back in.`);
        }
        let message = `${label} (${res.status})`;
        try {
            const body = await res.text();
            message = body || message;
        } catch {
            // ignore parse error
        }
        throw new Error(message);
    }
    return res;
};

const parseResponse = async (res) => {
    const text = await res.text();
    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
};

export const getThreads = async () => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE}/forum/threads`, { headers });
    await checkOk(res, 'Failed to fetch threads');
    return parseResponse(res);
};

export const getThread = async (threadId) => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE}/forum/threads/${threadId}`, { headers });
    await checkOk(res, 'Failed to fetch thread');
    return parseResponse(res);
};

export const createThread = async ({ title, content, categoryId }) => {
    const [authorInfo, headers] = await Promise.all([getAuthorInfo(), getAuthHeaders()]);
    const { authorId, authorName, authorAvatarUrl } = authorInfo;
    const res = await fetch(`${API_BASE}/forum/threads`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ title, content, authorId, authorName, authorAvatarUrl, categoryId }),
    });
    await checkOk(res, 'Failed to create thread');
    const threadId = await res.text().then((t) => t.replace(/^"|"$/g, ''));
    return { id: threadId, threadId, title, content, authorId, authorName, authorAvatarUrl, categoryId, createdAt: new Date().toISOString() };
};

export const editThread = async (threadId, { title, content }) => {
    const authorId = auth.currentUser?.uid;
    const headers = await getAuthHeaders();
    const res = await fetch(
        `${API_BASE}/forum/threads/${threadId}?authorId=${encodeURIComponent(authorId)}`,
        {
            method: 'PUT',
            headers,
            body: JSON.stringify({ title, content }),
        }
    );
    await checkOk(res, 'Failed to edit thread');
    return parseResponse(res);
};

export const deleteThread = async (threadId) => {
    const authorId = auth.currentUser?.uid;
    const headers = await getAuthHeaders();
    const res = await fetch(
        `${API_BASE}/forum/threads/${threadId}?authorId=${encodeURIComponent(authorId)}`,
        { method: 'DELETE', headers }
    );
    await checkOk(res, 'Failed to delete thread');
};

export const likeThread = async (threadId) => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE}/forum/threads/${threadId}/like`, {
        method: 'PUT',
        headers,
    });
    await checkOk(res, 'Failed to like thread');
    return parseResponse(res);
};

export const getThreadPosts = async (threadId) => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE}/forum/threads/${threadId}/posts`, { headers });
    await checkOk(res, 'Failed to fetch posts');
    return parseResponse(res);
};

export const addPost = async (threadId, { content, replyToPostId, replyToUsername, replyToContent }) => {
    const [authorInfo, headers] = await Promise.all([getAuthorInfo(), getAuthHeaders()]);
    const { authorId, authorName, authorAvatarUrl } = authorInfo;
    const body = { content, authorId, authorName, authorAvatarUrl };
    if (replyToPostId) {
        body.replyToPostId = replyToPostId;
        body.replyToUsername = replyToUsername;
        body.replyToContent = replyToContent;
    }
    const res = await fetch(`${API_BASE}/forum/threads/${threadId}/posts`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
    });
    await checkOk(res, 'Failed to add post');
    const postId = await res.text().then((t) => t.replace(/^"|"$/g, ''));
    return {
        id: postId, postId, content, authorId, authorName, authorAvatarUrl,
        replyToPostId, replyToUsername, replyToContent,
        createdAt: new Date().toISOString(),
    };
};

export const editPost = async (threadId, postId, { content }) => {
    const authorId = auth.currentUser?.uid;
    const headers = await getAuthHeaders();
    const res = await fetch(
        `${API_BASE}/forum/threads/${threadId}/posts/${postId}?authorId=${encodeURIComponent(authorId)}`,
        {
            method: 'PUT',
            headers,
            body: JSON.stringify({ content }),
        }
    );
    await checkOk(res, 'Failed to edit post');
    return parseResponse(res);
};

export const deletePost = async (threadId, postId) => {
    const authorId = auth.currentUser?.uid;
    const headers = await getAuthHeaders();
    const res = await fetch(
        `${API_BASE}/forum/threads/${threadId}/posts/${postId}?authorId=${encodeURIComponent(authorId)}`,
        { method: 'DELETE', headers }
    );
    await checkOk(res, 'Failed to delete post');
};

export const likePost = async (threadId, postId) => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE}/forum/threads/${threadId}/posts/${postId}/like`, {
        method: 'PUT',
        headers,
    });
    await checkOk(res, 'Failed to like post');
    return parseResponse(res);
};

export const flagPost = async (threadId, postId, reason) => {
    const [authorInfo, headers] = await Promise.all([getAuthorInfo(), getAuthHeaders()]);
    const res = await fetch(`${API_BASE}/forum/threads/${threadId}/posts/${postId}/flag`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
            reason: reason || 'No reason provided',
            flaggerUsername: authorInfo.authorName || 'Unknown User'
        }),
    });
    await checkOk(res, 'Failed to flag post');
    return parseResponse(res);
};

export const flagThread = async (threadId, reason) => {
    const [authorInfo, headers] = await Promise.all([getAuthorInfo(), getAuthHeaders()]);
    const res = await fetch(`${API_BASE}/forum/threads/${threadId}/flag`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
            reason: reason || 'No reason provided',
            flaggerUsername: authorInfo.authorName || 'Unknown User'
        }),
    });
    await checkOk(res, 'Failed to flag thread');
    return parseResponse(res);
};

export const getModerationQueue = async() => {
    const headers = await getAuthHeaders();
    const [threadsRes, postsRes] = await Promise.all([
        fetch(`${API_BASE}/forum/moderation/flagged-threads`, { headers }),
        fetch(`${API_BASE}/forum/moderation/flagged-posts`, { headers })
    ])

    await checkOk(threadsRes, 'Failed to fetch flagged threads');
    await checkOk(postsRes, 'Failed to fetch flagged posts');

    const threads = await parseResponse(threadsRes);
    const posts = await parseResponse(postsRes);

    return {threads, posts};
}

export const getThreadReview = async (threadId) => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE}/forum/moderation/threads/${threadId}/review`, {headers});
    await checkOk(res, 'Failed to fetch thread review content');
    return parseResponse(res);
}

export const getPostReview = async (threadId, postId) => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE}/forum/moderation/threads/${threadId}/posts/${postId}/review`, {headers});
    await checkOk(res, 'Failed to fetch post review content');
    return parseResponse(res);
}

export const dismissThreadFlags = async (threadId) => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE}/forum/moderation/threads/${threadId}/flags`, {
        method: 'DELETE',
        headers
    });
    await checkOk(res, 'Failed to dismiss thread flags');
};

export const dismissPostFlags = async (threadId, postId) => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE}/forum/moderation/threads/${threadId}/posts/${postId}/flags`, {
        method: 'DELETE',
        headers
    });
    await checkOk(res, 'Failed to dismiss post flags');
};
