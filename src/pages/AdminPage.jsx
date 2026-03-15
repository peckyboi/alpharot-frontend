import React, { useState } from 'react';
import { inviteModerator } from '../services/adminService';
import { Text } from '@/components/retroui/Text';
import { Input } from '@/components/retroui/Input';
import { Label } from '@/components/retroui/Label';
import { Button } from '@/components/retroui/Button';
import { Card } from '@/components/retroui/Card';
import { Alert } from '@/components/retroui/Alert';
import { Loader } from '@/components/retroui/Loader';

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
        <main className="flex flex-1 flex-col items-center overflow-y-auto h-full">
            <div className="w-full max-w-3xl animate-fade-in pt-12 pb-24 px-6">

                {/* Header */}
                <div className="mb-10">
                    <Text as="h2" className="mb-2">Admin Panel</Text>
                    <Text as="p" className="text-muted-foreground">Invite new moderators to the platform</Text>
                </div>

                {/* Invitation Card */}
                <Card className="w-full mb-6">
                    <Card.Header>
                        <Card.Title>Invite Moderator</Card.Title>
                    </Card.Header>
                    <Card.Content className="space-y-6">
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="email">
                                    Email Address <span className="text-muted-foreground font-normal">(must NOT have an existing account)</span>
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="newmoderator@example.com"
                                    disabled={loading}
                                />
                                <Text as="p" className="text-xs text-muted-foreground">
                                    This person will receive an invitation email and become a moderator when they sign up
                                </Text>
                            </div>

                            <Button
                                type="submit"
                                disabled={loading}
                                className="w-full justify-center"
                            >
                                {loading ? <Loader size="sm" variant="secondary" /> : 'Send Moderator Invitation'}
                            </Button>
                        </form>

                        {message && (
                            <Alert status="success">
                                <Alert.Title>Invitation Sent</Alert.Title>
                                <Alert.Description className="text-green-800">
                                    <p>{message}</p>
                                    <p className="mt-1">They will automatically become a moderator when they create their account.</p>
                                </Alert.Description>
                            </Alert>
                        )}

                        {error && (
                            <Alert status="error">
                                <Alert.Description className="text-red-800">{error}</Alert.Description>
                            </Alert>
                        )}
                    </Card.Content>
                </Card>

                {/* How It Works */}
                <Card className="w-full mb-6">
                    <Card.Header>
                        <Card.Title>How Moderator Invitations Work</Card.Title>
                    </Card.Header>
                    <Card.Content>
                        <ol className="space-y-3 text-sm text-muted-foreground">
                            <li className="flex gap-3">
                                <span className="font-bold text-foreground">1.</span>
                                <span>You enter the email of someone who does NOT have an account yet</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="font-bold text-foreground">2.</span>
                                <span>They receive an invitation email with sign-up instructions</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="font-bold text-foreground">3.</span>
                                <span>When they create their account using that email, they automatically become a moderator</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="font-bold text-foreground">4.</span>
                                <span>They can immediately access all moderator features</span>
                            </li>
                        </ol>
                    </Card.Content>
                </Card>

                {/* Important Notice */}
                <Alert status="warning">
                    <Alert.Title>Important Restrictions</Alert.Title>
                    <Alert.Description className="text-yellow-800">
                        <ul className="space-y-1">
                            <li>• You can ONLY invite people who don't have accounts yet</li>
                            <li>• If someone already has an account, the invitation will be rejected</li>
                            <li>• Make sure to use the exact email they will sign up with</li>
                        </ul>
                    </Alert.Description>
                </Alert>

            </div>
        </main>
    );
}
