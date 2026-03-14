import React, { useState, useRef, useEffect } from "react";
import VideoDetailsForm from "./VideoDetailsForm";
import SuccessScreen from "./SuccessScreen";
import FailureScreen from "./FailureScreen";
import { Clock } from "lucide-react";
import { uploadVideo, checkJobStatus, checkCircultBreakerStatus } from "../../services/videoService";
import { uploadContent } from "../../services/contentService";
import { Text } from "@/components/retroui/Text";
import { Loader } from "@/components/retroui/Loader";
import { toast } from "sonner";

export default function UploadFlow() {
    const [step, setStep] = useState(1);
    const [isDragging, setIsDragging] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const fileInputRef = useRef(null);

    const [isSuspended, setIsSuspended] = useState(false);
    const [isCheckingCircuitBreaker, setIsCheckingCircuitBreaker] = useState(true);

    const [jobStatus, setJobStatus] = useState('');
    const [jobProgress, setJobProgress] = useState(0);
    const [pollingAttempt, setPollingAttempt] = useState(0);

    useEffect(() => {
        const checkCircuitBreaker = async () => {
            try {
                const response = await checkCircultBreakerStatus();
                if (response.data && response.data.state === 'OPEN') {
                    setIsSuspended(true);
                } else {
                    setIsSuspended(false);
                }
            } catch (error) {
                console.error('Error checking circuit breaker status:', error);
                setIsSuspended(false);
            } finally {
                setIsCheckingCircuitBreaker(false);
            }
        };

        checkCircuitBreaker();
    }, []);

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };
    const handleDragLeave = () => {
        setIsDragging(false);
    };
    const handleDrop = (e) => {
        if (isSuspended) return;
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        validateAndSetFile(file);
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        validateAndSetFile(file);
    };

    const validateAndSetFile = (file) => {
        if (file && file.type.startsWith("video/")) {
            setSelectedFile(file);
            setStep(2);
        } else {
            alert("Please upload a valid video file (MP4, WEBM, MOV).");
        }
    };

    const onSubmit = async (formData) => {
        if (isSuspended) {
            alert('Video upload is currently disabled. Please try again later.');
            return;
        }

        try {
            setIsLoading(true);
            setJobStatus('uploading');
            setJobProgress(0);
            setPollingAttempt(0);

            const uploadResponse = await uploadVideo(formData.file);

            setJobProgress(10);
            setJobStatus('queued');

            if (!uploadResponse.data || !uploadResponse.data.job_id) {
                console.error('Upload failed: No job_id received', uploadResponse);
                toast.error("Upload failed", { description: "No job ID received from the server." });
                setStep(4);
                return;
            }

            const jobId = uploadResponse.data.job_id;

            const pollInterval = 3000;
            const maxAttempts = 10;
            let attempts = 0;

            const pollJobStatus = async () => {
                while (attempts < maxAttempts) {
                    attempts++;
                    setPollingAttempt(attempts);

                    const statusResponse = await checkJobStatus(jobId);

                    if (statusResponse.data) {
                        const { status, s3_url, error, hls_url, progress } = statusResponse.data;

                        setJobStatus(status);
                        if (typeof progress === "number") {
                            setJobProgress(progress);
                        } else if (status === "queued") {
                            setJobProgress(25);
                        } else if (status === "processing") {
                            setJobProgress(60);
                        } else if (status === "completed") {
                            setJobProgress(100);
                        } else {
                            setJobProgress(0);
                        }

                        setJobStatus(status);
                        setJobProgress(progress || 0);

                        if (status === 'completed' && s3_url) {
                            try {
                                const contentResponse = await uploadContent(
                                    formData.title,
                                    s3_url,
                                    formData.description,
                                    formData.tags,
                                    hls_url
                                );

                                if (contentResponse.data) {
                                    console.log('Content saved successfully:', contentResponse.data);
                                    setStep(3);
                                } else {
                                    console.error('Failed to save content:', contentResponse);
                                    setStep(4);
                                }
                            } catch (contentError) {
                                console.error('Error saving content:', contentError);
                                toast.error("Upload failed", { description: "Video processed but could not be saved." });
                                setStep(4);
                            }
                            return;
                        } else if (status === 'failed' || status === 'error') {
                            console.error('Video processing failed:', error || 'Unknown error');
                            toast.error("Processing failed", { description: error || "Your video could not be processed." });
                            setStep(4);
                            return;
                        }
                    } else {
                        console.error('Failed to get job status');
                    }

                    await new Promise(resolve => setTimeout(resolve, pollInterval));
                }

                console.error('Job status polling timeout');
                toast.error("Upload timed out", { description: "Processing took too long. Please try again." });
                setStep(4);
            };

            await pollJobStatus();

        } catch (error) {
            console.error('Upload error:', error);
            toast.error("Upload failed", { description: error?.message || "An unexpected error occurred." });
            setStep(4);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="w-full flex flex-col items-center transition-all duration-500 animate-fade-in pt-4 pb-20">

            {/* STEP 1: UPLOAD BOX */}
            {step === 1 && (
                <div className="w-full max-w-2xl">
                    {isCheckingCircuitBreaker ? (
                        <div className="border-2 border-dashed border-black rounded-2xl p-20 flex flex-col items-center justify-center">
                            <Loader size="lg" className="mb-6" />
                            <Text as="p" className="text-center">Checking upload availability...</Text>
                        </div>
                    ) : isSuspended ? (
                        <div className="border-2 border-dashed border-black rounded-2xl p-20 flex flex-col items-center justify-center pointer-events-none">
                            <Clock className="w-10 h-10 text-foreground mb-6" strokeWidth={1.5} />
                            <Text as="p" className="text-center">Video upload has been disabled.</Text>
                            <Text as="p" className="text-center">Please try again later!</Text>
                        </div>
                    ) : (
                        <div
                            onClick={() => fileInputRef.current.click()}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            className={`border-2 border-dashed rounded-2xl p-20 flex flex-col items-center justify-center transition-all duration-300 cursor-pointer ${
                                isDragging
                                    ? "border-primary bg-primary/10 scale-[1.02]"
                                    : "border-black hover:bg-muted/30"
                            }`}
                        >
                            <div className="bg-muted border-2 border-black p-4 rounded-full mb-6">
                                <svg className="w-10 h-10 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                </svg>
                            </div>
                            <Text as="p" className="font-medium mb-2 text-center">Choose a file or drag & drop it here</Text>
                            <Text as="p" className="text-muted-foreground text-sm mb-8 italic">MP4, MOV, or WEBM (Max 50MB)</Text>
                            <input
                                type="file"
                                accept="video/*"
                                className="hidden"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                            />
                            <div className="border-2 border-black rounded px-8 py-2.5 font-bold bg-background shadow-shadow pointer-events-none">
                                Browse Files
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* STEP 2: VIDEO DETAILS FORM */}
            {step === 2 && !isLoading && (
                <VideoDetailsForm file={selectedFile} onSubmit={onSubmit} isLoading={isLoading} />
            )}

            {/* STEP 2.5: PROCESSING SCREEN */}
            {step === 2 && isLoading && (
                <div className="w-full max-w-md">
                    <div className="border-2 border-black rounded-2xl p-8 flex flex-col items-center shadow-shadow">
                        <Loader size="lg" className="mb-6" />

                        <Text as="h4" className="mb-2">Processing Your Video</Text>
                        <Text as="p" className="text-muted-foreground text-sm mb-6 text-center">
                            {jobStatus === 'uploading' && 'Uploading your video to the server...'}
                            {jobStatus === 'queued' && 'Your video is in the queue...'}
                            {jobStatus === 'processing' && 'Processing and transcoding your video...'}
                            {!jobStatus && 'Preparing to upload...'}
                        </Text>

                        <div className="w-full mb-4">
                            <div className="flex justify-between text-xs text-muted-foreground mb-2">
                                <span className="capitalize">{jobStatus || 'Preparing'}</span>
                                <span>{Math.round(jobProgress)}%</span>
                            </div>
                            <div className="w-full h-3 bg-muted border-2 border-black rounded overflow-hidden">
                                <div
                                    className="h-full bg-primary transition-all duration-500 ease-out"
                                    style={{ width: `${jobProgress}%` }}
                                />
                            </div>
                        </div>

                        {pollingAttempt > 0 && (
                            <Text as="p" className="text-xs text-muted-foreground mt-4">
                                Checking status... (Attempt {pollingAttempt}/10)
                            </Text>
                        )}
                    </div>
                </div>
            )}

            {/* STEP 3: SUCCESS */}
            {step === 3 && (
                <SuccessScreen
                    onReset={() => {
                        setSelectedFile(null);
                        setStep(1);
                        setJobStatus('');
                        setJobProgress(0);
                        setPollingAttempt(0);
                    }}
                />
            )}

            {/* STEP 4: FAILURE */}
            {step === 4 && (
                <FailureScreen
                    onReset={() => {
                        setSelectedFile(null);
                        setStep(1);
                        setJobStatus('');
                        setJobProgress(0);
                        setPollingAttempt(0);
                    }}
                />
            )}
        </div>
    );
}
