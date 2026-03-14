import React from 'react';
import { CheckCircle } from "lucide-react";
import { Button } from "@/components/retroui/Button";
import { Text } from "@/components/retroui/Text";

export default function SuccessScreen({ onReset }) {
    return (
        <div className="flex flex-col items-center justify-center pt-24 pb-12 animate-fade-in text-center">
            <CheckCircle className="w-16 h-16 text-primary mb-6" strokeWidth={1.5} />
            <Text as="h3" className="mb-8">Video Request Submitted!</Text>
            <Button onClick={onReset}>Go Back to Upload</Button>
        </div>
    );
}
