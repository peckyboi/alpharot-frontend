import React from 'react';
import { X } from "lucide-react";
import { Button } from "@/components/retroui/Button";
import { Text } from "@/components/retroui/Text";

export default function FailureScreen({ onReset }) {
    return (
        <div className="flex flex-col items-center justify-center pt-24 pb-12 animate-fade-in text-center">
            <X className="w-16 h-16 text-destructive mb-6" strokeWidth={1.5} />
            <Text as="h3" className="mb-4">Video Request Failed!</Text>
            <Text as="p" className="mb-8">Uploading is temporarily suspended.</Text>
            <Button onClick={onReset}>Go Back to Profile</Button>
        </div>
    );
}
