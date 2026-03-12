import { useCallback, useEffect, useState } from "react";
import { CheckCircle, XCircle, Info, X } from "lucide-react";

let toastIdCounter = 0;
const toastListeners = new Set();
const EXIT_DURATION_MS = 450;

export function showToast(message, type = "info", duration = 3000) {
    if (!message) return;
    const toast = {
        id: ++toastIdCounter,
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
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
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
                        bg: "bg-green-900/80",
                        border: "border-green-700",
                        text: "text-green-200",
                        icon: <CheckCircle className="w-4 h-4 shrink-0" />,
                    },
                    error: {
                        bg: "bg-red-900/80",
                        border: "border-red-700",
                        text: "text-red-200",
                        icon: <XCircle className="w-4 h-4 shrink-0" />,
                    },
                    info: {
                        bg: "bg-cyan-900/80",
                        border: "border-cyan-700",
                        text: "text-cyan-200",
                        icon: <Info className="w-4 h-4 shrink-0" />,
                    },
                };

                const style = styles[toast.type] || styles.info;

                return (
                    <div
                        key={toast.id}
                        className={`pointer-events-auto flex items-center gap-3 px-5 py-3.5 rounded-lg shadow-xl border text-sm font-medium transition-all duration-500 ease-out will-change-transform min-w-[300px] max-w-md ${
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