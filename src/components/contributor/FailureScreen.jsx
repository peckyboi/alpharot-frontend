import React from 'react';
import { X } from "lucide-react";

export default function FailureScreen({ onReset }) {
    return (
        <div className="flex flex-col items-center justify-center pt-24 pb-12 animate-fade-in text-center">
            <X className="w-16 h-16 text-red-500 mb-6" strokeWidth={1.5} />

            <h2 className="text-3xl font-bold mb-4 text-white">Video Request Failed!</h2>
            <p className="text-xl font-medium text-white mb-8">Uploading is temporarily suspended.</p>

            <button
                onClick={onReset}
                className="bg-cyan-500 hover:bg-cyan-400 text-white font-bold px-8 py-2.5 rounded-lg transition-colors cursor-pointer"
            >
                Go Back to Profile
            </button>
        </div>
    );
}