import { useState } from "react";
import { Flag } from "lucide-react";
import { Popover } from "@/components/retroui/Popover";
import { Button } from "@/components/retroui/Button";
import { Text } from "@/components/retroui/Text";

export default function FlagModal({ contentId, isFlagged = false, disabled = false, onBeforeOpen, onSubmit }) {
    const [open, setOpen] = useState(false);
    const [reason, setReason] = useState("");
    const [comment, setComment] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const handleOpenChange = (newOpen) => {
        if (disabled && newOpen) return;
        if (newOpen) {
            if (onBeforeOpen && !onBeforeOpen()) return;
        } else {
            setReason("");
            setComment("");
            setError("");
        }
        setOpen(newOpen);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!reason) {
            setError("Please select a reason for flagging");
            return;
        }
        setSubmitting(true);
        setError("");
        try {
            await onSubmit(contentId, reason, comment);
            handleOpenChange(false);
        } catch (err) {
            setError(err.message || "Failed to submit flag");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <Popover.Trigger asChild>
                <button
                    disabled={disabled}
                    className={`flex flex-col items-center gap-1 hover:scale-110 transition-all ${
                        disabled
                            ? "text-white/40 cursor-not-allowed"
                            : (isFlagged ? "text-destructive" : "text-white hover:text-destructive")
                    }`}
                >
                    <Flag className={`w-8 h-8 ${isFlagged ? "fill-destructive" : ""}`} />
                    <Text as="p" className="text-xs font-semibold text-inherit">
                        {isFlagged ? "Flagged" : "Flag"}
                    </Text>
                </button>
            </Popover.Trigger>

            <Popover.Content side="left" align="center" className="w-80 p-0 overflow-hidden z-200">
                {/* Header */}
                <div className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-3 border-b-2 border-foreground">
                    <Flag className="w-4 h-4 shrink-0" />
                    <Text as="h6" className="text-primary-foreground">Flag Video</Text>
                </div>

                <form onSubmit={handleSubmit} className="p-4">
                    <Text as="p" className="text-sm text-muted-foreground mb-3">
                        Why are you flagging this video?
                    </Text>

                    <div className="space-y-2 mb-4">
                        <label className="flex items-center gap-3 p-3 border-2 border-border cursor-pointer hover:bg-muted transition">
                            <input
                                type="radio"
                                name={`reason-${contentId}`}
                                value="inappropriate"
                                checked={reason === "inappropriate"}
                                onChange={(e) => setReason(e.target.value)}
                                className="w-4 h-4 shrink-0"
                            />
                            <div>
                                <Text as="p" className="font-medium text-sm">Inappropriate Content</Text>
                                <Text as="p" className="text-xs text-muted-foreground">Contains offensive or harmful material</Text>
                            </div>
                        </label>

                        <label className="flex items-center gap-3 p-3 border-2 border-border cursor-pointer hover:bg-muted transition">
                            <input
                                type="radio"
                                name={`reason-${contentId}`}
                                value="misclassified"
                                checked={reason === "misclassified"}
                                onChange={(e) => setReason(e.target.value)}
                                className="w-4 h-4 shrink-0"
                            />
                            <div>
                                <Text as="p" className="font-medium text-sm">Misclassified</Text>
                                <Text as="p" className="text-xs text-muted-foreground">Content doesn't match its tags or description</Text>
                            </div>
                        </label>
                    </div>

                    <div className="mb-4">
                        <label className="block text-sm font-medium mb-1.5">
                            Additional comments <span className="text-muted-foreground text-xs">(optional)</span>
                        </label>
                        <textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Provide more details..."
                            maxLength={500}
                            rows={3}
                            className="w-full bg-background border-2 border-border px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary resize-none transition"
                        />
                        <Text as="p" className="text-xs text-muted-foreground mt-1">{comment.length}/500</Text>
                    </div>

                    {error && (
                        <div className="mb-4 px-3 py-2 bg-muted border-l-4 border-destructive">
                            <Text as="p" className="text-destructive text-xs">{error}</Text>
                        </div>
                    )}

                    <div className="flex gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={() => handleOpenChange(false)}
                            disabled={submitting}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" size="sm" className="flex-1" disabled={submitting}>
                            {submitting ? "Submitting..." : "Submit Flag"}
                        </Button>
                    </div>
                </form>
            </Popover.Content>
        </Popover>
    );
}
