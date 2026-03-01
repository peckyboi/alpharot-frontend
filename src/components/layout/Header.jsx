import { Settings, PanelLeft, PanelRight } from "lucide-react";
import AlphaRot from "../../assets/alpharot.png"

export default function Header({ collapsed, onToggleSidebar }) {
    return (
        <header className="flex items-center gap-3 px-4 h-14 bg-dark-sidebar border-b border-dark-border shrink-0">
            <img src={AlphaRot} className="w-16 h-12" />
            <span className="text-white font-bold text-lg tracking-wide whitespace-nowrap">
                AlphaRot
            </span>
            <button
                onClick={onToggleSidebar}
                className="ml-2 p-1.5 rounded-md text-text-muted hover:text-white hover:bg-dark-hover transition-colors cursor-pointer"
                aria-label={
                    collapsed ? "Expand sidebar" : "Collapse sidebar"
                }
            >
                {!collapsed ? (
                    <PanelLeft className="w-5 h-5" />
                ) : (
                    <PanelRight className="w-5 h-5" />
                )}
            </button>
        </header>
    );
}
