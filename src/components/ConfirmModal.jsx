import { X } from "lucide-react";

export default function ConfirmModal({
                                         isOpen,
                                         title,
                                         message,
                                         onConfirm,
                                         onCancel,
                                         confirmText = "Confirm",
                                         cancelText = "Cancel",
                                         variant = "danger", // danger | primary
                                     }) {
    if (!isOpen) return null;

    const variantStyles = {
        danger: "bg-red-600 hover:bg-red-700",
        primary: "bg-cyan-accent hover:brightness-110",
    };

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
            <div className="bg-dark-sidebar border border-dark-border rounded-lg p-6 w-full max-w-md">
                <div className="flex justify-between items-start mb-4">
                    <h2 className="text-xl font-bold text-white">{title}</h2>
                    <button
                        onClick={onCancel}
                        className="text-text-secondary hover:text-white transition"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <p className="text-text-secondary mb-6">{message}</p>

                <div className="flex gap-3">
                    <button
                        onClick={onCancel}
                        className="flex-1 px-4 py-2 bg-dark-bg border border-dark-border text-white rounded hover:bg-dark-hover transition"
                    >
                        {cancelText}
                    </button>
                    <button
                        onClick={onConfirm}
                        className={`flex-1 px-4 py-2 ${variantStyles[variant]} text-white rounded font-semibold transition`}
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}
