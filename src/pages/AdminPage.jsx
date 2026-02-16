import React, { useState } from 'react';
import { inviteModerator } from '../services/adminService';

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
            const result = await inviteModerator(email);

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
                    <p className="text-gray-400 text-lg">Invite new moderators to the platform</p>
                </div>

                {/* Invitation Card */}
                <div className="bg-gray-900 rounded-lg p-8 mb-6">
                    <h2 className="text-2xl font-bold mb-6">Invite Moderator</h2>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Email Input */}
                        <div className="space-y-2">
                            <label htmlFor="email" className="block text-gray-400 text-sm font-medium">
                                Email Address (must NOT have an existing account)
                            </label>
                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="newmoderator@example.com"
                                disabled={loading}
                                className="w-full bg-black border border-gray-700 text-white px-4 py-3 rounded focus:outline-none focus:border-cyan-500 transition-colors disabled:opacity-50"
                            />
                            <p className="text-gray-500 text-xs">
                                This person will receive an invitation email and become a moderator when they sign up
                            </p>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-cyan-500 text-white font-bold py-3 rounded hover:bg-cyan-400 transition shadow-lg shadow-cyan-500/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                            {loading ? 'Sending Invitation...' : 'Send Moderator Invitation'}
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
                                    <p className="text-green-300 text-sm mt-1">They will automatically become a moderator when they create their account</p>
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

                {/* How It Works */}
                <div className="bg-gray-900 rounded-lg p-6 mb-6">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                        <svg className="w-5 h-5 text-cyan-400" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                        </svg>
                        How Moderator Invitations Work
                    </h3>
                    <ol className="space-y-3 text-gray-400 text-sm">
                        <li className="flex gap-3">
                            <span className="text-cyan-400 font-bold">1.</span>
                            <span>You enter the email of someone who does NOT have an account yet</span>
                        </li>
                        <li className="flex gap-3">
                            <span className="text-cyan-400 font-bold">2.</span>
                            <span>They receive an invitation email with sign-up instructions</span>
                        </li>
                        <li className="flex gap-3">
                            <span className="text-cyan-400 font-bold">3.</span>
                            <span>When they create their account using that email, they automatically become a moderator</span>
                        </li>
                        <li className="flex gap-3">
                            <span className="text-cyan-400 font-bold">4.</span>
                            <span>They can immediately access all moderator features</span>
                        </li>
                    </ol>
                </div>

                {/* Important Notice */}
                <div className="bg-yellow-900/20 border border-yellow-700/50 rounded-lg p-6">
                    <div className="flex items-start gap-3">
                        <svg className="w-6 h-6 text-yellow-400 mt-0.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        <div className="flex-1">
                            <h3 className="text-yellow-400 font-bold mb-2">Important Restrictions</h3>
                            <ul className="text-yellow-300 text-sm leading-relaxed space-y-1">
                                <li>• You can ONLY invite people who don't have accounts yet</li>
                                <li>• If someone already has an account, the invitation will be rejected</li>
                                <li>• Make sure to use the exact email they will sign up with</li>
                            </ul>
                        </div>
                    </div>
                </div>

            </div>
        </main>
    );
}
