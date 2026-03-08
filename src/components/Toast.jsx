import { useEffect, useState } from "react";
import { CheckCircle, XCircle, Info, X } from "lucide-react";

let toastId = 0;
const toastListeners = new Set();

export function showToast(message, type = "info", duration = 3000) {
    const toast = {
        id: toastId++,
        message,
        type,
        duration,
    };

    toastListeners.forEach(listener => listener(toast));
}

export default function ToastContainer() {
    const [toasts, setToasts] = useState([]);

    useEffect(() => {
        const addToast = (toast) => {
            setToasts(prev => [...prev, toast]);

            if (toast.duration > 0) {
                setTimeout(() => {
                    setToasts(prev => prev.filter(t => t.id !== toast.id));
                }, toast.duration);
            }
        };

        toastListeners.add(addToast);
        return () => toastListeners.delete(addToast);
    }, []);

    const removeToast = (id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    };

    return (
        <div className="fixed top-4 right-4 z-[200] flex flex-col gap-2">
            {toasts.map((toast) => (
                <Toast key={toast.id} {...toast} onClose={() => removeToast(toast.id)} />
            ))}
        </div>
    );
}

function Toast({ message, type, onClose }) {
    const styles = {
        success: {
            bg: "bg-green-900/90",
            border: "border-green-500",
            icon: <CheckCircle className="w-5 h-5 text-green-400" />,
        },
        error: {
            bg: "bg-red-900/90",
            border: "border-red-500",
            icon: <XCircle className="w-5 h-5 text-red-400" />,
        },
        info: {
            bg: "bg-cyan-900/90",
            border: "border-cyan-500",
            icon: <Info className="w-5 h-5 text-cyan-400" />,
        },
    };

    const style = styles[type] || styles.info;

    return (
        <div
            className={`${style.bg} ${style.border} border text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 min-w-[300px] max-w-md`}
        >
            {style.icon}
            <p className="flex-1 text-sm font-medium">{message}</p>
            <button
                onClick={onClose}
                className="text-white/70 hover:text-white transition"
            >
                <X className="w-4 h-4" />
            </button>
        </div>
    );
}
