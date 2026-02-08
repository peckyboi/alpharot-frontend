import { useState, useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../config/firebase";
import { logOut } from "../services/authService";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import ForYouPage from "./ForYouPage";
import LearningPage from "./LearningPage";
import CompletedPage from "./CompletedPage";
import TranslatorPage from "./TranslatorPage";
import AuthPage from "./AuthPage";
import UserProfile from "./UserProfile"

const pages = {
    "For You": ForYouPage,
    Learning: LearningPage,
    Completed: CompletedPage,
    Translator: TranslatorPage,
    "Settings": UserProfile,
};

export default function IndexPage() {
    const [collapsed, setCollapsed] = useState(false);
    const [activeNav, setActiveNav] = useState("For You")
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [showLogin, setShowLogin] = useState(false);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            setIsLoggedIn(!!currentUser);
            setLoading(false);

            if (currentUser) {
                console.log("User is logged in:", currentUser.email);
            } else {
                console.log("User is logged out");
            }
        });

        return () => unsubscribe();
    }, []);

    const handleAuth = (firebaseUser, backendUser) => {
        setUser(firebaseUser);
        setIsLoggedIn(true);
        setShowLogin(false);
        console.log("Authentication successful:", firebaseUser.email, backendUser);
    };

    const handleLogout = async () => {
        try {
            await logOut();
            setIsLoggedIn(false);
            setUser(null);
            setShowLogin(false);
            setActiveNav("For You");
            console.log("User logged out successfully");
        } catch (error) {
            console.error("Logout error:", error);
        }
    };

    const ActivePage = pages[activeNav];

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen bg-dark-bg text-white">
                <p>Loading...</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-screen bg-dark-bg text-white overflow-hidden">
            <Header
                collapsed={collapsed}
                onToggleSidebar={() => setCollapsed(!collapsed)}
            />

            <div className="flex flex-1 overflow-hidden">
                <Sidebar
                    collapsed={collapsed}
                    activeNav={showLogin ? null : activeNav}
                    onNavChange={(nav) => {
                        setActiveNav(nav);
                        setShowLogin(false);
                    }}
                    isLoggedIn={isLoggedIn}
                    onLoginClick={() => setShowLogin(true)}
                    onLogoutClick={handleLogout}
                />

                {showLogin ? (
                    <AuthPage onAuth={handleAuth} />
                ) : (
                    <ActivePage user={user} />
                )}
            </div>
        </div>
    );
}