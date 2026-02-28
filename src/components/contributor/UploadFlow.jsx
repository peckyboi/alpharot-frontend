import React, { useState, useRef, useEffect } from "react";
import VideoDetailsForm from "./VideoDetailsForm";
import SuccessScreen from "./SuccessScreen";
import FailureScreen from "./FailureScreen"; // <-- NEW IMPORT
import { Clock } from "lucide-react"; // <-- NEW IMPORT
import { uploadVideo, checkJobStatus, checkCircultBreakerStatus } from "../../services/videoService";
import { uploadContent } from "../../services/contentService";

export default function UploadFlow() {
    const [step, setStep] = useState(1);
    const [isDragging, setIsDragging] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const fileInputRef = useRef(null);

    // --- Circuit Breaker State ---
    const [isSuspended, setIsSuspended] = useState(false);
    const [isCheckingCircuitBreaker, setIsCheckingCircuitBreaker] = useState(true);

    // --- Job Status State ---
    const [jobStatus, setJobStatus] = useState('');
    const [jobProgress, setJobProgress] = useState(0);
    const [pollingAttempt, setPollingAttempt] = useState(0);

    // Check circuit breaker status on component mount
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
                // If there's an error, allow uploads (fail open)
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
        if (isSuspended) return; // Prevent drops if suspended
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

    const onSubmit = async(formData) => {
        // Check circuit breaker status before upload
        if (isSuspended) {
            alert('Video upload is currently disabled. Please try again later.');
            return;
        }

        try {
            setIsLoading(true);
            setJobStatus('uploading');
            setJobProgress(0);
            setPollingAttempt(0);
            
            // Upload the video file
            const uploadResponse = await uploadVideo(formData.file);
            
            // Set initial progress after upload completes
            setJobProgress(10);
            setJobStatus('queued');
            
            if (!uploadResponse.data || !uploadResponse.data.job_id) {
                console.error('Upload failed: No job_id received', uploadResponse);
                setStep(4); // Failure screen
                return;
            }
            
            const jobId = uploadResponse.data.job_id;
            
            // Poll for job status until completion
            const pollInterval = 3000; // Poll every 3 seconds
            const maxAttempts = 10; // Maximum polling attempts
            let attempts = 0;
            
            const pollJobStatus = async () => {
                while (attempts < maxAttempts) {
                    attempts++;
                    setPollingAttempt(attempts);
                    
                    const statusResponse = await checkJobStatus(jobId);
                    
                    if (statusResponse.data) {
                        const { status, s3_url, error, hls_url, progress } = statusResponse.data;
                        
                        // Update UI with current status and progress
                        setJobStatus(status);
                        setJobProgress(progress || 0);
                        
                        if (status === 'completed' && s3_url) {
                            
                            // Save video URL and form data to content API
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
                                    setStep(3); // Success screen
                                } else {
                                    console.error('Failed to save content:', contentResponse);
                                    setStep(4); // Failure screen
                                }
                            } catch (contentError) {
                                console.error('Error saving content:', contentError);
                                setStep(4); // Failure screen
                            }
                            return;
                        } else if (status === 'failed' || status === 'error') {
                            console.error('Video processing failed:', error || 'Unknown error');
                            setStep(4); // Failure screen
                            return;
                        }
                        
                        // Status is still 'queued' or 'processing', continue polling
                    } else {
                        console.error('Failed to get job status');
                    }
                    
                    // Wait before next poll
                    await new Promise(resolve => setTimeout(resolve, pollInterval));
                }
                
                // Max attempts reached
                console.error('Job status polling timeout');
                setStep(4); // Failure screen
            };
            
            await pollJobStatus();
            
        } catch (error) {
            console.error('Upload error:', error);
            setStep(4); // Failure screen
        } finally {
            setIsLoading(false);
        }
    };

    const containerWidth = step === 1 ? "max-w-2xl" : "max-w-md";

    return (
        <div className="w-full flex flex-col items-center transition-all duration-500 animate-fade-in pt-4 pb-20">
            {/* === TEMPORARY DEV MENU === */}
            <div
                className={`w-full flex justify-end items-center mb-4 ${containerWidth}`}
            >
                <div className="flex gap-2">
                    <span className="text-gray-500 text-xs flex items-center mr-2 font-bold">
                        DEV MODE:
                    </span>
                    <button
                        onClick={() => setStep(1)}
                        className={`px-3 py-1 text-xs font-bold rounded cursor-pointer ${step === 1 ? "bg-cyan-500 text-black" : "bg-gray-800 text-gray-400 hover:text-white"}`}
                    >
                        1. Upload
                    </button>
                    <button
                        onClick={() => setStep(2)}
                        className={`px-3 py-1 text-xs font-bold rounded cursor-pointer ${step === 2 ? "bg-cyan-500 text-black" : "bg-gray-800 text-gray-400 hover:text-white"}`}
                    >
                        2. Details
                    </button>
                    <button
                        onClick={() => setStep(3)}
                        className={`px-3 py-1 text-xs font-bold rounded cursor-pointer ${step === 3 ? "bg-cyan-500 text-black" : "bg-gray-800 text-gray-400 hover:text-white"}`}
                    >
                        3. Success
                    </button>
                    <button
                        onClick={() => setStep(4)}
                        className={`px-3 py-1 text-xs font-bold rounded cursor-pointer ${step === 4 ? "bg-red-500 text-white" : "bg-gray-800 text-gray-400 hover:text-white"}`}
                    >
                        4. Error
                    </button>
                </div>
            </div>
            {/* ========================== */}

            {/* STEP 1: UPLOAD BOX (OR SUSPENDED BOX) */}
            {step === 1 && (
                <div className="w-full max-w-2xl">
                    {isCheckingCircuitBreaker ? (
                        // --- LOADING STATE ---
                        <div className="border-2 border-dashed border-gray-700 bg-gray-900/20 rounded-2xl p-20 flex flex-col items-center justify-center transition-all duration-300">
                            <div className="w-10 h-10 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mb-6"></div>
                            <p className="text-lg font-medium text-center text-white">
                                Checking upload availability...
                            </p>
                        </div>
                    ) : isSuspended ? (
                        // --- SUSPENDED UI ---
                        <div className="border-2 border-dashed border-gray-700 bg-gray-900/20 rounded-2xl p-20 flex flex-col items-center justify-center transition-all duration-300 pointer-events-none">
                            <Clock
                                className="w-10 h-10 text-white mb-6"
                                strokeWidth={1.5}
                            />
                            <p className="text-lg font-medium text-center text-white">
                                Video upload has been disabled.
                            </p>
                            <p className="text-lg font-medium text-center text-white">
                                Please try again later!
                            </p>
                        </div>
                    ) : (
                        // --- NORMAL UPLOAD UI ---
                        <div
                            onClick={() => fileInputRef.current.click()}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            className={`border-2 border-dashed rounded-2xl p-20 flex flex-col items-center justify-center transition-all duration-300 cursor-pointer hover:bg-gray-800/30 ${
                                isDragging
                                    ? "border-cyan-400 bg-cyan-500/10 scale-[1.02]"
                                    : "border-gray-700 bg-gray-900/20"
                            }`}
                        >
                            <div className="bg-gray-800 p-4 rounded-full mb-6 text-cyan-400">
                                <svg
                                    className="w-10 h-10"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                                    />
                                </svg>
                            </div>
                            <p className="text-xl font-medium mb-2 text-center text-white">
                                Choose a file or drag & drop it here
                            </p>
                            <p className="text-gray-500 text-sm mb-8 italic">
                                MP4, MOV, or WEBM (Max 50MB)
                            </p>

                            <input
                                type="file"
                                accept="video/*"
                                className="hidden"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                            />
                            <button
                                type="button"
                                className="bg-gray-800 hover:bg-gray-700 text-white font-bold px-8 py-2.5 rounded-lg transition-colors pointer-events-none"
                            >
                                Browse Files
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* STEP 2: VIDEO DETAILS FORM */}
            {step === 2 && !isLoading && (
                <VideoDetailsForm file={selectedFile} onSubmit={onSubmit} isLoading={isLoading} />
            )}

            {/* STEP 2.5: PROCESSING/UPLOADING SCREEN */}
            {step === 2 && isLoading && (
                <div className="w-full max-w-md">
                    <div className="bg-gray-900/40 border border-gray-700 rounded-2xl p-8 flex flex-col items-center">
                        {/* Spinner */}
                        <div className="w-16 h-16 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mb-6"></div>
                        
                        {/* Status Text */}
                        <h3 className="text-xl font-bold text-white mb-2">
                            Processing Your Video
                        </h3>
                        <p className="text-gray-400 text-sm mb-6 text-center">
                            {jobStatus === 'uploading' && 'Uploading your video to the server...'}
                            {jobStatus === 'queued' && 'Your video is in the queue...'}
                            {jobStatus === 'processing' && 'Processing and transcoding your video...'}
                            {!jobStatus && 'Preparing to upload...'}
                        </p>

                        {/* Progress Bar */}
                        <div className="w-full mb-4">
                            <div className="flex justify-between text-xs text-gray-400 mb-2">
                                <span className="capitalize">{jobStatus || 'Preparing'}</span>
                                <span>{Math.round(jobProgress)}%</span>
                            </div>
                            <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                                <div 
                                    className="h-full bg-gradient-to-r from-cyan-500 to-cyan-400 transition-all duration-500 ease-out"
                                    style={{ width: `${jobProgress}%` }}
                                />
                            </div>
                        </div>

                        {/* Polling Attempt Counter */}
                        {pollingAttempt > 0 && (
                            <p className="text-xs text-gray-500 mt-4">
                                Checking status... (Attempt {pollingAttempt}/10)
                            </p>
                        )}
                    </div>
                </div>
            )}

            {/* STEP 3: SUCCESS SCREEN */}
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

            {/* STEP 4: FAILURE SCREEN */}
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
