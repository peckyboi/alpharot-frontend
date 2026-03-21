import axios from 'axios';
import { auth } from '../config/firebase';
import { getUserProfile } from './userService';

const API_BASE = import.meta.env.VITE_API_URL;

const apiClient = axios.create({
    baseURL: API_BASE,
    headers: {
        "Content-Type": 'application/json',
    },
});

// Helps to attach the firebase token to any request before it gets passed out of the app
apiClient.interceptors.request.use(async(config) => {
    if(auth.currentUser){
        const token = await auth.currentUser.getIdToken();
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => Promise.reject(error));

// handle error
apiClient.interceptors.response.use(
    (response) => response, //returns if successful
    (error) => {
        // format the error
        const status = error.response?.status;
        if (status === 401 || status === 403) {
            throw new Error(`Not authorized (${status}). Please log out and log back in.`);
        }
        const message = error.response?.data || error.message || `Request failed (${status})`;
        throw new Error(typeof message === 'string' ? message : JSON.stringify(message));
    }
);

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

// GET
export const getThreads = async () => {
    const res = await apiClient.get('/forum/threads');
    return res.data;
};

export const getThread = async (threadId) => {
    const res = await apiClient.get(`/forum/threads/${threadId}`);
    return res.data;
};

export const createThread = async ({ title, content, categoryId }) => {
    const { authorId, authorName, authorAvatarUrl } = await getAuthorInfo();
    const res = await apiClient.post('/forum/threads', {
        title, content, authorId, authorName, authorAvatarUrl, categoryId
    });
    const threadId = typeof res.data === 'string' ? res.data.replace(/^"|"$/g, '') : res.data;
    return { id: threadId, threadId, title, content, authorId, authorName, authorAvatarUrl, categoryId, createdAt: new Date().toISOString() };
};

export const editThread = async (threadId, { title, content }) => {
    const authorId = auth.currentUser?.uid;
    const res = await apiClient.put(`/forum/threads/${threadId}`,
        { title, content },
        { params: { authorId } }
    );
    return res.data;
};

export const deleteThread = async (threadId, reason) => {
    const authorId = auth.currentUser?.uid;
    const params = { authorId };
    if (reason) params.reason = reason;
    await apiClient.delete(`/forum/threads/${threadId}`, { params });
};

export const likeThread = async (threadId) => {
    const res = await apiClient.put(`/forum/threads/${threadId}/like`);
    return res.data;
};

// POST

export const getThreadPosts = async (threadId) => {
    const res = await apiClient.get(`/forum/threads/${threadId}/posts`);
    return res.data;
};

export const addPost = async (threadId, { content, replyToPostId, replyToUsername, replyToContent }) => {
    const { authorId, authorName, authorAvatarUrl } = await getAuthorInfo();
    const body = { content, authorId, authorName, authorAvatarUrl };

    if (replyToPostId) {
        body.replyToPostId = replyToPostId;
        body.replyToUsername = replyToUsername;
        body.replyToContent = replyToContent;
    }

    const res = await apiClient.post(`/forum/threads/${threadId}/posts`, body);
    const postId = typeof res.data === 'string' ? res.data.replace(/^"|"$/g, '') : res.data;

    return {
        id: postId, postId, content, authorId, authorName, authorAvatarUrl,
        replyToPostId, replyToUsername, replyToContent,
        createdAt: new Date().toISOString(),
    };
};

export const editPost = async (threadId, postId, { content }) => {
    const authorId = auth.currentUser?.uid;
    const res = await apiClient.put(`/forum/threads/${threadId}/posts/${postId}`,
        { content },
        { params: { authorId } }
    );
    return res.data;
};

export const deletePost = async (threadId, postId, reason) => {
    const authorId = auth.currentUser?.uid;
    const params = { authorId };
    if (reason) params.reason = reason;
    await apiClient.delete(`/forum/threads/${threadId}/posts/${postId}`, { params });
};

export const likePost = async (threadId, postId) => {
    const res = await apiClient.put(`/forum/threads/${threadId}/posts/${postId}/like`);
    return res.data;
};

// MODERATION

export const flagPost = async (threadId, postId, reason) => {
    const authorInfo = await getAuthorInfo();
    const res = await apiClient.post(`/forum/threads/${threadId}/posts/${postId}/flag`, {
        reason: reason || 'No reason provided',
        flaggerUsername: authorInfo.authorName || 'Unknown User'
    });
    return res.data;
};

export const flagThread = async(threadId, reason) => {
    const authorInfo = await getAuthorInfo();
    const res = await apiClient.post(`/forum/threads/${threadId}/flag`,{
        reason: reason || 'No reason provided',
        flaggerUsername: authorInfo.authorName || 'Unknown User'
    });
    return res.data;
};

export const getModerationQueue = async() => {
    // Promise.all lets us fetch both concurrently using our new apiClient
    const [threadsRes, postsRes] = await Promise.all([
        apiClient.get('/forum/moderation/flagged-threads'),
        apiClient.get('/forum/moderation/flagged-posts')
    ]);

    return { threads: threadsRes.data, posts: postsRes.data };
};

export const getThreadReview = async (threadId) => {
    const res = await apiClient.get(`/forum/moderation/threads/${threadId}/review`);
    return res.data;
};

export const getPostReview = async (threadId, postId) => {
    const res = await apiClient.get(`/forum/moderation/threads/${threadId}/posts/${postId}/review`);
    return res.data;
};

export const dismissThreadFlags = async (threadId) => {
    await apiClient.delete(`/forum/moderation/threads/${threadId}/flags`);
};

export const dismissPostFlags = async (threadId, postId) => {
    await apiClient.delete(`/forum/moderation/threads/${threadId}/posts/${postId}/flags`);
};