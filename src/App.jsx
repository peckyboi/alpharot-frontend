import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/retroui/Sonner";
import Layout from "./components/layout/Layout";
import ProtectedRoute from "./components/router/ProtectedRoute";
import HomePage from "./pages/HomePage";
import CompletedPage from "./pages/CompletedPage";
import AuthPage from "./pages/AuthPage";
import UserProfile from "./pages/UserProfile";
import AdminPage from './pages/AdminPage';
import ContributorApplicationsPage from './pages/ContributorApplicationsPage';
import AdminRoute from './components/router/AdminRoute';
import Contributor from './pages/Contributor';
import ContributorRoute from './components/router/ContributorRoute';
import ForumPage from './pages/ForumPage';
import CategoryPage from './pages/CategoryPage';
import ThreadPage from './pages/ThreadPage';
import UserManagementPage from './pages/UserManagementPage';
import VideoReviewPage from './pages/VideoReviewPage';
import ModeratorRoute from './components/router/ModeratorRoute';
import UserRoute from './components/router/UserRoute';
import QuizManagementPage from './pages/QuizManagementPage.jsx';
import QuizDetailPage from './pages/QuizDetailPage';
import TagManagementPage from './pages/TagManagementPage';
import ModerationQueue from "./pages/ModerationQueue.jsx";
import ModerationReview from "./pages/ModerationReview.jsx";
import CircuitBreakerPage from './pages/CircuitBreakerPage';
import TestPage from "./pages/test";
import DefinitionPage from "./pages/DefinitionPage.jsx"
import DefinitionDetailPage from "./pages/DefinitionDetailPage.jsx";
import DefinitionSuggestPage from "./pages/DefinitionSuggestPage.jsx";
import DictionaryManagementPage from "@/pages/DictionaryManagement.jsx";

function App() {
    return (
        <>
            <Toaster position="top-right" richColors />
            <Routes>
                <Route path="test" element={<TestPage/>}/>

            <Route path="/" element={<Layout />}>
                <Route index element={<Navigate to="/home" replace />} />
                <Route path="home" element={<UserRoute><HomePage /></UserRoute>} />
                <Route path="completed" element={<ProtectedRoute><UserRoute><CompletedPage /></UserRoute></ProtectedRoute>} />
                <Route path="settings" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
                <Route path="auth" element={<AuthPage />} />
                <Route path="forum" element={<ProtectedRoute><UserRoute><ForumPage /></UserRoute></ProtectedRoute>} />
                <Route path="forum/:categoryId" element={<ProtectedRoute><UserRoute><CategoryPage /></UserRoute></ProtectedRoute>} />
                <Route path="forum/:categoryId/:threadId" element={<ProtectedRoute><UserRoute><ThreadPage /></UserRoute></ProtectedRoute>} />
                <Route path="admin" element={<ProtectedRoute><AdminRoute><AdminPage /></AdminRoute></ProtectedRoute>} />
                <Route path="contributor" element={<ProtectedRoute><UserRoute><ContributorRoute><Contributor /></ContributorRoute></UserRoute></ProtectedRoute>} />
                <Route path="user-management" element={<ProtectedRoute><ModeratorRoute><UserManagementPage /></ModeratorRoute></ProtectedRoute>} />
                <Route path="contributor-applications" element={<ProtectedRoute><ModeratorRoute><ContributorApplicationsPage /></ModeratorRoute></ProtectedRoute>} />
                <Route path="quiz-management" element={<ProtectedRoute><AdminRoute><QuizManagementPage /></AdminRoute></ProtectedRoute>} />
                <Route path="quiz-management/:quizId" element={<ProtectedRoute><AdminRoute><QuizDetailPage /></AdminRoute></ProtectedRoute>} />
                <Route path="video-review" element={<ProtectedRoute><ModeratorRoute><VideoReviewPage /></ModeratorRoute></ProtectedRoute>} />
                <Route path="tag-management" element={<ProtectedRoute><ModeratorRoute><TagManagementPage /></ModeratorRoute></ProtectedRoute>} />
                <Route path="dictionary-management" element={<ProtectedRoute><ModeratorRoute><DictionaryManagementPage /></ModeratorRoute></ProtectedRoute>} />
                <Route path="circuit-breaker" element={<AdminRoute><CircuitBreakerPage /></AdminRoute>} />
                <Route path="moderation" element={<ProtectedRoute><ModeratorRoute><ModerationQueue /></ModeratorRoute></ProtectedRoute>} />
                <Route path="moderation/threads/:threadId/review" element={<ProtectedRoute><ModeratorRoute><ModerationReview /></ModeratorRoute></ProtectedRoute>} />
                <Route path="moderation/threads/:threadId/posts/:postId/review" element={<ProtectedRoute><ModeratorRoute><ModerationReview /></ModeratorRoute></ProtectedRoute>} />
                <Route path="/dictionary" element={<DefinitionPage />} />
                <Route path="/dictionary/:id" element={<DefinitionDetailPage />} />
                <Route
                    path="/dictionary/:id/suggest"
                    element={
                        <ProtectedRoute>
                            <ContributorRoute>
                                <DefinitionSuggestPage />
                            </ContributorRoute>
                        </ProtectedRoute>
                    }
                />
            </Route>
        </Routes>
        </>
    );
}

export default App;
