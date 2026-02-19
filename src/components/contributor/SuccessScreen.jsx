import React from 'react';
import { CheckCircle } from "lucide-react";

export default function SuccessScreen({ onReset }) {
    return (
        <div className="flex flex-col items-center justify-center pt-24 pb-12 animate-fade-in text-center">
            <CheckCircle className="w-16 h-16 text-cyan-400 mb-6" strokeWidth={1.5} />
            <h2 className="text-3xl font-bold mb-8 text-white">Video Request Submitted!</h2>
            <button
                onClick={onReset}
                className="bg-cyan-500 hover:bg-cyan-400 text-white font-bold px-8 py-2.5 rounded-lg transition-colors cursor-pointer"
            >
                Go Back to Profile
            </button>
        </div>
    );
}