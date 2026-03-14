import React, { useState, useEffect, useRef } from "react";
import { getUserProfile, saveUserProfile } from "../services/userService.js";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import ChangePasswordCard from "../components/auth/ChangePasswordCard.jsx";
import axios from "axios";
import UploadFlow from "../components/contributor/UploadFlow.jsx";
import ContributedGrid from "../components/contributor/ContributedGrid.jsx";
import { Button } from "@/components/retroui/Button";
import { Text } from "@/components/retroui/Text";
import { Avatar } from "@/components/retroui/Avatar";
import { Input } from "@/components/retroui/Input";
import { Label } from "@/components/retroui/Label";
import { Loader } from "@/components/retroui/Loader";

export default function ContributorPage() {
    const [activeTab, setActiveTab] = useState('upload');
    const [viewMode, setViewMode] = useState("view");
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [currUser, setCurrUser] = useState(null);
    const [uploadedCount, setUploadedCount] = useState(0);

    const fetchUploadedCount = async (user) => {
        try {
            const token = await user.getIdToken();
            const API_URL = `${import.meta.env.VITE_API_URL}/contents/user/${user.uid}`;
            const response = await axios.get(API_URL, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setUploadedCount(Array.isArray(response.data) ? response.data.length : 0);
        } catch (err) {
            console.error("Failed to fetch uploaded video count", err.response?.data || err.message);
            setUploadedCount(0);
        }
    };

    useEffect(() => {
        const auth = getAuth();
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                setCurrUser(user);
                try {
                    const data = await getUserProfile(user.uid);
                    if (data) setProfile(data);
                    else {
                        setProfile({
                            userId: "", email: "", role: "USER", createdAt: "", lastLoginAt: "", completedQuizzes: {},
                            name: "User", username: "guest", bio: "No bio yet!", profilePictureUrl: "", achievements: [], completedCategories: []
                        });
                    }
                } catch (err) {
                    console.error("Failed to load profile", err);
                }
                await fetchUploadedCount(user);
            } else {
                setProfile(null);
                setCurrUser(null);
                setUploadedCount(0);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleSave = async (updatedData) => {
        if (!currUser) return;
        const newProfile = { ...profile, ...updatedData };
        try {
            await saveUserProfile(currUser.uid, newProfile);
            setProfile(newProfile);
            setViewMode("view");
        } catch {
            alert("Failed to save changes!");
        }
    };

    const handleImageError = (e) => {
        e.target.onerror = null;
        e.target.src = "https://placehold.co/150x150/1a1a1a/666666?text=Image+Missing";
    };

    if (loading) return (
        <div className="h-screen flex items-center justify-center">
            <Loader size="lg" />
        </div>
    );
    if (!currUser) return (
        <div className="h-screen flex items-center justify-center">
            <Text as="p">Please log in to upload videos.</Text>
        </div>
    );
    if (!profile) return (
        <div className="h-screen flex items-center justify-center">
            <Text as="p">User not found</Text>
        </div>
    );

    return (
        <main className="flex flex-1 flex-col items-center min-h-screen w-full overflow-x-hidden">
            {viewMode === 'view' && (
                <div className="w-full max-w-3xl pt-12 animate-fade-in px-4">
                    <div className="flex gap-8">
                        <Avatar className="w-32 h-32 shrink-0">
                            <Avatar.Image
                                src={profile.profilePictureUrl || "https://placehold.co/150x150?text=No+Photo"}
                                alt="Profile"
                                onError={handleImageError}
                            />
                            <Avatar.Fallback>{profile.name?.[0] ?? "U"}</Avatar.Fallback>
                        </Avatar>
                        <div className="flex flex-col w-full justify-between">
                            <div>
                                <Text as="h2" className="mb-1">{profile.name}</Text>
                                <Text as="p" className="text-muted-foreground text-lg mb-4">@{profile.username}</Text>
                            </div>
                        </div>
                    </div>

                    <div className="flex w-full gap-5 text-sm mt-6 mb-6">
                        <Text as="p" className="text-muted-foreground">
                            <strong className="text-foreground">{uploadedCount}</strong> videos uploaded
                        </Text>
                    </div>

                    <Text as="p" className="text-muted-foreground italic">{profile.bio || "No bio yet!"}</Text>

                    <div className="flex gap-8 mt-8 w-full border-b-2 border-black">
                        <TabButton label="Upload Videos" active={activeTab === 'upload'} onClick={() => setActiveTab('upload')} />
                        <TabButton label="Contributed" active={activeTab === 'contributed'} onClick={() => setActiveTab('contributed')} />
                    </div>

                    <div className="mt-6 pb-10 w-full flex justify-center">
                        {activeTab === 'upload' && <UploadFlow />}
                        {activeTab === 'contributed' && (
                            <ContributedGrid
                                userId={currUser.uid}
                                onVideosCountChange={setUploadedCount}
                            />
                        )}
                    </div>
                </div>
            )}
        </main>
    );
}

function TabButton({ label, active, onClick }) {
    return (
        <button
            onClick={onClick}
            className={`text-lg font-bold pb-2 transition border-b-2 cursor-pointer -mb-0.5 ${active ? 'border-black text-foreground' : 'text-muted-foreground border-transparent hover:text-foreground'}`}
        >
            {label}
        </button>
    );
}