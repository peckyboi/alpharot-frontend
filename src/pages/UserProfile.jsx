import React, { useState, useEffect, useRef } from 'react';
import { getUserProfile, saveUserProfile, getUserBadges } from "../services/userService.js";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import ChangePasswordCard from "../components/auth/ChangePasswordCard.jsx";
import { Avatar } from "@/components/retroui/Avatar";
import { Button } from "@/components/retroui/Button";
import { Text } from "@/components/retroui/Text";
import { Input } from "@/components/retroui/Input";
import { Label } from "@/components/retroui/Label";
import { Loader } from "@/components/retroui/Loader";

export default function UserProfilePage() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState("view");
    const [currUser, setCurrentUser] = useState(null);
    const [badges, setBadges] = useState([]);

    useEffect(() => {
        const auth = getAuth();
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                setCurrentUser(user);
                try {
                    const [data, badgeData] = await Promise.all([
                        getUserProfile(user.uid),
                        getUserBadges(user.uid)
                    ]);
                    if (data) {
                        setProfile(data);
                    } else {
                        setProfile({
                            userId: "", email: "", role: "USER", createdAt: "", lastLoginAt: "",
                            completedQuizzes: {}, name: "User", username: "guest", bio: "No bio yet!",
                            profilePictureUrl: "", achievements: [], completedCategories: []
                        });
                    }
                    setBadges(badgeData || []);
                } catch (err) {
                    console.error("Failed to load profile", err);
                }
            } else {
                setProfile(null);
                setCurrentUser(null);
                setBadges([]);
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

    if (loading) return (
        <div className="h-screen flex items-center justify-center">
            <Loader size="lg" />
        </div>
    );
    if (!currUser) return (
        <div className="h-screen flex items-center justify-center">
            <Text as="p">Please log in</Text>
        </div>
    );
    if (!profile) return (
        <div className="h-screen flex items-center justify-center">
            <Text as="p">User not found</Text>
        </div>
    );

    return (
        <main className="flex flex-col items-center h-full w-full overflow-x-hidden">
            {viewMode === 'view' && (
                <ProfileView
                    profile={profile}
                    badges={badges}
                    onEdit={() => setViewMode('edit')}
                />
            )}
            {viewMode === 'edit' && (
                <ProfileEdit
                    initialData={profile}
                    onSave={handleSave}
                    onCancel={() => setViewMode('view')}
                    onChangePassword={() => setViewMode('password')}
                />
            )}
            {viewMode === 'password' && (
                <div className="flex flex-1 items-center justify-center w-full">
                    <ChangePasswordCard
                        onCancel={() => setViewMode('edit')}
                        onSuccess={() => {
                            alert("Password changed successfully!");
                            setViewMode('view');
                        }}
                    />
                </div>
            )}
        </main>
    );
}

function ProfileView({ profile, badges, onEdit }) {
    const [selectedBadge, setSelectedBadge] = useState(null);

    const handleImageError = (e) => {
        e.target.onerror = null;
        e.target.src = "https://placehold.co/150x150/1a1a1a/666666?text=Image+Missing";
    };

    return (
        <div className="w-full max-w-3xl animate-fade-in pt-12 px-4">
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
                    <Button variant="outline" onClick={onEdit} className="w-fit">
                        Edit Profile
                    </Button>
                </div>
            </div>

            <Text as="p" className="text-muted-foreground italic mt-6 mb-8">
                {profile.bio || "No bio yet!"}
            </Text>

            <div className="flex gap-8 w-full border-b-2 border-black">
                <button className="text-lg font-bold pb-2 border-b-2 border-black text-foreground -mb-0.5 cursor-pointer">
                    Achievements
                </button>
            </div>

            <div className="mt-6 pb-10">
                <div className="grid grid-cols-4 gap-6">
                    {badges.length === 0 ? (
                        <Text as="p" className="col-span-4 text-muted-foreground italic text-center mt-8">
                            No achievements yet!
                        </Text>
                    ) : (
                        badges.map((badge) => (
                            <div
                                key={badge.tagId}
                                className="flex flex-col items-center gap-2 group cursor-pointer"
                                onClick={() => setSelectedBadge(badge)}
                            >
                                <div className="w-24 h-24 rounded-full border-2 border-border overflow-hidden group-hover:border-primary group-hover:shadow-shadow transition duration-300">
                                    <img
                                        src={badge.badgeImageUrl || "https://placehold.co/96x96?text=🏆"}
                                        alt={badge.tagName}
                                        onError={handleImageError}
                                        className="w-full h-full rounded-full object-cover"
                                    />
                                </div>
                                <Text as="p" className="text-muted-foreground text-sm font-medium group-hover:text-foreground transition">
                                    {badge.tagName || "Unknown Badge"}
                                </Text>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {selectedBadge && (
                <BadgeModal badge={selectedBadge} onClose={() => setSelectedBadge(null)} />
            )}
        </div>
    );
}

function BadgeModal({ badge, onClose }) {
    const completedDate = badge.completedAt?.seconds
        ? new Date(badge.completedAt.seconds * 1000).toLocaleDateString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric'
        })
        : null;

    const handleImageError = (e) => {
        e.target.onerror = null;
        e.target.src = "https://placehold.co/150x150?text=🏆";
    };

    return (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4">
            <div className="bg-card border-2 border-black rounded-2xl max-w-md w-full shadow-shadow p-6">
                <div className="flex items-center gap-4 mb-4">
                    <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border-2 border-border">
                        <img
                            src={badge.badgeImageUrl || "https://placehold.co/64x64?text=🏆"}
                            alt={badge.tagName}
                            onError={handleImageError}
                            className="w-full h-full object-cover"
                        />
                    </div>
                    <Text as="h3" className="capitalize">{badge.tagName}</Text>
                </div>

                <Text as="p" className="text-muted-foreground mb-4">{badge.badgeDescription}</Text>

                {completedDate && (
                    <Text as="p" className="text-muted-foreground text-sm mb-6">
                        Achieved on {completedDate}
                    </Text>
                )}

                <Button variant="outline" onClick={onClose} className="w-full justify-center">
                    Close
                </Button>
            </div>
        </div>
    );
}

function ProfileEdit({ initialData, onSave, onCancel, onChangePassword }) {
    const fileInputRef = useRef(null);
    const [uploading, setUploading] = useState(false);
    const [formData, setFormData] = useState({
        name: initialData.name || "",
        username: initialData.username || "",
        bio: initialData.bio || "",
        profilePictureUrl: initialData.profilePictureUrl || ""
    });

    const handleFileChange = async (event) => {
        const file = event.target.files[0];
        if (!file) return;
        setUploading(true);
        try {
            const auth = getAuth();
            const user = auth.currentUser;
            if (!user) throw new Error("Not authenticated");
            const token = await user.getIdToken();
            const uploadData = new FormData();
            uploadData.append("file", file);
            const response = await fetch(`${import.meta.env.VITE_API_URL}/s3/upload-image`, {
                method: "POST",
                headers: { "Authorization": `Bearer ${token}` },
                body: uploadData
            });
            if (!response.ok) throw new Error("Upload failed");
            const data = await response.json();
            setFormData(prev => ({ ...prev, profilePictureUrl: data.url }));
        } catch (err) {
            console.error("Upload failed", err);
            alert("Failed to upload image: " + err.message);
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="w-full max-w-sm mx-auto space-y-8 animate-fade-in pt-12 pb-24 px-4">
            <Text as="h2" className="mb-10 text-center">Edit Profile</Text>

            <div className="flex flex-col items-center mb-12">
                <Avatar className={`w-32 h-32 mb-5 ${uploading ? 'opacity-50' : ''}`}>
                    <Avatar.Image
                        src={formData.profilePictureUrl || "https://placehold.co/150x150?text=Avatar"}
                        alt="Profile"
                    />
                    <Avatar.Fallback>{formData.name?.[0] ?? "U"}</Avatar.Fallback>
                </Avatar>

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current.click()}
                    disabled={uploading}
                >
                    {uploading ? <><Loader size="sm" className="mr-2" />Uploading...</> : "Change Photo"}
                </Button>

                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                />
            </div>

            <div className="space-y-4">
                <InputRow label="Name" value={formData.name} onChange={(val) => setFormData({ ...formData, name: val })} />
                <InputRow label="Username" value={formData.username} onChange={(val) => setFormData({ ...formData, username: val })} />
                <InputRow label="Bio" value={formData.bio} onChange={(val) => setFormData({ ...formData, bio: val })} />
            </div>

            <div className="pt-6 border-t-2 border-border">
                <div className="flex justify-between items-center">
                    <Text as="p" className="font-medium">Password</Text>
                    <Button variant="outline" size="sm" onClick={onChangePassword}>
                        Change Password
                    </Button>
                </div>
            </div>

            <div className="flex gap-4 pt-6">
                <Button variant="outline" onClick={onCancel} className="w-1/2 justify-center">
                    Cancel
                </Button>
                <Button onClick={() => onSave(formData)} className="w-1/2 justify-center">
                    Save
                </Button>
            </div>
        </div>
    );
}

function InputRow({ label, value, onChange }) {
    return (
        <div className="flex w-full justify-between items-center gap-4 py-2 border-b-2 border-border">
            <Label className="w-1/3 shrink-0">{label}</Label>
            <Input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-2/3 border-0 shadow-none text-right focus-visible:ring-0 bg-transparent"
            />
        </div>
    );
}
