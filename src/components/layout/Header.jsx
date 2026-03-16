import { useState, useEffect } from "react";
import { PanelLeft, PanelRight, Sun, Moon } from "lucide-react";
import AlphaRot from "../../assets/alpharot.png"
import { Text } from "@/components/retroui/Text"
import { Button } from "@/components/retroui/Button"

export default function Header({ collapsed, onToggleSidebar }) {
    const [isDark, setIsDark] = useState(
        () => document.documentElement.classList.contains("dark")
    );

    useEffect(() => {
        document.documentElement.classList.toggle("dark", isDark);
    }, [isDark]);

    return (
        <header className="flex items-center gap-3 px-4 h-14 bg-card border-b border-border shrink-0">
            <img src={AlphaRot} className="w-16 h-12" />
            <Text as="h5" className="font-bold tracking-wide whitespace-nowrap">
                AlphaRot
            </Text>
            <Button
                onClick={onToggleSidebar}
                variant="ghost"
                size="icon"
                className="ml-2"
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
                {!collapsed ? (
                    <PanelLeft className="w-5 h-5" />
                ) : (
                    <PanelRight className="w-5 h-5" />
                )}
            </Button>
            <div className="ml-auto">
                <Button
                    onClick={() => setIsDark((prev) => !prev)}
                    variant="ghost"
                    size="icon"
                    aria-label="Toggle dark mode"
                >
                    {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </Button>
            </div>
        </header>
    );
}
