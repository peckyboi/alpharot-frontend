import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import HomePage from "./pages/HomePage";
import LearningPage from "./pages/LearningPage";
import CompletedPage from "./pages/CompletedPage";
import TranslatorPage from "./pages/TranslatorPage";
import AuthPage from "./pages/AuthPage";
import UserProfile from "./pages/UserProfile";
import AdminPage from './pages/AdminPage';
import AdminRoute from './components/AdminRoute';
import Contributor from './pages/Contributor';
import ContributorRoute from './components/ContributorRoute';
import UserManagementPage from './pages/UserManagementPage';
import ModeratorRoute from './components/ModeratorRoute';

function App() {
    return (
        <Routes>
            <Route path="/" element={<Layout />}>
                <Route index element={<Navigate to="/home" replace />} />
                <Route path="home" element={<HomePage />} />
                <Route path="learning" element={<ProtectedRoute><LearningPage /></ProtectedRoute>} />
                <Route path="completed" element={<ProtectedRoute><CompletedPage /></ProtectedRoute>} />
                <Route path="translator" element={<ProtectedRoute><TranslatorPage /></ProtectedRoute>} />
                <Route path="settings" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
                <Route path="auth" element={<AuthPage />} />
                <Route path="admin" element={<ProtectedRoute><AdminRoute><AdminPage /></AdminRoute></ProtectedRoute>} />
                <Route path="contributor" element={<ProtectedRoute><ContributorRoute><Contributor /></ContributorRoute></ProtectedRoute>} />
                <Route path="user-management" element={<ProtectedRoute><ModeratorRoute><UserManagementPage /></ModeratorRoute></ProtectedRoute>} />
            </Route>
        </Routes>
    );
}

export default App;

