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
        danger: "bg-red-600 hover:bg-red-700 border-red-800",
        primary: "bg-cyan-accent hover:brightness-110 border-black",
    };

    return (
        <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-xl border-2 border-black bg-background p-6 shadow-shadow">
                <div className="flex justify-between items-start mb-4">
                    <h2 className="text-xl font-bold text-foreground">{title}</h2>
                    <button
                        onClick={onCancel}
                        className="text-muted-foreground hover:text-foreground transition"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <p className="text-muted-foreground mb-6">{message}</p>

                <div className="flex gap-3">
                    <button
                        onClick={onCancel}
                        className="flex-1 px-4 py-2 rounded border-2 border-black bg-background text-foreground hover:bg-muted transition"
                    >
                        {cancelText}
                    </button>
                    <button
                        onClick={onConfirm}
                        className={`flex-1 px-4 py-2 rounded border-2 text-white font-semibold transition ${variantStyles[variant]}`}
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}
