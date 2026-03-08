import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/layout/Layout";
import ProtectedRoute from "./components/router/ProtectedRoute";
import HomePage from "./pages/HomePage";
import LearningPage from "./pages/LearningPage";
import CompletedPage from "./pages/CompletedPage";
import AuthPage from "./pages/AuthPage";
import UserProfile from "./pages/UserProfile";
import AdminPage from './pages/AdminPage';
import AdminRoute from './components/router/AdminRoute';
import Contributor from './pages/Contributor';
import ContributorRoute from './components/router/ContributorRoute';
import ForumPage from './pages/ForumPage';
import CategoryPage from './pages/CategoryPage';
import ThreadPage from './pages/ThreadPage';
import UserManagementPage from './pages/UserManagementPage';
import VideoReviewPage from './pages/VideoReviewPage';
import ModeratorRoute from './components/router/ModeratorRoute';
import QuizManagementPage from './pages/QuizManagementPage.jsx';
import QuizDetailPage from './pages/QuizDetailPage';
import TagManagementPage from './pages/TagManagementPage';
import ModerationQueue from "./pages/ModerationQueue.jsx";
import ModerationReview from "./pages/ModerationReview.jsx";
import CircuitBreakerPage from './pages/CircuitBreakerPage';
import ContributorApplicationsPage from './pages/ContributorApplicationsPage';
import ToastContainer from './components/Toast';

function App() {
    return (
        <>
            <Routes>
                <Route path="/" element={<Layout />}>
                    <Route index element={<Navigate to="/home" replace />} />
                    <Route path="home" element={<HomePage />} />
                    <Route path="learning" element={<ProtectedRoute><LearningPage /></ProtectedRoute>} />
                    <Route path="completed" element={<ProtectedRoute><CompletedPage /></ProtectedRoute>} />
                    <Route path="settings" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
                    <Route path="auth" element={<AuthPage />} />
                    <Route path="admin" element={<AdminRoute><AdminPage /></AdminRoute>} />
                    <Route path="contributor" element={<ContributorRoute><Contributor /></ContributorRoute>} />
                    <Route path="forum" element={<ProtectedRoute><ForumPage /></ProtectedRoute>} />
                    <Route path="forum/:categoryId" element={<ProtectedRoute><CategoryPage /></ProtectedRoute>} />
                    <Route path="forum/:categoryId/:threadId" element={<ProtectedRoute><ThreadPage /></ProtectedRoute>} />
                    <Route path="admin" element={<ProtectedRoute><AdminRoute><AdminPage /></AdminRoute></ProtectedRoute>} />
                    <Route path="contributor" element={<ProtectedRoute><ContributorRoute><Contributor /></ContributorRoute></ProtectedRoute>} />
                    <Route path="user-management" element={<ProtectedRoute><ModeratorRoute><UserManagementPage /></ModeratorRoute></ProtectedRoute>} />
                    <Route path="contributor-applications" element={<ProtectedRoute><ModeratorRoute><ContributorApplicationsPage /></ModeratorRoute></ProtectedRoute>} />
                    <Route path="quiz-management" element={<ProtectedRoute><AdminRoute><QuizManagementPage /></AdminRoute></ProtectedRoute>} />
                    <Route path="quiz-management/:quizId" element={<ProtectedRoute><AdminRoute><QuizDetailPage /></AdminRoute></ProtectedRoute>} />
                    <Route path="video-review" element={<ProtectedRoute><ModeratorRoute><VideoReviewPage /></ModeratorRoute></ProtectedRoute>} />
                    <Route path="tag-management" element={<ProtectedRoute><ModeratorRoute><TagManagementPage /></ModeratorRoute></ProtectedRoute>} />
                    <Route path="circuit-breaker" element={<AdminRoute><CircuitBreakerPage /></AdminRoute>} />
                    <Route path="moderation" element={<ProtectedRoute><ModeratorRoute><ModerationQueue /></ModeratorRoute></ProtectedRoute>} />
                    <Route path="moderation/review/:threadId" element={<ProtectedRoute><ModeratorRoute><ModerationReview /></ModeratorRoute></ProtectedRoute>} />
                    <Route path="moderation/threads/:threadId/posts/:postId/review" element={<ProtectedRoute><ModeratorRoute><ModerationReview /></ModeratorRoute></ProtectedRoute>} />
                </Route>
            </Routes>
            <ToastContainer />
        </>
    );
}

export default App;

