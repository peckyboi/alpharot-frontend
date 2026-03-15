import { X } from "lucide-react";
import { useState } from "react";
import { Card } from "@/components/retroui/Card";
import { Text } from "@/components/retroui/Text";
import { Button } from "@/components/retroui/Button";
import { Label } from "@/components/retroui/Label";
import { Alert } from "@/components/retroui/Alert";

export default function BanModal({ user, onClose, onConfirm }) {
    const [reason, setReason] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const isBanning = !user.isBanned;
    const title = isBanning ? "Ban User" : "Unban User";
    const actionText = isBanning ? "Ban" : "Unban";

    const handleSubmit = async () => {
        if (isBanning && !reason.trim()) {
            setError("Please provide a reason for banning this user");
            return;
        }

        setSubmitting(true);
        setError("");
        try {
            await onConfirm(user.userId, isBanning ? reason : null);
            onClose();
        } catch (error) {
            console.error("Error toggling ban:", error);
            setError(error.message || `Failed to ${isBanning ? "ban" : "unban"} user`);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-md">
                <Card.Header>
                    <div className="flex justify-between items-center">
                        <Card.Title>{title}</Card.Title>
                        <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </Card.Header>
                <Card.Content className="space-y-4">
                    {/* User Info */}
                    <div>
                        <Text as="p" className="text-xs text-muted-foreground">User</Text>
                        <Text as="p" className="font-semibold">{user.name} (@{user.username})</Text>
                        <Text as="p" className="text-sm text-muted-foreground">{user.email}</Text>
                    </div>

                    {/* Ban Reason or Unban Confirmation */}
                    {isBanning ? (
                        <div className="space-y-1">
                            <Label>
                                Reason for ban <span className="text-red-600">*</span>
                            </Label>
                            <textarea
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                placeholder="Enter the reason for banning this user..."
                                maxLength={500}
                                rows={4}
                                className="w-full bg-background border-2 border-black rounded px-3 py-2 text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:border-primary transition-colors text-sm"
                            />
                            <Text as="p" className="text-xs text-muted-foreground text-right">{reason.length}/500</Text>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <Text as="p">Are you sure you want to unban this user?</Text>
                            {user.banReason && (
                                <div className="p-3 bg-muted border-2 border-black rounded">
                                    <Text as="p" className="text-xs text-muted-foreground">Previously banned for:</Text>
                                    <Text as="p" className="text-sm">{user.banReason}</Text>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Error */}
                    {error && (
                        <Alert status="error">
                            <Alert.Description className="text-red-800">{error}</Alert.Description>
                        </Alert>
                    )}

                    {/* Actions */}
                    <div className="flex gap-3">
                        <Button variant="outline" onClick={onClose} disabled={submitting} className="flex-1 justify-center">
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            disabled={submitting}
                            className={`flex-1 justify-center ${isBanning ? 'bg-red-600 hover:bg-red-700 border-red-800 text-white' : ''}`}
                        >
                            {submitting ? "Processing..." : actionText}
                        </Button>
                    </div>
                </Card.Content>
            </Card>
        </div>
    );
}
