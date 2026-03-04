import axios from 'axios';
import {auth} from '../config/firebase';
import {getUserProfile} from "./userService.js";

const API_BASE = import.meta.env.VITE_API_URL;

//set up axios connection
const apiClient = axios.create({
    baseURL: API_BASE,
    headers: {
        "Content-Type": 'application/json',
    }
})

// interceptor
apiClient.interceptors.request.use(async (config) => {
    if(auth.currentUser){
        const token = await auth.currentUser.getIdToken();
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error)=> Promise.reject(error));

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        if(status === 401 || status === 403){
            throw new Error(`Not authorized (${status}). Please log out and log back in`);
        }
        const message = error.response?.data || error.message || `Request failed (${status})`
        throw new Error(typeof message === 'string' ? message: JSON.stringify(message));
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

// comment endpoints
export const getVideoComments = async (videoId) => {
    const res = await apiClient.get(`/videos/${videoId}/comments`);
    return res.data;
};

//for video commenting
export const addVideoComment = async (
    videoId,
    { content, replyToCommentId = null, replyToUsername = null, replyToContent = null }
) => {
    const { authorId, authorName, authorAvatarUrl } = await getAuthorInfo();
    const body = {
        content,
        authorId,
        authorName,
        authorAvatarUrl,
        replyToCommentId,
        replyToUsername,
        replyToContent
    };

    const res = await apiClient.post(`/videos/${videoId}/comments`, body);
    const commentId = typeof res.data === 'string' ? res.data.replace(/^"|"$/g, '') : res.data;

    return {
        id: commentId,
        commentId,
        content,
        authorId,
        authorName,
        authorAvatarUrl,
        createdAt: new Date().toISOString(),
        likeCount: 0,
        isLiked: false,
        replyToCommentId,
        replyToUsername,
        replyToContent
    };
};

export const editVideoComment = async (videoId, commentId, { content }) => {
    const authorId = auth.currentUser?.uid;
    const res = await apiClient.put(`/videos/${videoId}/comments/${commentId}`,
        { content },
        { params: { authorId } }
    );
    return res.data;
};

export const deleteVideoComment = async (videoId, commentId) => {
    const authorId = auth.currentUser?.uid;
    await apiClient.delete(`/videos/${videoId}/comments/${commentId}`, {
        params: { authorId }
    });
};

export const likeVideoComment = async (videoId, commentId) => {
    const res = await apiClient.put(`/videos/${videoId}/comments/${commentId}/like`);
    return res.data;
};

// moderation endpoints

export const flagVideoComment = async (videoId, commentId, reason) => {
    const authorInfo = await getAuthorInfo();
    const res = await apiClient.post(`/videos/${videoId}/comments/${commentId}/flag`, {
        reason: reason || 'No reason provided',
        flaggerUsername: authorInfo.authorName || 'Unknown User'
    });
    return res.data;
};

export const getFlaggedComments = async () => {
    const res = await apiClient.get('/videos/moderation/flagged-comments');
    return res.data;
};

export const getCommentFlags = async (videoId, commentId) => {
    const res = await apiClient.get(`/videos/moderation/videos/${videoId}/comments/${commentId}/flags`);
    return res.data;
};

export const dismissCommentFlags = async (videoId, commentId) => {
    await apiClient.delete(`/videos/moderation/videos/${videoId}/comments/${commentId}/flags`);
};