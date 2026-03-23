import { NavLink } from "react-router-dom";
import {
    CircleCheckBig,
    LogIn,
    LogOut,
    Settings,
    House,
    MessageSquare,
    Upload,
    Users,
    Power,
    Video,
    Tags,
    FileCheck,
    ClipboardList,
    Flag,
    BookA
} from "lucide-react";
import { Button } from "@/components/retroui/Button";
import { Tooltip } from "@/components/retroui/Tooltip";

const regularNavItems = [
    { label: "Home", icon: House, path: "/home" },
    { label: "Category Definitions", icon: BookA, path: "/definition"},
    { label: "Completed", icon: CircleCheckBig, path: "/completed" },
    { label: "Forum", icon: MessageSquare, path: "/forum" },
    { label: "Become a Contributor", icon: Upload, path: "/contributor" },
];

const contributorNavItems = [
    { label: "Home", icon: House, path: "/home" },
    { label: "Category Definitions", icon: BookA, path: "/definition"},
    { label: "Completed", icon: CircleCheckBig, path: "/completed" },
    { label: "Forum", icon: MessageSquare, path: "/forum" },
    { label: "My Contributions", icon: Upload, path: "/contributor" },

];

const adminOnlyNavItems = [
    { label: "Video Upload Circuit Breaker", icon: Power, path: "/circuit-breaker" },
    { label: "Quiz Management", icon: ClipboardList, path: "/quiz-management" },
];

const moderatorNavItems = [
    { label: "User Management", icon: Users, path: "/user-management" },
    { label: "Applications", icon: FileCheck, path: "/admin" },
    { label: "Video Review", icon: Video, path: "/video-review" },
    { label: "Tag Management", icon: Tags, path: "/tag-management" },
    { label: "Dictionary Management", icon: Tags, path: "/dictionary-management" },
    { label: "Content Moderation", icon: Flag, path: "/moderation" },
];

const settingsNavItem = { label: "Settings", icon: Settings, path: "/settings" };

export default function Sidebar({
                                    collapsed,
                                    isLoggedIn,
                                    userRole,
                                    onLoginClick,
                                    onLogoutClick,
                                }) {
    const role = userRole?.toLowerCase();
    const isAdmin = role === "admin";
    const isModerator = role === "moderator" || role === "admin";
    const isContributor = role === "contributor";

    let navItems = regularNavItems;
    if (isAdmin) {
        navItems = [...adminOnlyNavItems, ...moderatorNavItems];
    } else if (isModerator) {
        navItems = moderatorNavItems;
    } else if (isContributor) {
        navItems = contributorNavItems;
    }

    const allNavItems = [...navItems, settingsNavItem];

    const renderNavLink = (item) => (
        <NavLink
            to={item.path}
            className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded transition-colors w-full font-head font-medium whitespace-nowrap ${
                    isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-muted"
                }`
            }
        >
            <item.icon className="w-5 h-5 shrink-0" />
            {!collapsed && <span className="text-sm">{item.label}</span>}
        </NavLink>
    );

    return (
        <Tooltip.Provider delayDuration={0}>
            <aside
                className={`${
                    collapsed ? "w-16" : "w-72"
                } flex flex-col bg-background border-r-2 border-black shrink-0 transition-all duration-300 ease-in-out overflow-hidden`}
            >


                {/* Nav Items */}
                <nav className="flex flex-col gap-0.5 p-2 flex-1">
                    {allNavItems.map((item) => {
                        if (!collapsed) {
                            return <div key={item.label}>{renderNavLink(item)}</div>;
                        }
                        return (
                            <Tooltip key={item.label}>
                                <Tooltip.Trigger asChild>
                                    <span className="block">{renderNavLink(item)}</span>
                                </Tooltip.Trigger>
                                <Tooltip.Content side="right">{item.label}</Tooltip.Content>
                            </Tooltip>
                        );
                    })}
                </nav>

                {/* Login / Logout */}
                <div className="p-3 border-t-2 border-black shrink-0">
                    {isLoggedIn ? (
                        <Button
                            onClick={onLogoutClick}
                            variant="outline"
                            size={collapsed ? "icon" : "md"}
                            className={`border-2 border-black ${collapsed ? "w-10 h-10 justify-center" : "w-full"}`}
                        >
                            <LogOut className="w-4 h-4 shrink-0" />
                            {!collapsed && <span className="ml-2">Logout</span>}
                        </Button>
                    ) : (
                        <Button
                            onClick={onLoginClick}
                            variant="default"
                            size={collapsed ? "icon" : "md"}
                            className={`border-2 border-black ${collapsed ? "w-10 h-10 justify-center" : "w-full"}`}
                        >
                            <LogIn className="w-4 h-4 shrink-0" />
                            {!collapsed && <span className="ml-2">Login</span>}
                        </Button>
                    )}
                </div>
            </aside>
        </Tooltip.Provider>
    );
}
