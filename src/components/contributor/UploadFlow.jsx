import React, { useState, useRef } from 'react';
import VideoDetailsForm from './VideoDetailsForm';
import SuccessScreen from './SuccessScreen';
import FailureScreen from './FailureScreen'; // <-- NEW IMPORT
import { Clock } from 'lucide-react'; // <-- NEW IMPORT

export default function UploadFlow() {
    const [step, setStep] = useState(1);
    const [isDragging, setIsDragging] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const fileInputRef = useRef(null);

    // --- NEW: Suspended State Toggle ---
    // In the future, you will fetch this boolean from your backend/Firebase.
    // For now, we control it via the Dev Menu!
    const [isSuspended, setIsSuspended] = useState(false);

    const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
    const handleDragLeave = () => { setIsDragging(false); };
    const handleDrop = (e) => {
        if(isSuspended) return; // Prevent drops if suspended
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

    const containerWidth = step === 1 ? "max-w-2xl" : "max-w-md";

    return (
        <div className="w-full flex flex-col items-center transition-all duration-500 animate-fade-in pt-4 pb-20">

            {/* === TEMPORARY DEV MENU === */}
            <div className={`w-full flex justify-between items-center mb-4 ${containerWidth}`}>
                <div>
                    <button
                        onClick={() => setIsSuspended(!isSuspended)}
                        className={`px-3 py-1 text-xs font-bold rounded cursor-pointer border ${isSuspended ? 'bg-red-500/20 text-red-400 border-red-500' : 'bg-gray-800 text-gray-400 border-gray-600 hover:text-white'}`}
                    >
                        Toggle Suspended State
                    </button>
                </div>
                <div className="flex gap-2">
                    <span className="text-gray-500 text-xs flex items-center mr-2 font-bold">DEV MODE:</span>
                    <button onClick={() => setStep(1)} className={`px-3 py-1 text-xs font-bold rounded cursor-pointer ${step === 1 ? 'bg-cyan-500 text-black' : 'bg-gray-800 text-gray-400 hover:text-white'}`}>1. Upload</button>
                    <button onClick={() => setStep(2)} className={`px-3 py-1 text-xs font-bold rounded cursor-pointer ${step === 2 ? 'bg-cyan-500 text-black' : 'bg-gray-800 text-gray-400 hover:text-white'}`}>2. Details</button>
                    <button onClick={() => setStep(3)} className={`px-3 py-1 text-xs font-bold rounded cursor-pointer ${step === 3 ? 'bg-cyan-500 text-black' : 'bg-gray-800 text-gray-400 hover:text-white'}`}>3. Success</button>
                    <button onClick={() => setStep(4)} className={`px-3 py-1 text-xs font-bold rounded cursor-pointer ${step === 4 ? 'bg-red-500 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'}`}>4. Error</button>
                </div>
            </div>
            {/* ========================== */}

            {/* STEP 1: UPLOAD BOX (OR SUSPENDED BOX) */}
            {step === 1 && (
                <div className="w-full max-w-2xl">
                    {isSuspended ? (
                        // --- SUSPENDED UI ---
                        <div className="border-2 border-dashed border-gray-700 bg-gray-900/20 rounded-2xl p-20 flex flex-col items-center justify-center transition-all duration-300 pointer-events-none">
                            <Clock className="w-10 h-10 text-white mb-6" strokeWidth={1.5} />
                            <p className="text-lg font-medium text-center text-white">
                                Uploading of videos is temporarily suspended.
                            </p>
                            <p className="text-lg font-medium text-center text-white">
                                Come back again later!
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
                                isDragging ? 'border-cyan-400 bg-cyan-500/10 scale-[1.02]' : 'border-gray-700 bg-gray-900/20'
                            }`}
                        >
                            <div className="bg-gray-800 p-4 rounded-full mb-6 text-cyan-400">
                                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                </svg>
                            </div>
                            <p className="text-xl font-medium mb-2 text-center text-white">
                                Choose a file or drag & drop it here
                            </p>
                            <p className="text-gray-500 text-sm mb-8 italic">MP4, MOV, or WEBM (Max 50MB)</p>

                            <input type="file" accept="video/*" className="hidden" ref={fileInputRef} onChange={handleFileChange} />
                            <button type="button" className="bg-gray-800 hover:bg-gray-700 text-white font-bold px-8 py-2.5 rounded-lg transition-colors pointer-events-none">
                                Browse Files
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* STEP 2: VIDEO DETAILS FORM */}
            {step === 2 && (
                <VideoDetailsForm
                    file={selectedFile}
                    onSubmit={(formData) => {
                        console.log("Ready to send to backend:", formData);
                        // In the future: if the API request fails, you would setStep(4) here.
                        // For now, assume success!
                        setStep(3);
                    }}
                />
            )}

            {/* STEP 3: SUCCESS SCREEN */}
            {step === 3 && (
                <SuccessScreen onReset={() => {
                    setSelectedFile(null);
                    setStep(1);
                }} />
            )}

            {/* STEP 4: FAILURE SCREEN */}
            {step === 4 && (
                <FailureScreen onReset={() => {
                    setSelectedFile(null);
                    setStep(1);
                }} />
            )}
        </div>
    );
}