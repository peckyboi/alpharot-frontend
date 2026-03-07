import React, {useState, useEffect, useRef} from 'react';
import {getUserProfile, saveUserProfile, getUserBadges} from "../services/userService.js";
import {getAuth, onAuthStateChanged} from "firebase/auth";
import ChangePasswordCard from "../components/auth/ChangePasswordCard.jsx";

export default function UserProfilePage(){
    //global states
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState("view");
    const [currUser, setCurrentUser] = useState(null);
    const [badges, setBadges] = useState([]);

    //fetching data on load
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
                        console.warn("Profile missing on backend, falling back to empty state")
                        setProfile({
                            userId: "",
                            email: "",
                            role: "USER",
                            createdAt: "",
                            lastLoginAt: "",
                            completedQuizzes: {},
                            name: "User",
                            username: "guest",
                            bio: "No bio yet!",
                            profilePictureUrl: "",
                            achievements: [],
                            completedCategories: []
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
        })
        return () => unsubscribe();
    }, []);

    //change handler, updates user profile once save is confirmed
    const handleSave = async(updatedData) => {
        if(!currUser) return;
        const newProfile = {...profile, ...updatedData}

        try{
            await saveUserProfile(currUser.uid, newProfile);
            setProfile(newProfile);
            setViewMode("view");
        } catch {
            alert("Failed to save changes!");
        }
    };

    //loading check
    if (loading) return <div className="text-white bg-black h-screen p-10">Loading...</div>;
    if(!currUser) return <div className="text-white bg-black h-screen p-10">Please log in</div>;
    if (!profile) return <div className="text-white bg-black h-screen p-10">User not found</div>;

    //refactored to have other views as separate subcomponents
    return (
        <main className="flex flex-1 flex-col items-center bg-black text-white overflow-y-auto h-screen">

            {/* VIEW 1: Main Profile View */}
            {viewMode === 'view' && (
                <ProfileView
                    profile={profile}
                    badges={badges}
                    onEdit={() => setViewMode('edit')}
                />
            )}

            {/* VIEW 2: Edit Details (Name, Bio, etc.) */}
            {viewMode === 'edit' && (
                <ProfileEdit
                    initialData={profile}
                    onSave={handleSave}
                    onCancel={() => setViewMode('view')}
                    onChangePassword={() => setViewMode('password')}
                />
            )}

            {/* VIEW 3: Change Password Card */}
            {viewMode === 'password' && (
                <ChangePasswordCard
                    onCancel={() => setViewMode('view')}
                    onSuccess={() => {
                        alert("Password changed successfully!");
                        setViewMode('view');
                    }}
                />
            )}
        </main>
    );
}

function ProfileView({profile, badges, onEdit}){
    const [activeTab, setActiveTab] = useState('completed');
    const [selectedBadge, setSelectedBadge] = useState(null);

    //fallbacks
    const videos = profile.completedCategories || [];

    //helps when the image has an error
    const handleImageError = (e) => {
        e.target.onerror = null; // Prevents infinite loops if placeholder also fails
        e.target.src = "https://placehold.co/150x150/1a1a1a/666666?text=Image+Missing";
    };

    return (
        <div className="w-full max-w-3xl animate-fade-in pt-12">
            {/* Header */}
            <div className="flex gap-8">
                {/* Avatar */}
                <div className="rounded-full shrink-0">
                    <img
                        src={profile.profilePictureUrl || "https://placehold.co/150x150?text=No+Photo"}
                        alt="Profile"
                        className="rounded-full object-cover w-32 h-32"
                    />
                </div>
                {/* Main Information */}
                <div className="flex flex-col w-full justify-between">
                    <div>
                        <h1 className="text-4xl font-bold mb-1">{profile.name}</h1>
                        <p className="text-gray-400 text-lg mb-4">@{profile.username}</p>
                    </div>
                    {/* Swap to editing profile */}
                    <button onClick={onEdit} className="flex-1 bg-cyan-500 text-white font-bold px-6 py-2 rounded hover:bg-cyan-400 transition cursor-pointer">
                        Edit Profile
                    </button>
                </div>
            </div>

            {/* User Stats -- to be implemented later */}
            <div className="flex w-full gap-5 text-sm mt-6 mb-6 text-gray-400">
                <span><strong className="text-white">67</strong> Brainrot categories </span>
                <span><strong className="text-white">68</strong> Brainrot Terms </span>
                <span><strong className="text-white">69%</strong> Gen Alpha </span>
            </div>

            {/* User Bio */}
            <div className="pl-0 text-gray-400 italic">
                {profile.bio || "No bio yet!"}
            </div>

            {/* Tabs */}
            <div className="flex gap-8 mt-8 w-full border-b border-gray-800">
                <TabButton label="Completed" active={activeTab === 'completed'} onClick={() => setActiveTab('completed')} />
                <TabButton label="Achievements" active={activeTab === 'achievements'} onClick={() => setActiveTab('achievements')} />
            </div>

            {/* Tab Content */}
            <div className="mt-6 pb-10">
                {activeTab === 'completed' && (
                    <div className='grid grid-cols-4 gap-4'>
                        {videos.map((video) => (
                            <div key={video.categoryId} className="aspect-[3/4] bg-gray-900 rounded-xl overflow-hidden relative group border border-gray-800 cursor-pointer">
                                <img src={video.thumbnailUrl} alt={video.name} onError={handleImageError} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition duration-300" />
                                <div className="absolute inset-0 flex items-center justify-center"><span className="text-8xl drop-shadow-lg">✓</span></div>
                                <div className="absolute bottom-3 left-3 font-bold text-sm drop-shadow-md">{video.name}</div>
                            </div>
                        ))}
                    </div>
                )}

                {activeTab === 'achievements' && (
                    <div className="grid grid-cols-4 gap-6">
                        {badges.length === 0 ? (
                            <p className="col-span-4 text-gray-500 italic text-center mt-8">No achievements yet!</p>
                        ) : (
                            badges.map((badge) => (
                                <div key={badge.tagId} className="flex flex-col items-center gap-2 group cursor-pointer" onClick={() => setSelectedBadge(badge)}>
                                    <div className="w-24 h-24 rounded-full border-2 border-gray-700 overflow-hidden group-hover:border-cyan-500 group-hover:shadow-[0_0_15px_rgba(0,229,255,0.5)] transition duration-300">
                                        <img
                                            src={badge.badgeImageUrl || "https://placehold.co/96x96/1a1a1a/666666?text=🏆"}
                                            alt={badge.tagName}
                                            onError={handleImageError}
                                            className="w-full h-full rounded-full object-cover"
                                        />
                                    </div>
                                    <span className="text-gray-400 text-sm font-medium group-hover:text-white transition">{badge.tagName || "Unknown Badge"}</span>
                                </div>
                            ))
                        )}
                    </div>
                )}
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
        e.target.src = "https://placehold.co/150x150/1a1a1a/666666?text=🏆";
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-dark-sidebar border border-dark-border rounded-2xl max-w-md w-full shadow-2xl p-6">

                {/* Badge image + name */}
                <div className="flex items-center gap-4 mb-4">
                    <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border border-dark-border">
                        <img
                            src={badge.badgeImageUrl || "https://placehold.co/64x64/1a1a1a/666666?text=🏆"}
                            alt={badge.tagName}
                            onError={handleImageError}
                            className="w-full h-full object-cover"
                        />
                    </div>
                    <h2 className="text-2xl font-bold text-white capitalize">{badge.tagName}</h2>
                </div>

                {/* Description */}
                <p className="text-gray-400 mb-4">{badge.badgeDescription}</p>

                {/* Completed date */}
                {completedDate && (
                    <p className="text-gray-500 text-sm mb-6">Achieved on {completedDate}</p>
                )}

                {/* Close button */}
                <button
                    onClick={onClose}
                    className="w-full bg-dark-hover hover:bg-white/5 text-white font-medium py-3 rounded-xl transition-all cursor-pointer"
                >
                    Close
                </button>
            </div>
        </div>
    );
}

function ProfileEdit({initialData, onSave, onCancel, onChangePassword}){
    const fileInputRef = useRef(null)
    const [uploading, setUploading] = useState(false)

    //sets form data with current data immediately if it exists
    const [formData, setFormData] = useState({
        name: initialData.name || "",
        username: initialData.username || "",
        bio: initialData.bio || "",
        profilePictureUrl: initialData.profilePictureUrl || ""
    });

    const handleFileChange = async(event) => {
        const file = event.target.files[0];
        if(!file) return;

        setUploading(true);
        try{
            const auth = getAuth();
            const user = auth.currentUser;
            if (!user) throw new Error("Not authenticated");

            const token = await user.getIdToken();

            const uploadData = new FormData();
            uploadData.append("file",file);

            const API_URL = `${import.meta.env.VITE_API_URL}/s3/upload-image`;

            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`
                },
                body: uploadData
            })

            if(!response.ok) throw new Error("Upload failed");

            const data = await response.json();

            setFormData(prev => ({...prev, profilePictureUrl: data.url}))
        } catch (err){
            console.error("Upload failed", err);
            alert("Failed to upload image: " + err.message);
        } finally{
            setUploading(false);
        }
    }

    return (
        <div className="w-full max-w-sm mx-auto space-y-8 animate-fade-in pt-12 pb-24">
            <h1 className="text-3xl font-bold mb-10 text-center">Edit Profile</h1>

            <div className="flex flex-col items-center mb-12">
                {/* Profile Image Preview */}
                <img
                    src={formData.profilePictureUrl || "https://placehold.co/150x150/8B2D2D/FFFFFF?text=Avatar"}
                    alt="Profile"
                    className={`rounded-full object-cover mb-5 w-32 h-32 border-2 border-gray-800 ${uploading ? 'opacity-50' : ''}`}
                />

                {/* Upload Button */}
                <button
                    type="button"
                    onClick={() => fileInputRef.current.click()} // Trigger hidden input
                    disabled={uploading}
                    className="bg-transparent border border-gray-600 text-gray-300 hover:border-gray-400 px-4 py-2 rounded-full text-sm cursor-pointer transition"
                >
                    {uploading ? "Uploading..." : "Change Photo"}
                </button>

                {/* Hidden File Input */}
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                />
            </div>

            <div className="space-y-4">
                <InputRow label="Name" value={formData.name} onChange={(val) => setFormData({...formData, name: val})} />
                <InputRow label="Username" value={formData.username} onChange={(val) => setFormData({...formData, username: val})} />
                <InputRow label="Bio" value={formData.bio} onChange={(val) => setFormData({...formData, bio: val})} />
            </div>

            <div className="pt-6 border-t border-gray-800">
                <div className="flex justify-between items-center">
                    <span className="text-gray-400 font-medium">Password</span>
                    <button
                        onClick={onChangePassword}
                        className="text-cyan-400 text-sm hover:text-cyan-300 hover:underline cursor-pointer"
                    >
                        Change Password
                    </button>
                </div>
            </div>

            <div className="flex gap-4 pt-6">
                <button onClick={onCancel} className="w-1/2 bg-gray-800 text-white font-bold py-3 rounded hover:bg-gray-700 transition cursor-pointer">
                    Cancel
                </button>
                <button onClick={() => onSave(formData)} className="w-1/2 bg-cyan-500 text-white font-bold py-3 rounded hover:bg-cyan-400 transition shadow-lg shadow-cyan-500/20 transition cursor-pointer">
                    Save
                </button>
            </div>
        </div>
    );
}

function InputRow({ label, value, onChange }) {
    return (
        <div className="flex w-full justify-between items-center py-2 border-b border-gray-900">
            <span className="text-gray-400 font-medium w-1/3">{label}</span>
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-2/3 bg-transparent text-right text-white focus:outline-none focus:text-cyan-400 transition-colors"
            />
        </div>
    );
}

function TabButton({ label, active, onClick }) {
    return (
        <button
            onClick={onClick}
            className={`text-lg font-bold pb-2 transition border-b-2 ${active ? 'text-white border-white' : 'text-gray-500 border-transparent hover:text-gray-300'} cursor-pointer`}
        >
            {label}
        </button>
    );
}