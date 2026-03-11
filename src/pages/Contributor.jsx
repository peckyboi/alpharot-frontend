import React, { useState, useEffect, useRef } from "react";
import { getUserProfile, saveUserProfile } from "../services/userService.js";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import ChangePasswordCard from "../components/auth/ChangePasswordCard.jsx";
import axios from "axios";
import UploadFlow from "../components/contributor/UploadFlow.jsx";
import ContributedGrid from "../components/contributor/ContributedGrid.jsx";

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

    useEffect(() =>{
        const auth = getAuth();
        const unsubscribe = onAuthStateChanged(auth, async(user) =>{
            if(user){
                setCurrUser(user);
                try{
                    const data = await getUserProfile(user.uid);
                    if(data) setProfile(data);
                    else {
                        setProfile({
                            userId: "", email: "", role: "USER", createdAt: "", lastLoginAt: "", completedQuizzes: {},
                            name: "User", username: "guest", bio: "No bio yet!", profilePictureUrl: "", achievements: [], completedCategories: []
                        });
                    }
                }catch(err){
                    console.error("Failed to load profile", err);
                }
                await fetchUploadedCount(user);
            }else{
                setProfile(null);
                setCurrUser(null);
                setUploadedCount(0);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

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

    //handle image errors with placeholder
    const handleImageError = (e) =>{
        e.target.onerror = null;
        e.target.src = "https://placehold.co/150x150/1a1a1a/666666?text=Image+Missing";
    };

    if (loading) return <div className="text-white bg-black h-screen flex items-center justify-center">Loading Contributor Dashboard...</div>;
    if (!currUser) return <div className="text-white bg-black h-screen flex items-center justify-center">Please log in to upload videos.</div>;
    if (!profile) return <div className="text-white bg-black h-screen flex items-center justify-center">User not found</div>;

    return (
        <main className="flex flex-1 flex-col items-center bg-black text-white min-h-screen w-full overflow-x-hidden">
            {viewMode === 'view' && (
                <div className="w-full max-w-3xl pt-12 animate-fade-in px-4">
                    <div className="flex gap-8">
                        <div className="rounded-full shrink-0">
                            <img src={profile.profilePictureUrl || "https://placehold.co/150x150?text=No+Photo"} alt="Profile" onError={handleImageError} className="rounded-full object-cover w-32 h-32" />
                        </div>
                        <div className="flex flex-col w-full justify-between">
                            <div>
                                <h1 className="text-4xl font-bold mb-1">{profile.name}</h1>
                                <p className="text-gray-400 text-lg mb-4">@{profile.username}</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex w-full gap-5 text-sm mt-6 mb-6 text-gray-400">
                        <span><strong className="text-white">{uploadedCount}</strong> videos uploaded </span>
                    </div>

                    <div className="pl-0 text-gray-400 italic">{profile.bio || "No bio yet!"}</div>

                    <div className="flex gap-8 mt-8 w-full border-b border-gray-800">
                        <TabButton label="Upload Videos" active={activeTab === 'upload'} onClick={() => setActiveTab('upload')} />
                        <TabButton label="Contributed" active={activeTab === 'contributed'} onClick={() => setActiveTab('contributed')} />
                    </div>

                    <div className="mt-6 pb-10 w-full flex justify-center">
                        {activeTab === 'upload' && <UploadFlow />}
                        {activeTab === 'status' && <div className="text-gray-500 animate-fade-in">Step 2: Status tracking will go here...</div>}
                        {activeTab === 'contributed' && (
                            <ContributedGrid
                                userId={currUser.uid}
                                onVideosCountChange={setUploadedCount}
                            />
                        )}
                    </div>
                </div>
            )}

            {viewMode === 'edit' && (
                <ProfileEdit initialData={profile} onSave={handleSave} onCancel={() => setViewMode('view')} onChangePassword={() => setViewMode('password')} />
            )}

            {viewMode === 'password' && (
                <ChangePasswordCard onCancel={() => setViewMode('view')} onSuccess={() => { alert("Password changed successfully!"); setViewMode('view'); }} />
            )}
        </main>
    );
}


//routing
function TabButton({ label, active, onClick }) {
    return (
        <button onClick={onClick} className={`text-lg font-bold pb-2 transition border-b-2 cursor-pointer ${active ? 'text-white border-white' : 'text-gray-500 border-transparent hover:text-gray-300'}`}>
            {label}
        </button>
    );
}

function ProfileEdit({initialData, onSave, onCancel, onChangePassword}){
    const fileInputRef = useRef(null)
    const [uploading, setUploading] = useState(false)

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
                headers: { "Authorization": `Bearer ${token}` },
                body: uploadData
            });

            if(!response.ok) {
                const errorText = await response.text();
                throw new Error(`Server Error ${response.status}: ${errorText}`);
            }

            const data = await response.json();
            setFormData(prev => ({...prev, profilePictureUrl: data.url}));
        } catch (err){
            console.error("Upload failed", err);
            alert(err.message);
        } finally{
            setUploading(false);
        }
    }

    return (
        <div className="w-full max-w-sm mx-auto space-y-8 animate-fade-in pt-12 pb-24">
            <h1 className="text-3xl font-bold mb-10 text-center">Edit Profile</h1>

            <div className="flex flex-col items-center mb-12">
                <img src={formData.profilePictureUrl || "https://placehold.co/150x150/8B2D2D/FFFFFF?text=Avatar"} alt="Profile" className={`rounded-full object-cover mb-5 w-32 h-32 border-2 border-gray-800 ${uploading ? 'opacity-50' : ''}`} />
                <button type="button" onClick={() => fileInputRef.current.click()} disabled={uploading} className="bg-transparent border border-gray-600 text-gray-300 hover:border-gray-400 px-4 py-2 rounded-full text-sm cursor-pointer transition">
                    {uploading ? "Uploading..." : "Change Photo"}
                </button>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
            </div>

            <div className="space-y-4">
                <InputRow label="Name" value={formData.name} onChange={(val) => setFormData({...formData, name: val})} />
                <InputRow label="Username" value={formData.username} onChange={(val) => setFormData({...formData, username: val})} />
                <InputRow label="Bio" value={formData.bio} onChange={(val) => setFormData({...formData, bio: val})} />
            </div>

            <div className="pt-6 border-t border-gray-800">
                <div className="flex justify-between items-center">
                    <span className="text-gray-400 font-medium">Password</span>
                    <button onClick={onChangePassword} className="text-cyan-400 text-sm hover:text-cyan-300 hover:underline cursor-pointer">Change Password</button>
                </div>
            </div>

            <div className="flex gap-4 pt-6">
                <button onClick={onCancel} className="w-1/2 bg-gray-800 text-white font-bold py-3 rounded hover:bg-gray-700 transition cursor-pointer">Cancel</button>
                <button onClick={() => onSave(formData)} className="w-1/2 bg-cyan-500 text-white font-bold py-3 rounded hover:bg-cyan-400 transition shadow-lg shadow-cyan-500/20 cursor-pointer">Save</button>
            </div>
        </div>
    );
}

function InputRow({ label, value, onChange }) {
    return (
        <div className="flex w-full justify-between items-center py-2 border-b border-gray-900">
            <span className="text-gray-400 font-medium w-1/3">{label}</span>
            <input type="text" value={value} onChange={(e) => onChange(e.target.value)} className="w-2/3 bg-transparent text-right text-white focus:outline-none focus:text-cyan-400 transition-colors" />
        </div>
    );
}