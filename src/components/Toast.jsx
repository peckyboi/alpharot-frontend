import { useCallback, useEffect, useState } from "react";
import { CheckCircle, X, XCircle } from "lucide-react";

let toastIdCounter = 0; //unique id for each toast as multiple toasts can exist
const toastListeners = new Set();
const EXIT_DURATION_MS = 450;

export function showToast(message, type = "success", duration = 3000) {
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

//actual toast container
export default function ToastContainer() {
    const [toasts, setToasts] = useState([]);

    const removeToast = useCallback((id) => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, []);

    const startToastExit = useCallback((id) => {
        setToasts((prev) =>
            prev.map((toast) => (
                toast.id === id ? { ...toast, exiting: true } : toast
            ))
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
        <div className="fixed top-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
            {toasts.map((toast) => (
                <div
                    key={toast.id}
                    className={`pointer-events-auto flex items-center gap-3 px-5 py-3.5 rounded-lg shadow-xl border text-sm font-medium transition-all duration-500 ease-out will-change-transform ${
                        toast.type === "error"
                            ? "bg-red-900/80 border-red-700 text-red-200"
                            : "bg-green-900/80 border-green-700 text-green-200"
                    } ${toast.exiting ? "opacity-0 translate-y-2 scale-95" : "opacity-100 translate-y-0 scale-100"}`}
                >
                    {toast.type === "error" ? (
                        <XCircle className="w-4 h-4 shrink-0" />
                    ) : (
                        <CheckCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{toast.message}</span>
                    <button
                        type="button"
                        onClick={() => startToastExit(toast.id)}
                        className="ml-1 opacity-80 hover:opacity-100 transition"
                        aria-label="Dismiss notification"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            ))}
        </div>
    );
}
