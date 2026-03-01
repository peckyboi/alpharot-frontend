import { NavLink } from "react-router-dom";
import {
    CircleCheckBig,
    LogIn,
    LogOut,
    Settings,
    Shield,
    House,
    MessageSquare,
    Upload,
    Users,
    Power,
    Video,
    Tags,
    FileCheck,
    ClipboardList,
    Flag
} from "lucide-react";

const regularNavItems = [
    { label: "Home", icon: House, path: "/home" },
    { label: "Completed", icon: CircleCheckBig, path: "/completed" },
    { label: "Forum", icon: MessageSquare, path: "/forum" },
    { label: "Contributor", icon: Upload, path: "/contributor" },
];

const adminOnlyNavItems = [
    { label: "Moderator Administration", icon: Shield, path: "/admin" },
    { label: "Video Upload Circuit Breaker", icon: Power, path: "/circuit-breaker" },
    { label: "Quiz Management", icon: ClipboardList, path: "/quiz-management" },
];

const moderatorNavItems = [
    { label: "User Management", icon: Users, path: "/user-management" },
    { label: "Contributor Applications", icon: FileCheck, path: "/contributor-applications" },
    { label: "Video Review", icon: Video, path: "/video-review" },
    { label: "Tag Management", icon: Tags, path: "/tag-management" },
    { label: "Forum Moderation", icon: Flag, path: "/moderation" },
];

export default function Sidebar({
                                    collapsed,
                                    isLoggedIn,
                                    userRole,
                                    onLoginClick,
                                    onLogoutClick,
                                }) {
    const isAdmin = userRole === "admin";
    const isModerator = userRole === "moderator" || userRole === "admin";

    // Choose which nav items to show based on role
    let navItems = regularNavItems;
    if (isAdmin) {
        // Admins see: Moderator Administration + User Management
        navItems = [...adminOnlyNavItems, ...moderatorNavItems];
    } else if (isModerator) {
        // Moderators see: User Management only
        navItems = moderatorNavItems;
    }

    return (
        <aside
            className={`${
                collapsed ? "w-16" : "w-60"
            } flex flex-col bg-dark-sidebar border-r border-dark-border shrink-0 transition-all duration-300 ease-in-out overflow-hidden`}
        >
            <nav className="flex flex-col gap-1 mt-4 pl-4 pr-2 flex-1">
                {navItems.map((item) => (
                    <NavLink
                        key={item.label}
                        to={item.path}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors w-full ${
                                isActive
                                    ? "bg-dark-hover text-cyan-accent"
                                    : "text-text-secondary hover:bg-dark-hover hover:text-white"
                            }`
                        }
                        title={collapsed ? item.label : undefined}
                    >
                        <item.icon className="w-5 h-5 shrink-0" />
                        {!collapsed && (
                            <span className="whitespace-pre-line text-center">
                                {item.label}
                            </span>
                        )}
                    </NavLink>
                ))}

                {/* Logout Button */}
                {isLoggedIn ? (
                    <button
                        onClick={onLogoutClick}
                        className={`flex items-center gap-2 mt-6 rounded-full text-sm font-bold bg-cyan-accent text-dark-bg hover:brightness-110 transition-all cursor-pointer ${
                            collapsed
                                ? "w-10 h-10 p-0 justify-center"
                                : "px-6 py-2 w-fit"
                        }`}
                    >
                        <LogOut className="w-4 h-4 shrink-0" />
                        {!collapsed && <span>Logout</span>}
                    </button>
                ) : (
                    <button
                        onClick={onLoginClick}
                        className={`flex items-center gap-2 mt-6 rounded-full text-sm font-bold bg-cyan-accent text-dark-bg hover:brightness-110 transition-all cursor-pointer ${
                            collapsed
                                ? "w-10 h-10 p-0 justify-center"
                                : "px-6 py-2 w-fit"
                        }`}
                    >
                        <LogIn className="w-4 h-4 shrink-0" />
                        {!collapsed && <span>Login</span>}
                    </button>
                )}
            </nav>

            <div className="pl-4 pr-2 pb-4">
                <NavLink
                    to="/settings"
                    className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors w-full ${
                            isActive
                                ? "bg-dark-hover text-cyan-accent"
                                : "text-text-secondary hover:bg-dark-hover hover:text-white"
                        }`
                    }
                    title={collapsed ? "Settings" : undefined}
                >
                    <Settings className="w-5 h-5 shrink-0" />
                    {!collapsed && <span>Settings</span>}
                </NavLink>
            </div>
        </aside>
    );
}
