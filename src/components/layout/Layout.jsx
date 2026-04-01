import { useState, useEffect } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../config/firebase";
import { logOut } from "../../services/authService";
import { toast } from "sonner";
import Header from "./Header";
import Sidebar from "./Sidebar";
import ToastContainer from "../Toast";

export default function Layout() {
    const [collapsed, setCollapsed] = useState(false);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [user, setUser] = useState(null);
    const [userRole, setUserRole] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                const EMAIL_VERIFICATION_CUTOFF = new Date("2026-02-25T00:00:00Z").getTime();
                const isEmailProvider = currentUser.providerData.some(p => p.providerId === 'password');
                const createdAt = new Date(currentUser.metadata.creationTime).getTime();
                const needsVerification = isEmailProvider && !currentUser.emailVerified && createdAt >= EMAIL_VERIFICATION_CUTOFF;
                if (needsVerification) {
                    setUser(null);
                    setIsLoggedIn(false);
                    setUserRole(null);
                    setLoading(false);
                    return;
                }

                try {
                    // Verify with backend (includes ban check)
                    const idToken = await currentUser.getIdToken();
                    const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/verify`, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({ idToken }),
                    });

                    const data = await response.json();

                    // Check if user is banned
                    if (response.status === 403 && data.message === "BANNED") {
                        console.warn("Banned user detected, signing out:", data.banReason);
                        await logOut();
                        setUser(null);
                        setIsLoggedIn(false);
                        setUserRole(null);
                        setLoading(false);
                        // Store ban reason in sessionStorage to show on login page
                        sessionStorage.setItem("banReason", data.banReason || "No reason provided");
                        navigate("/auth");
                        return;
                    }

                    if (!response.ok) {
                        console.error("Backend verification failed");
                        await logOut();
                        setUser(null);
                        setIsLoggedIn(false);
                        setUserRole(null);
                        setLoading(false);
                        return;
                    }

                    // User is verified and not banned
                    setUser(currentUser);
                    setIsLoggedIn(true);

                    // Get user role from token claims
                    const tokenResult = await currentUser.getIdTokenResult();
                    const role = tokenResult.claims.role || 'user';
                    setUserRole(role);

                    // Redirect for admin/mod
                    if (location.pathname === '/' || location.pathname === '/home') {
                        if (role === 'admin') navigate('/admin', { replace: true });
                        else if (role === 'moderator') navigate('/user-management', { replace: true });
                    }

                } catch (error) {
                    console.error("Error verifying user:", error);
                    await logOut();
                    setUser(null);
                    setIsLoggedIn(false);
                    setUserRole(null);
                }
            } else {
                // console.log("User is logged out");
                setUser(null);
                setIsLoggedIn(false);
                setUserRole(null);
            }

            setLoading(false);
        });

        return () => unsubscribe();
    }, [navigate]);

    const handleLogout = async () => {
        try {
            await logOut();
            setIsLoggedIn(false);
            setUser(null);
            setUserRole(null);
            toast.success("Logged out successfully");
            navigate("/auth");
        } catch (error) {
            console.error("Logout error:", error);
        }
    };

    const handleLoginClick = () => {
        navigate("/auth");
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen bg-background text-foreground">
                <p>Loading...</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-screen bg-background text-foreground overflow-hidden">
            <ToastContainer />
            <Header
                collapsed={collapsed}
                onToggleSidebar={() => setCollapsed(!collapsed)}
            />

            <div className="flex flex-1 overflow-hidden">
                <Sidebar
                    collapsed={collapsed}
                    onToggleCollapsed={() => setCollapsed(!collapsed)}
                    isLoggedIn={isLoggedIn}
                    user={user}
                    userRole={userRole}
                    onLoginClick={handleLoginClick}
                    onLogoutClick={handleLogout}
                />

                {/* Main content area - scrollable */}
                <div className="flex-1 overflow-y-auto overflow-x-hidden">
                    <Outlet context={{ user, userRole, roleLoading: !!user && userRole === null }} />
                </div>
            </div>
        </div>
    );
}
