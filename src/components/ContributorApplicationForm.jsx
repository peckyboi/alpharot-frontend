import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/retroui/Button";
import { Card } from "@/components/retroui/Card";
import { Text } from "@/components/retroui/Text";
import { Alert } from "@/components/retroui/Alert";
import { Loader } from "@/components/retroui/Loader";
import { Checkbox } from "@/components/retroui/Checkbox";
import { Label } from "@/components/retroui/Label";
import { getMyApplication, submitApplication } from "@/services/contributorApplicationService";
import { toast } from "sonner";

export default function ContributorApplicationForm() {
    const navigate = useNavigate();
    const [applicationReason, setApplicationReason] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [application, setApplication] = useState(null);
    const [loading, setLoading] = useState(true);
    const [agreedToGuidelines, setAgreedToGuidelines] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        fetchMyApplication();
    }, []);

    const fetchMyApplication = async () => {
        setLoading(true);
        try {
            const data = await getMyApplication();
            if (data.hasApplication) {
                setApplication(data.application);
            }
        } catch (error) {
            console.error("Error fetching application:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!applicationReason.trim()) {
            toast.error("Missing reason", { description: "Please provide a reason for your application.", action: { label: "Close", onClick: () => {} } });
            return;
        }

        if (!agreedToGuidelines) {
            toast.error("Agreement required", { description: "You must agree to the platform guidelines before submitting.", action: { label: "Close", onClick: () => {} } });
            return;
        }

        setSubmitting(true);
        setError("");
        try {
            const data = await submitApplication(applicationReason.trim());
            setApplication(data.application);
            setSuccess(true);
            setApplicationReason("");
        } catch (error) {
            console.error("Error submitting application:", error);
            toast.error("Submission failed", { description: error.message || "An unexpected error occurred.", action: { label: "Close", onClick: () => {} } });
        } finally {
            setSubmitting(false);
        }
    };

    const getDaysUntilReapply = (canReapplyAt) => {
        if (!canReapplyAt) return null;
        const reapplyDate = new Date(canReapplyAt);
        const now = new Date();
        const daysLeft = Math.ceil((reapplyDate - now) / (1000 * 60 * 60 * 24));
        return daysLeft > 0 ? daysLeft : 0;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader size="lg" />
            </div>
        );
    }

    if (success) {
        return (
            <div className="flex items-center justify-center min-h-screen p-4">
                <div className="max-w-lg w-full text-center mx-auto">
                    <div className="w-16 h-16 bg-green-300 border-2 border-green-800 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-green-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <Text as="h3" className="mb-2">Application Submitted!</Text>
                    <Text as="p" className="text-muted-foreground mb-6">
                        Thank you for applying to be a contributor. Our moderators will review your application soon.
                        You will receive an email notification once a decision has been made.
                    </Text>
                    <Button className="mx-auto" onClick={() => navigate("/home")}>
                        Return to Home
                    </Button>
                </div>
            </div>
        );
    }

    if (application) {
        const status = application.status;
        const daysLeft = application.canReapplyAt ? getDaysUntilReapply(application.canReapplyAt) : null;

        return (
            <div className="flex items-center justify-center min-h-screen p-4">
                <div className="max-w-4xl w-full">
                    <Text as="h3" className="mb-6">Contributor Application Status</Text>

                    {status === "PENDING" && (
                        <Alert status="warning" className="mb-6">
                            <Alert.Title>Pending Review</Alert.Title>
                            <Alert.Description className="text-yellow-800">
                                Your application is currently under review by our moderation team.
                            </Alert.Description>
                        </Alert>
                    )}

                    {status === "REJECTED" && (
                        <Alert status="error" className="mb-6">
                            <Alert.Title>Application Rejected</Alert.Title>
                            <Alert.Description className="text-red-800">
                                <p className="mb-2">Rejected on {new Date(application.reviewedAt).toLocaleDateString()}</p>
                                <p className="font-medium text-red-800 mb-1">Reason:</p>
                                <p className="mb-3">{application.rejectionReason}</p>
                                {daysLeft !== null && daysLeft > 0 && (
                                    <p>You can reapply in {daysLeft} day{daysLeft !== 1 ? "s" : ""}.</p>
                                )}
                                {daysLeft === 0 && (
                                    <Button
                                        size="sm"
                                        className="mt-2"
                                        onClick={() => {
                                            setApplication(null);
                                            setSuccess(false);
                                        }}
                                    >
                                        Apply Again
                                    </Button>
                                )}
                            </Alert.Description>
                        </Alert>
                    )}

                    <Card className="w-full">
                        <Card.Content>
                            <Text as="p" className="text-sm text-muted-foreground mb-1">Your Application Reason:</Text>
                            <Text as="p">{application.applicationReason}</Text>
                        </Card.Content>
                    </Card>
                </div>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-center min-h-screen p-4">
            <div className="max-w-4xl w-full">
                <Text as="h3" className="mb-2">Apply to Become a Contributor</Text>
                <Text as="p" className="text-muted-foreground mb-6">
                    As a contributor, you'll be able to upload brainrot content to help others learn through AlphaRot.
                </Text>

                <Card className="w-full mb-6">
                    <Card.Header>
                        <Card.Title>Contributor Responsibilities</Card.Title>
                    </Card.Header>
                    <Card.Content>
                        <ul className="space-y-2 text-muted-foreground text-sm">
                            <li className="flex items-start gap-2">
                                <span className="text-primary mt-0.5">•</span>
                                <span>Upload high-quality, educational brainrot content</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-primary mt-0.5">•</span>
                                <span>Follow all platform guidelines and community standards</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-primary mt-0.5">•</span>
                                <span>Ensure content is appropriate and aligns with AlphaRot's educational mission</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-primary mt-0.5">•</span>
                                <span>Respect copyright and intellectual property rights</span>
                            </li>
                        </ul>
                    </Card.Content>
                </Card>

                <form onSubmit={handleSubmit}>
                    <div className="mb-6">
                        <Label className="block font-medium mb-2">
                            Why do you want to be a contributor? <span className="text-red-500">*</span>
                        </Label>
                        <textarea
                            value={applicationReason}
                            onChange={(e) => setApplicationReason(e.target.value)}
                            placeholder="Explain why you want to contribute to AlphaRot and what kind of content you plan to create..."
                            maxLength={500}
                            className="w-full border-2 border-black rounded px-3 py-2 bg-background text-foreground placeholder:text-muted-foreground resize-none focus:outline-none"
                            rows="6"
                            required
                        />
                        <Text as="p" className="text-xs text-muted-foreground mt-1">
                            {applicationReason.length}/500 characters
                        </Text>
                    </div>

                    <div className="mb-6 flex items-start gap-3">
                        <Checkbox
                            id="guidelines"
                            checked={agreedToGuidelines}
                            onCheckedChange={setAgreedToGuidelines}
                            className="mt-0.5"
                        />
                        <Label htmlFor="guidelines" className="text-sm text-muted-foreground cursor-pointer">
                            I agree to follow the platform guidelines and understand that violating them may result in my contributor status being revoked.
                        </Label>
                    </div>

                    <Button
                        type="submit"
                        className="w-full justify-center"
                        disabled={submitting}
                    >
                        {submitting ? <Loader size="sm" variant="secondary" /> : "Submit Application"}
                    </Button>
                </form>
            </div>
        </div>
    );
}
