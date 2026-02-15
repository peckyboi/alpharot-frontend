import { NavLink } from "react-router-dom";
import {
    BookOpen,
    CircleCheckBig,
    Languages,
    LogIn,
    LogOut,
    User,
    Settings,
    Shield,
    House,
} from "lucide-react";
import {useEffect, useState} from "react";
import {getAuth, onAuthStateChanged} from "firebase/auth";
import {getUserProfile} from "../services/userService.js";

const regularNavItems = [
    { label: "Home", icon: House, path: "/home" },
    { label: "Learning", icon: BookOpen, path: "/learning" },
    { label: "Completed", icon: CircleCheckBig, path: "/completed" },
    { label: "Translator", icon: Languages, path: "/translator" },
];

const adminNavItems = [
    { label: "Moderator Administration", icon: Shield, path: "/admin" },
];

export default function Sidebar({
                                    collapsed,
                                    isLoggedIn,
                                    userRole,
                                    onLoginClick,
                                    onLogoutClick,
                                }) {
    const isAdmin = userRole === 'admin';

    // Choose which nav items to show based on role
    const navItems = isAdmin ? adminNavItems : regularNavItems;

    collapsed,
    isLoggedIn,
    onLoginClick,
    onLogoutClick,
}) {
    const [userRole, setUserRole] = useState("USER"); //USER by default

    useEffect(() => {
        const auth = getAuth();
        const unsubscribe = onAuthStateChanged(auth, async(user) =>{
            if(user){
                try{
                    const data = await getUserProfile(user.uid);

                    if(data && data.role){
                        setUserRole(data.role);
                    }
                }catch(err){
                    console.error("Sidebar failed to load user role", err);
                }
            } else{
                setUserRole("USER"); //resets if logged out
            }
        });
        return () => unsubscribe();
    },[]);
    return (
        <aside
            className={`${
                collapsed ? "w-16" : "w-60"
            } flex flex-col bg-dark-sidebar border-r border-dark-border shrink-0 transition-all duration-300 ease-in-out overflow-hidden`}
        >
            <nav className="flex flex-col items-center gap-1 mt-4 px-2 flex-1">
                {/* Navigation Items - Admin or Regular */}
                {navItems.map((item) => (
                    <NavLink
                        key={item.label}
                        to={item.path}
                        className={({ isActive }) =>
                            `flex items-center justify-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors w-full ${
                                isActive
                                    ? "bg-dark-hover text-cyan-accent"
                                    : "text-text-secondary hover:bg-dark-hover hover:text-white"
                            }`
                        }
                        title={collapsed ? item.label : undefined}
                    >
                        <item.icon className="w-5 h-5 shrink-0" />
                        {!collapsed && <span>{item.label}</span>}
                    </NavLink>
                ))}

                {(userRole?.toUpperCase() === 'CONTRIBUTOR' || userRole?.toUpperCase() === 'ADMIN') && (
                    <NavLink
                        to="/contributor"
                        className={({ isActive }) =>
                        `flex items-center justify-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors w-full ${
                            isActive
                                ? "bg-dark-hover text-cyan-accent"
                                : "text-text-secondary hover:bg-dark-hover hover:text-white"
                        }`
                    }
                        title={collapsed ? "Contributor" : undefined}
                        >
                        <User className="w-5 h-5 shrink-0" />
                        {!collapsed && <span>Contribute</span>}
                    </NavLink>
                )}

                {/* Logout Button */}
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

            {/* Settings at Bottom */}
            <div className="px-2 pb-4">
                <NavLink
                    to="/settings"
                    className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors w-full ${
                            collapsed ? "justify-center" : ""
                        } ${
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
