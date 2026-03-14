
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
import { Button } from "@/components/retroui/Button";
import { Text } from "@/components/retroui/Text";
import { Tooltip } from "@/components/retroui/Tooltip";

const regularNavItems = [
    { label: "Home", icon: House, path: "/home" },
    { label: "Completed", icon: CircleCheckBig, path: "/completed" },
    { label: "Forum", icon: MessageSquare, path: "/forum" },
    { label: "Become a Contributor", icon: Upload, path: "/contributor" },
];

const contributorNavItems = [
    { label: "Home", icon: House, path: "/home" },
    { label: "Completed", icon: CircleCheckBig, path: "/completed" },
    { label: "Forum", icon: MessageSquare, path: "/forum" },
    { label: "My Contributions", icon: Upload, path: "/contributor" },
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
    { label: "Content Moderation", icon: Flag, path: "/moderation" },
];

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

    return (
        <Tooltip.Provider delayDuration={0}>
            <aside
                className={`${
                    collapsed ? "w-16" : "w-60"
                } flex flex-col bg-card border-r border-border shrink-0 transition-all duration-300 ease-in-out overflow-hidden`}
            >
                <nav className="flex flex-col gap-1 mt-4 pl-4 pr-2 flex-1">
                    {navItems.map((item) => {
                        const link = (
                            <NavLink
                                to={item.path}
                                className={({ isActive }) =>
                                    `flex items-center gap-3 px-3 py-2.5 rounded-base text-sm font-medium whitespace-nowrap transition-colors w-full ${
                                        isActive
                                            ? "bg-primary text-primary-foreground"
                                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                    }`
                                }
                            >
                                <item.icon className="w-5 h-5 shrink-0" />
                                {!collapsed && (
                                    <Text as="p" className="text-sm font-medium">
                                        {item.label}
                                    </Text>
                                )}
                            </NavLink>
                        );

                        if (!collapsed) return <div key={item.label}>{link}</div>;

                        return (
                            <Tooltip key={item.label}>
                                <Tooltip.Trigger asChild>
                                    <span className="block">{link}</span>
                                </Tooltip.Trigger>
                                <Tooltip.Content side="right">{item.label}</Tooltip.Content>
                            </Tooltip>
                        );
                    })}

                    {isLoggedIn ? (
                        <Button
                            onClick={onLogoutClick}
                            variant="default"
                            size={collapsed ? "icon" : "md"}
                            className={`mt-6 ${collapsed ? "w-10 h-10 justify-center" : "w-fit"}`}
                        >
                            <LogOut className="w-4 h-4 shrink-0" />
                            {!collapsed && <span className="ml-2">Logout</span>}
                        </Button>
                    ) : (
                        <Button
                            onClick={onLoginClick}
                            variant="default"
                            size={collapsed ? "icon" : "md"}
                            className={`mt-6 ${collapsed ? "w-10 h-10 justify-center" : "w-fit"}`}
                        >
                            <LogIn className="w-4 h-4 shrink-0" />
                            {!collapsed && <span className="ml-2">Login</span>}
                        </Button>
                    )}
                </nav>

                <div className="pl-4 pr-2 pb-4">
                    {(() => {
                        const link = (
                            <NavLink
                                to="/settings"
                                className={({ isActive }) =>
                                    `flex items-center gap-3 px-3 py-2.5 rounded-base text-sm font-medium transition-colors w-full ${
                                        isActive
                                            ? "bg-primary text-primary-foreground"
                                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                    }`
                                }
                            >
                                <Settings className="w-5 h-5 shrink-0" />
                                {!collapsed && (
                                    <Text as="p" className="text-sm font-medium">
                                        Settings
                                    </Text>
                                )}
                            </NavLink>
                        );

                        if (!collapsed) return link;

                        return (
                            <Tooltip>
                                <Tooltip.Trigger asChild>
                                    <span className="block">{link}</span>
                                </Tooltip.Trigger>
                                <Tooltip.Content side="right">Settings</Tooltip.Content>
                            </Tooltip>
                        );
                    })()}
                </div>
            </aside>
        </Tooltip.Provider>
    );
}
