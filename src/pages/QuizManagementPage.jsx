import { useState } from 'react';
import AllQuizzesTab from '../components/quiz-management/AllQuizzesTab';
import GenerateQuizTab from '../components/quiz-management/GenerateQuizTab';

export default function QuizManagementPage() {
    const [activeTab, setActiveTab] = useState('all'); // 'all' or 'generate'
    const [totalQuizzes, setTotalQuizzes] = useState(null);

    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-6xl mx-auto">
                <h1 className="text-3xl font-bold text-white mb-2">Quiz Management</h1>
                {totalQuizzes !== null ? (
                    <p className="text-text-secondary mb-6">All quizzes ({totalQuizzes})</p>
                ) : (
                    <div className="mb-6"></div>
                )}

                {/* Tabs */}
                <div className="flex gap-2 mb-6 border-b border-dark-border">
                    <button
                        onClick={() => setActiveTab('all')}
                        className={`px-6 py-3 font-medium transition-colors ${
                            activeTab === 'all'
                                ? 'text-cyan-accent border-b-2 border-cyan-accent'
                                : 'text-text-muted hover:text-white'
                        }`}
                    >
                        All Quizzes
                    </button>
                    <button
                        onClick={() => setActiveTab('generate')}
                        className={`px-6 py-3 font-medium transition-colors ${
                            activeTab === 'generate'
                                ? 'text-cyan-accent border-b-2 border-cyan-accent'
                                : 'text-text-muted hover:text-white'
                        }`}
                    >
                        Generate Quiz
                    </button>
                </div>

                {/* Tab Content */}
                {activeTab === 'all' ? <AllQuizzesTab onTotalChange={setTotalQuizzes} /> : <GenerateQuizTab />}
            </div>
        </main>
    );
}