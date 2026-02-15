import React, { useState } from 'react';
import { assignModeratorRole } from '../services/adminService';

export default function AdminPage() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!email) {
            setError('Please enter an email address');
            return;
        }

        setLoading(true);
        setMessage('');
        setError('');

        try {
            const result = await assignModeratorRole(email);

            if (result.success) {
                setMessage(result.message);
                setEmail('');
            } else {
                setError(result.error);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="flex flex-1 flex-col items-center bg-black text-white overflow-y-auto h-screen">
            <div className="w-full max-w-xl animate-fade-in pt-12 pb-24 px-6">

                {/* Header */}
                <div className="mb-10">
                    <h1 className="text-4xl font-bold mb-2">Admin Panel</h1>
                    <p className="text-gray-400 text-lg">Manage user roles and permissions</p>
                </div>

                {/* Role Assignment Card */}
                <div className="bg-gray-900 rounded-lg p-8 mb-6">
                    <h2 className="text-2xl font-bold mb-6">Assign Moderator Role</h2>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Email Input */}
                        <div className="space-y-2">
                            <label htmlFor="email" className="block text-gray-400 text-sm font-medium">
                                User Email
                            </label>
                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="user@example.com"
                                disabled={loading}
                                className="w-full bg-black border border-gray-700 text-white px-4 py-3 rounded focus:outline-none focus:border-cyan-500 transition-colors disabled:opacity-50"
                            />
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-cyan-500 text-white font-bold py-3 rounded hover:bg-cyan-400 transition shadow-lg shadow-cyan-500/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                            {loading ? 'Assigning Role...' : 'Assign Moderator Role'}
                        </button>
                    </form>

                    {/* Success Message */}
                    {message && (
                        <div className="mt-6 p-4 bg-green-900/30 border border-green-700 rounded">
                            <div className="flex items-start gap-3">
                                <svg className="w-5 h-5 text-green-400 mt-0.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                </svg>
                                <div className="flex-1">
                                    <p className="text-green-400 font-medium">{message}</p>
                                    <p className="text-green-300 text-sm mt-1">Email notification sent to user</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Error Message */}
                    {error && (
                        <div className="mt-6 p-4 bg-red-900/30 border border-red-700 rounded">
                            <div className="flex items-start gap-3">
                                <svg className="w-5 h-5 text-red-400 mt-0.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                </svg>
                                <p className="text-red-400 font-medium flex-1">{error}</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Important Notice */}
                <div className="bg-yellow-900/20 border border-yellow-700/50 rounded-lg p-6">
                    <div className="flex items-start gap-3">
                        <svg className="w-6 h-6 text-yellow-400 mt-0.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        <div className="flex-1">
                            <h3 className="text-yellow-400 font-bold mb-2">Important Notice</h3>
                            <p className="text-yellow-300 text-sm leading-relaxed">
                                After role assignment, the user must log out and log back in for the new role to take effect.
                                This is required for Firebase Auth token refresh.
                            </p>
                        </div>
                    </div>
                </div>

            </div>
        </main>
    );
}
