import { useState } from 'react';
import AllQuizzesTab from '../components/quiz-management/AllQuizzesTab';
import GenerateQuizTab from '../components/quiz-management/GenerateQuizTab';
import { Text } from '@/components/retroui/Text';

export default function QuizManagementPage() {
    const [activeTab, setActiveTab] = useState('all');
    const [totalQuizzes, setTotalQuizzes] = useState(null);

    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-6xl mx-auto">
                <Text as="h2" className="mb-1">Quiz Management</Text>
                {totalQuizzes !== null ? (
                    <Text as="p" className="text-muted-foreground mb-6">All quizzes ({totalQuizzes})</Text>
                ) : (
                    <div className="mb-6" />
                )}

                {/* Tabs */}
                <div className="flex gap-8 mb-6 border-b-2 border-black">
                    <button
                        onClick={() => setActiveTab('all')}
                        className={`pb-2 font-bold text-sm transition border-b-2 cursor-pointer ${
                            activeTab === 'all'
                                ? 'text-foreground border-foreground'
                                : 'text-muted-foreground border-transparent hover:text-foreground'
                        }`}
                    >
                        All Quizzes
                    </button>
                    <button
                        onClick={() => setActiveTab('generate')}
                        className={`pb-2 font-bold text-sm transition border-b-2 cursor-pointer ${
                            activeTab === 'generate'
                                ? 'text-foreground border-foreground'
                                : 'text-muted-foreground border-transparent hover:text-foreground'
                        }`}
                    >
                        Generate Quiz
                    </button>
                </div>

                {activeTab === 'all' ? <AllQuizzesTab onTotalChange={setTotalQuizzes} /> : <GenerateQuizTab />}
            </div>
        </main>
    );
}
