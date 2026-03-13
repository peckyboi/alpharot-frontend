import { Settings, PanelLeft, PanelRight } from "lucide-react";
import AlphaRot from "../../assets/alpharot.png"
import { Text } from "@/components/retroui/Text"
import { Button } from "@/components/retroui/Button"

export default function Header({ collapsed, onToggleSidebar }) {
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
        </header>
    );
}
