import { useState, useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../config/firebase";
import { logOut } from "../services/authService";
import Header from "./Header";
import Sidebar from "./Sidebar";

export default function Layout() {
    const [collapsed, setCollapsed] = useState(false);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [user, setUser] = useState(null);
    const [userRole, setUserRole] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            setUser(currentUser);
            setIsLoggedIn(!!currentUser);

            if (currentUser) {
                console.log("User is logged in:", currentUser.email);

                // Get user role from token claims
                try {
                    const tokenResult = await currentUser.getIdTokenResult();
                    const role = tokenResult.claims.role || 'user';
                    setUserRole(role);
                    console.log("User role:", role);
                } catch (error) {
                    console.error("Error fetching user role:", error);
                    setUserRole('user');
                }
            } else {
                console.log("User is logged out");
                setUserRole(null);
            }

            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleLogout = async () => {
        try {
            await logOut();
            setIsLoggedIn(false);
            setUser(null);
            setUserRole(null);
            navigate("/auth");
            console.log("User logged out successfully");
        } catch (error) {
            console.error("Logout error:", error);
        }
    };

    const handleLoginClick = () => {
        navigate("/auth");
    };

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
                    isLoggedIn={isLoggedIn}
                    userRole={userRole}
                    onLoginClick={handleLoginClick}
                    onLogoutClick={handleLogout}
                />

                {/* Main content area - scrollable */}
                <div className="flex-1 overflow-y-auto">
                    <Outlet context={{ user }} />
                </div>
            </div>
        </div>
    );
}
