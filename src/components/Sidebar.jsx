import {
    BookOpen,
    CircleCheckBig,
    Languages,
    LogIn,
    LogOut,
    User,
    Settings,
} from "lucide-react";

const navItems = [
    { label: "For You", icon: User },
    { label: "Learning", icon: BookOpen },
    { label: "Completed", icon: CircleCheckBig },
    { label: "Translator", icon: Languages },
];

export default function Sidebar({
    collapsed,
    activeNav,
    onNavChange,
    isLoggedIn,
    onLoginClick,
    onLogoutClick,
}) {
    return (
        <aside
            className={`${
                collapsed ? "w-16" : "w-60"
            } flex flex-col bg-dark-sidebar border-r border-dark-border shrink-0 transition-all duration-300 ease-in-out overflow-hidden`}
        >
            <nav className="flex flex-col items-center gap-1 mt-4 px-2 flex-1">
                {navItems.map((item) => (
                    <button
                        key={item.label}
                        onClick={() => onNavChange(item.label)}
                        className={`flex items-center justify-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer w-full ${
                            activeNav === item.label
                                ? "bg-dark-hover text-cyan-accent"
                                : "text-text-secondary hover:bg-dark-hover hover:text-white"
                        }`}
                        title={collapsed ? item.label : undefined}
                    >
                        <item.icon className="w-5 h-5 shrink-0" />
                        {!collapsed && <span>{item.label}</span>}
                    </button>
                ))}

                {isLoggedIn ? (
                    <button
                        onClick={onLogoutClick}
                        className={`flex items-center justify-center gap-2 mt-6 rounded-full text-sm font-bold bg-cyan-accent text-dark-bg hover:brightness-110 transition-all cursor-pointer ${
                            collapsed ? "w-10 h-10 p-0" : "px-6 py-2"
                        }`}
                    >
                        <LogOut className="w-4 h-4 shrink-0" />
                        {!collapsed && <span>Logout</span>}
                    </button>
                ) : (
                    <button
                        onClick={onLoginClick}
                        className={`flex items-center justify-center gap-2 mt-6 rounded-full text-sm font-bold bg-cyan-accent text-dark-bg hover:brightness-110 transition-all cursor-pointer ${
                            collapsed ? "w-10 h-10 p-0" : "px-6 py-2"
                        }`}
                    >
                        <LogIn className="w-4 h-4 shrink-0" />
                        {!collapsed && <span>Login</span>}
                    </button>
                )}
            </nav>

            <div className="px-2 pb-4">
                <button
                    onClick={() => onNavChange("Settings")}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer w-full ${
                        collapsed ? "justify-center" : ""
                    } ${
                        activeNav === "Settings" 
                            ? "bg-dark-hover text-cyan-accent"
                            : "text-text-secondary hover:bg-dark-hover hover:text-white"
                    }`}
                    title={collapsed ? "Settings" : undefined}
                >
                    <Settings className="w-5 h-5 shrink-0" />
                    {!collapsed && <span>Settings</span>}
                </button>
            </div>
        </aside>
    );
}
