import { X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/retroui/Button";
import { Card } from "@/components/retroui/Card";
import { Text } from "@/components/retroui/Text";
import { Label } from "@/components/retroui/Label";
import { Alert } from "@/components/retroui/Alert";

export default function ContributorApplicationModal({ application, onClose, onApprove, onReject }) {
    const [rejectionReason, setRejectionReason] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [action, setAction] = useState(null);

    const handleApprove = async () => {
        setAction("approve");
        setSubmitting(true);
        setError("");
        try {
            await onApprove(application.applicationId);
            onClose();
        } catch (error) {
            console.error("Error approving application:", error);
            setError(error.message || "Failed to approve application");
        } finally {
            setSubmitting(false);
            setAction(null);
        }
    };

    const handleReject = async () => {
        if (!rejectionReason.trim()) {
            setError("Please provide a reason for rejection");
            return;
        }

        setAction("reject");
        setSubmitting(true);
        setError("");
        try {
            await onReject(application.applicationId, rejectionReason.trim());
            onClose();
        } catch (error) {
            console.error("Error rejecting application:", error);
            setError(error.message || "Failed to reject application");
        } finally {
            setSubmitting(false);
            setAction(null);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <Card.Header className="flex flex-row items-center justify-between">
                    <Card.Title>Review Contributor Application</Card.Title>
                    <button
                        onClick={onClose}
                        className="text-muted-foreground hover:text-foreground transition"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </Card.Header>

                <Card.Content className="space-y-4">
                    {/* Applicant info */}
                    <div>
                        <Text as="p" className="text-sm text-muted-foreground mb-1">Applicant</Text>
                        <Text as="p" className="font-semibold">{application.userName}</Text>
                        <Text as="p" className="text-sm text-muted-foreground">{application.userEmail}</Text>
                    </div>

                    {/* Date */}
                    <div>
                        <Text as="p" className="text-sm text-muted-foreground mb-1">Applied</Text>
                        <Text as="p">{new Date(application.submittedAt).toLocaleString()}</Text>
                    </div>

                    {/* Reason */}
                    <div>
                        <Text as="p" className="text-sm text-muted-foreground mb-2">Application Reason</Text>
                        <div className="border-2 border-black rounded px-3 py-2 bg-muted">
                            <Text as="p" className="whitespace-pre-wrap">{application.applicationReason}</Text>
                        </div>
                    </div>

                    {/* Rejection reason */}
                    <div>
                        <Label className="block font-medium mb-2">
                            Rejection Reason (if rejecting)
                        </Label>
                        <textarea
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="Enter reason for rejection..."
                            maxLength={500}
                            className="w-full border-2 border-black rounded px-3 py-2 bg-background text-foreground placeholder:text-muted-foreground resize-none focus:outline-none"
                            rows="3"
                        />
                        <Text as="p" className="text-xs text-muted-foreground mt-1">
                            {rejectionReason.length}/500 characters
                        </Text>
                    </div>

                    {error && (
                        <Alert status="error">
                            <Alert.Description className="text-red-800">{error}</Alert.Description>
                        </Alert>
                    )}
                </Card.Content>

                <div className="flex gap-3 p-6 pt-0">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={submitting}
                        className="flex-1"
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleReject}
                        disabled={submitting}
                        className="flex-1 bg-red-600 hover:bg-red-700 border-red-800 text-white"
                    >
                        {submitting && action === "reject" ? "Rejecting..." : "Reject"}
                    </Button>
                    <Button
                        onClick={handleApprove}
                        disabled={submitting}
                        className="flex-1 bg-green-600 hover:bg-green-700 border-green-800 text-white"
                    >
                        {submitting && action === "approve" ? "Approving..." : "Approve"}
                    </Button>
                </div>
            </Card>
        </div>
    );
}
