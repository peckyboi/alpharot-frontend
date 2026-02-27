import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getQuizById, deleteQuiz } from '../services/quizService';

// Helper to format Firestore timestamp
function formatTimestamp(timestamp) {
    if (!timestamp) return 'N/A';

    let date;
    if (timestamp.seconds) {
        date = new Date(timestamp.seconds * 1000);
    } else {
        date = new Date(timestamp);
    }

    return date.toLocaleString();
}

function DeleteConfirmModal({ isOpen, onClose, onConfirm, deleting }) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-dark-sidebar border border-dark-border rounded-2xl max-w-md w-full shadow-2xl p-6">
                <h2 className="text-2xl font-bold text-white mb-4">Delete Quiz</h2>
                <p className="text-gray-400 mb-6">
                    Are you sure you want to delete this quiz? This action cannot be undone.
                </p>

                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        disabled={deleting}
                        className="flex-1 bg-dark-hover hover:bg-white/5 text-white font-medium py-3 rounded-xl transition-all disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={deleting}
                        className="flex-1 bg-red-600/80 hover:bg-red-600 text-white font-medium py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {deleting ? 'Deleting...' : 'Delete Quiz'}
                    </button>
                </div>
            </div>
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
        loadQuiz();
    }, [quizId]);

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

    const handleDelete = async () => {
        try {
            setDeleting(true);
            await deleteQuiz(quizId);
            navigate('/quiz-management');
        } catch (error) {
            console.error('Error deleting quiz:', error);
            alert('Failed to delete quiz');
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <main className="flex-1 overflow-y-auto p-8">
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin h-8 w-8 border-4 border-gray-600 border-t-cyan-400 rounded-full"></div>
                </div>
            </main>
        );
    }

    if (!quiz) {
        return (
            <main className="flex-1 overflow-y-auto p-8">
                <div className="max-w-4xl mx-auto text-center py-12">
                    <h2 className="text-2xl font-bold text-white mb-4">Quiz Not Found</h2>
                    <button
                        onClick={() => navigate('/quiz-management')}
                        className="bg-cyan-accent hover:brightness-110 text-dark-bg font-bold px-6 py-3 rounded-xl transition-all"
                    >
                        Back to Quiz Management
                    </button>
                </div>
            </main>
        );
    }

    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <button
                        onClick={() => navigate('/quiz-management')}
                        className="text-cyan-accent hover:underline flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back to Quiz Management
                    </button>

                    <button
                        onClick={() => setShowDeleteModal(true)}
                        className="bg-red-600/80 hover:bg-red-600 text-white font-medium px-4 py-2 rounded-lg transition-all text-sm"
                    >
                        Delete Quiz
                    </button>
                </div>

                {/* Quiz Details Card */}
                <div className="bg-dark-sidebar border border-dark-border rounded-xl p-6 mb-6">
                    <div className="flex items-start justify-between mb-6">
                        <div>
                            <h1 className="text-3xl font-bold text-white mb-2">Quiz Details</h1>
                            <p className="text-gray-400">ID: {quiz.id}</p>
                        </div>
                        <div className="flex gap-2">
                            <span className="px-3 py-1 bg-cyan-accent/20 text-cyan-accent text-sm font-medium rounded-full">
                                {quiz.category}
                            </span>
                            <span className="px-3 py-1 bg-purple-500/20 text-purple-400 text-sm font-medium rounded-full">
                                {quiz.type}
                            </span>
                        </div>
                    </div>

                    {/* Question */}
                    <div className="mb-6">
                        <h2 className="text-gray-400 font-medium mb-2">Question</h2>
                        <p className="text-white text-lg">{quiz.question}</p>
                    </div>

                    {/* Options */}
                    <div>
                        <h2 className="text-gray-400 font-medium mb-3">Answer Options</h2>
                        <div className="space-y-3">
                            {quiz.options?.map((option) => (
                                <div
                                    key={option.id}
                                    className={`p-4 rounded-lg border ${
                                        option.correct
                                            ? 'bg-green-500/10 border-green-500/30'
                                            : 'bg-dark-hover border-dark-border'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <span className={`font-medium ${option.correct ? 'text-green-400' : 'text-white'}`}>
                                            {option.text}
                                        </span>
                                        {option.correct && (
                                            <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs font-bold rounded">
                                                CORRECT
                                            </span>
                                        )}
                                    </div>
                                    {option.justification && (
                                        <p className="text-sm text-gray-400 mt-2">
                                            <span className="font-medium">Justification:</span> {option.justification}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Metadata */}
                <div className="bg-dark-sidebar border border-dark-border rounded-xl p-6">
                    <h2 className="text-xl font-bold text-white mb-4">Metadata</h2>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <span className="text-gray-400">Created At:</span>
                            <p className="text-white font-medium">
                                {formatTimestamp(quiz.createdAt)}
                            </p>
                        </div>
                        <div>
                            <span className="text-gray-400">Updated At:</span>
                            <p className="text-white font-medium">
                                {formatTimestamp(quiz.updatedAt)}
                            </p>
                        </div>
                        <div>
                            <span className="text-gray-400">Quiz ID:</span>
                            <p className="text-white font-medium font-mono text-xs">
                                {quiz.id}
                            </p>
                        </div>
                        <div>
                            <span className="text-gray-400">Type:</span>
                            <p className="text-white font-medium">
                                {quiz.type}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            <DeleteConfirmModal
                isOpen={showDeleteModal}
                onClose={() => setShowDeleteModal(false)}
                onConfirm={handleDelete}
                deleting={deleting}
            />
        </main>
    );
}