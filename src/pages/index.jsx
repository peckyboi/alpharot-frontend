import { useState } from "react";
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
    UserProfile: UserProfile,
};

export default function IndexPage() {
    const [collapsed, setCollapsed] = useState(false);
    const [activeNav, setActiveNav] = useState("UserProfile")
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [showLogin, setShowLogin] = useState(false);

    const ActivePage = pages[activeNav];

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
                    onLogoutClick={() => {
                        setIsLoggedIn(false);
                        setShowLogin(false);
                    }}
                />

                {showLogin ? (
                    <AuthPage
                        onAuth={() => {
                            setIsLoggedIn(true);
                            setShowLogin(false);
                        }}
                    />
                ) : (
                    <ActivePage />
                )}
            </div>
        </div>
    );
}
