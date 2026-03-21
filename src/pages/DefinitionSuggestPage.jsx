import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/retroui/Button';
import { Card } from '@/components/retroui/Card';
import { Text } from '@/components/retroui/Text';
import { Input } from '@/components/retroui/Input';
import { toast } from 'sonner';
import { submitSuggestedDefinition, submitTagExample } from '../services/dictionaryService';

const MAX_DEFINITION_LENGTH = 300;

export default function DefinitionSuggestPage() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [submissionType, setSubmissionType] = useState('definition');
    const [definition, setDefinition] = useState('');
    const [example, setExample] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            if (submissionType === 'definition') {
                if (!definition.trim()) {
                    throw new Error('Please provide a definition.');
                }
                if (definition.trim().length > MAX_DEFINITION_LENGTH) {
                    throw new Error(`Definition must be ${MAX_DEFINITION_LENGTH} characters or less.`);
                }
                await submitSuggestedDefinition(id, definition.trim());
            }

            if (submissionType === 'example') {
                if (!example.trim()) {
                    throw new Error('Please provide an example.');
                }
                await submitTagExample(id, example.trim());
            }

            toast.success('Submitted for review', {
                description: `Your ${submissionType} has been submitted successfully.`,
            });
            setDefinition('');
            setExample('');
            navigate(`/definition/${id}`);
        } catch (err) {
            const message = err.message || 'Failed to submit suggestion';
            setError(message);
            toast.error('Submission failed', {
                description: message,
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="flex-1 overflow-y-auto min-h-screen bg-background p-8">
            <div className="max-w-3xl mx-auto">
                <Button variant="outline" size="sm" className="gap-2 mb-6" onClick={() => navigate(`/definition/${id}`)}>
                    <ArrowLeft className="w-4 h-4" />
                    Back to Definition
                </Button>

                <Card className="rounded-xl border-2 border-black shadow-none">
                    <Card.Content className="p-6 md:p-8">
                        <Text as="h2" className="text-4xl font-black mb-4">Suggest Definition / Example</Text>
                        <Text as="p" className="text-muted-foreground mb-6">
                            Your submission will be reviewed before being shown publicly.
                        </Text>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div className="space-y-2">
                                <Text as="p" className="font-semibold">What are you submitting?</Text>
                                <div className="flex flex-wrap gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setSubmissionType('definition')}
                                        className={`px-4 py-2 rounded border-2 border-black text-sm font-semibold ${submissionType === 'definition' ? 'bg-primary text-primary-foreground' : 'bg-background'}`}
                                    >
                                        Definition
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSubmissionType('example')}
                                        className={`px-4 py-2 rounded border-2 border-black text-sm font-semibold ${submissionType === 'example' ? 'bg-primary text-primary-foreground' : 'bg-background'}`}
                                    >
                                        Example
                                    </button>
                                </div>
                            </div>

                            {submissionType === 'definition' ? (
                                <div className="space-y-2">
                                    <Text as="p" className="font-semibold">Definition</Text>
                                    <textarea
                                        value={definition}
                                        onChange={(e) => setDefinition(e.target.value)}
                                        rows={5}
                                        maxLength={MAX_DEFINITION_LENGTH}
                                        placeholder="Write a clear definition..."
                                        className="w-full rounded border-2 border-black px-4 py-2.5 text-sm bg-background focus:outline-none resize-none"
                                    />
                                    <Text as="p" className="text-xs text-muted-foreground text-right">
                                        {definition.length}/{MAX_DEFINITION_LENGTH}
                                    </Text>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <Text as="p" className="font-semibold">Example</Text>
                                    <Input
                                        value={example}
                                        onChange={(e) => setExample(e.target.value)}
                                        placeholder="Write an example sentence..."
                                    />
                                </div>
                            )}

                            {error && <Text as="p" className="text-red-500 text-sm">{error}</Text>}
                            <div className="flex justify-end">
                                <Button type="submit" disabled={submitting}>
                                    {submitting ? 'Submitting...' : 'Submit for Review'}
                                </Button>
                            </div>
                        </form>
                    </Card.Content>
                </Card>
            </div>
        </main>
    );
}
