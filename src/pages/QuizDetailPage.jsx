import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getQuizById, deleteQuiz } from '../services/quizService';
import { toast } from 'sonner';
import { Text } from '@/components/retroui/Text';
import { Button } from '@/components/retroui/Button';
import { Card } from '@/components/retroui/Card';
import { Loader } from '@/components/retroui/Loader';

function formatTimestamp(timestamp) {
    if (!timestamp) return 'N/A';
    let date;
    if (timestamp.seconds) {
        date = new Date(timestamp.seconds * 1000);
    } else {
        date = new Date(timestamp);
    }
    if (isNaN(date.getTime())) return 'N/A';
    return date.toLocaleString();
}

function DeleteConfirmModal({ isOpen, onClose, onConfirm, deleting }) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <Card className="max-w-md w-full">
                <Card.Header>
                    <Card.Title>Delete Quiz</Card.Title>
                </Card.Header>
                <Card.Content className="space-y-6">
                    <Text as="p" className="text-muted-foreground">
                        Are you sure you want to delete this quiz? This action cannot be undone.
                    </Text>
                    <div className="flex gap-3">
                        <Button variant="outline" onClick={onClose} disabled={deleting} className="flex-1 justify-center">
                            Cancel
                        </Button>
                        <Button onClick={onConfirm} disabled={deleting} className="flex-1 justify-center bg-red-600 hover:bg-red-700 border-red-800 text-white">
                            {deleting ? <Loader size="sm" variant="secondary" /> : 'Delete Quiz'}
                        </Button>
                    </div>
                </Card.Content>
            </Card>
        </div>
    );
}

export default function QuizDetailPage() {
    const { quizId } = useParams();
    const navigate = useNavigate();
    const [quiz, setQuiz] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        const loadQuiz = async () => {
            try {
                setLoading(true);
                const data = await getQuizById(quizId);
                setQuiz(data);
            } catch (error) {
                console.error('Error loading quiz:', error);
            } finally {
                setLoading(false);
            }
        };
        loadQuiz();
    }, [quizId]);

    const handleDelete = async () => {
        try {
            setDeleting(true);
            await deleteQuiz(quizId);
            toast.success('Quiz deleted successfully.');
            navigate('/quiz-management');
        } catch (error) {
            console.error('Error deleting quiz:', error);
            toast.error('Failed to delete quiz.', { description: error?.message });
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <main className="flex-1 overflow-y-auto p-8">
                <div className="flex items-center justify-center py-12">
                    <Loader size="lg" />
                </div>
            </main>
        );
    }

    if (!quiz) {
        return (
            <main className="flex-1 overflow-y-auto p-8">
                <div className="max-w-4xl mx-auto text-center py-12 space-y-4">
                    <Text as="h2">Quiz Not Found</Text>
                    <Button onClick={() => navigate('/quiz-management')}>
                        Back to Quiz Management
                    </Button>
                </div>
            </main>
        );
    }

    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-4xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <button
                        onClick={() => navigate('/quiz-management')}
                        className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back to Quiz Management
                    </button>

                    <Button
                        onClick={() => setShowDeleteModal(true)}
                        className="bg-red-600 hover:bg-red-700 border-red-800 text-white"
                    >
                        Delete Quiz
                    </Button>
                </div>

                {/* Quiz Details Card */}
                <Card className="w-full">
                    <Card.Header>
                        <div className="flex items-start justify-between">
                            <div>
                                <Card.Title>Quiz Details</Card.Title>
                                <Text as="p" className="text-xs text-muted-foreground mt-1">ID: {quiz.id}</Text>
                            </div>
                            <div className="flex gap-2">
                                <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-medium rounded-full border border-primary/20">
                                    {quiz.category}
                                </span>
                                <span className="px-3 py-1 bg-muted text-muted-foreground text-xs font-medium rounded-full border border-black">
                                    {quiz.type}
                                </span>
                            </div>
                        </div>
                    </Card.Header>
                    <Card.Content className="space-y-6">
                        {/* Question */}
                        <div>
                            <Text as="p" className="text-xs text-muted-foreground font-medium mb-1">Question</Text>
                            <Text as="p" className="text-lg font-medium">{quiz.question}</Text>
                        </div>

                        {/* Options */}
                        <div>
                            <Text as="p" className="text-xs text-muted-foreground font-medium mb-3">Answer Options</Text>
                            <div className="space-y-3">
                                {quiz.options?.map((option) => (
                                    <div
                                        key={option.id}
                                        className={`p-3 rounded border-2 ${
                                            option.correct
                                                ? 'bg-green-100 border-green-600 text-green-800'
                                                : 'bg-background border-black text-muted-foreground'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-medium">{option.text}</span>
                                            {option.correct && (
                                                <span className="px-2 py-0.5 bg-green-600 text-white text-xs font-bold rounded">
                                                    CORRECT
                                                </span>
                                            )}
                                        </div>
                                        {option.justification && (
                                            <Text as="p" className="text-xs mt-1">
                                                <span className="font-medium">Justification:</span> {option.justification}
                                            </Text>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </Card.Content>
                </Card>

                {/* Metadata */}
                <Card className="w-full">
                    <Card.Header>
                        <Card.Title>Metadata</Card.Title>
                    </Card.Header>
                    <Card.Content>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <Text as="p" className="text-xs text-muted-foreground">Created At</Text>
                                <Text as="p" className="font-medium">{formatTimestamp(quiz.createdAt)}</Text>
                            </div>
                            <div>
                                <Text as="p" className="text-xs text-muted-foreground">Updated At</Text>
                                <Text as="p" className="font-medium">{formatTimestamp(quiz.updatedAt)}</Text>
                            </div>
                            <div>
                                <Text as="p" className="text-xs text-muted-foreground">Quiz ID</Text>
                                <Text as="p" className="font-medium font-mono text-xs">{quiz.id}</Text>
                            </div>
                            <div>
                                <Text as="p" className="text-xs text-muted-foreground">Type</Text>
                                <Text as="p" className="font-medium">{quiz.type}</Text>
                            </div>
                        </div>
                    </Card.Content>
                </Card>
            </div>

            <DeleteConfirmModal
                isOpen={showDeleteModal}
                onClose={() => setShowDeleteModal(false)}
                onConfirm={handleDelete}
                deleting={deleting}
            />
        </main>
    );
}
