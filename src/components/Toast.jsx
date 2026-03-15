import { useCallback, useEffect, useState } from "react";
import { CheckCircle, XCircle, Info, X } from "lucide-react";

let toastIdCounter = 0;
const toastListeners = new Set();
const activeToastKeys = new Set();
const EXIT_DURATION_MS = 450;

export function showToast(message, type = "info", duration = 3000, key = null) {
    if (!message) return;
    if (key && activeToastKeys.has(key)) return;
    if (key) activeToastKeys.add(key);
    const toast = {
        id: ++toastIdCounter,
        key,
        message,
        type,
        duration,
    };
    toastListeners.forEach((listener) => listener(toast));
}

function subscribeToToasts(listener) {
    toastListeners.add(listener);
    return () => {
        toastListeners.delete(listener);
    };
}

export default function ToastContainer() {
    const [toasts, setToasts] = useState([]);

    const removeToast = useCallback((id) => {
        setToasts((prev) => {
            const toast = prev.find((t) => t.id === id);
            if (toast?.key) activeToastKeys.delete(toast.key);
            return prev.filter((t) => t.id !== id);
        });
    }, []);

    const startToastExit = useCallback((id) => {
        setToasts((prev) =>
            prev.map((toast) =>
                toast.id === id ? { ...toast, exiting: true } : toast
            )
        );

        window.setTimeout(() => {
            removeToast(id);
        }, EXIT_DURATION_MS);
    }, [removeToast]);

    useEffect(() => {
        return subscribeToToasts((toast) => {
            setToasts((prev) => [...prev, { ...toast, exiting: false }]);

            if (toast.duration > 0) {
                window.setTimeout(() => {
                    startToastExit(toast.id);
                }, toast.duration);
            }
        });
    }, [startToastExit]);

    if (toasts.length === 0) return null;

    return (
        <div className="fixed top-4 right-4 z-[200] flex flex-col gap-2 pointer-events-none">
            {toasts.map((toast) => {
                const styles = {
                    success: {
                        bg: "bg-green-600",
                        border: "border-green-900",
                        text: "text-white",
                        icon: <CheckCircle className="w-4 h-4 shrink-0" />,
                    },
                    error: {
                        bg: "bg-red-600",
                        border: "border-red-900",
                        text: "text-white",
                        icon: <XCircle className="w-4 h-4 shrink-0" />,
                    },
                    info: {
                        bg: "bg-primary",
                        border: "border-foreground",
                        text: "text-primary-foreground",
                        icon: <Info className="w-4 h-4 shrink-0" />,
                    },
                };

                const style = styles[toast.type] || styles.info;

                return (
                    <div
                        key={toast.id}
                        className={`pointer-events-auto flex items-center gap-3 px-5 py-3.5 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] border-2 text-sm font-medium transition-all duration-500 ease-out will-change-transform min-w-75 max-w-md ${
                            style.bg
                        } ${style.border} ${style.text} ${
                            toast.exiting
                                ? "opacity-0 translate-y-2 scale-95"
                                : "opacity-100 translate-y-0 scale-100"
                        }`}
                    >
                        {style.icon}
                        <span className="flex-1">{toast.message}</span>
                        <button
                            type="button"
                            onClick={() => startToastExit(toast.id)}
                            className="opacity-80 hover:opacity-100 transition"
                            aria-label="Dismiss notification"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                );
            })}
        </div>
    );
}