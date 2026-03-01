import { useState, useEffect } from 'react';
import { generateQuizzes } from '../../services/quizService';
import { getApprovedTags } from '../../services/tagService';

function InputRow({ label, value, onChange }) {
    return (
        <div className="flex w-full justify-between items-center py-2 border-b border-gray-900">
            <span className="text-gray-400 font-medium w-1/3">{label}</span>
            <input
                type="number"
                min="1"
                max="10"
                value={value}
                onChange={(e) => {
                    const val = e.target.value;
                    // Only allow numbers between 1-10 or empty string
                    if (val === '' || (parseInt(val) >= 1 && parseInt(val) <= 10)) {
                        onChange(val);
                    }
                }}
                className="w-2/3 bg-transparent text-right text-white focus:outline-none focus:text-cyan-400 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
        </div>
    );
}

function GeneratedQuizCard({ quiz, index }) {
    return (
        <div className="bg-dark-hover border border-dark-border rounded-xl p-6">
            <div className="flex items-start justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Question {index + 1}</h3>
                <span className="px-3 py-1 bg-cyan-accent/20 text-cyan-accent text-xs font-medium rounded-full">
                    {quiz.type}
                </span>
            </div>

            <p className="text-white mb-4">{quiz.question}</p>

            <div className="space-y-2">
                {quiz.options.map((option) => (
                    <div
                        key={option.id}
                        className={`p-3 rounded-lg border ${
                            option.correct
                                ? 'bg-green-500/10 border-green-500/30 text-green-400'
                                : 'bg-dark-sidebar border-dark-border text-gray-400'
                        }`}
                    >
                        <div className="flex items-center justify-between">
                            <span>{option.text}</span>
                            {option.correct && (
                                <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                                    <path
                                        fillRule="evenodd"
                                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                        clipRule="evenodd"
                                    />
                                </svg>
                            )}
                        </div>
                        {option.justification && (
                            <p className="text-xs text-gray-500 mt-2">{option.justification}</p>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function GenerateQuizTab() {
    const [category, setCategory] = useState('');
    const [numQuestions, setNumQuestions] = useState('1');
    const [generatedQuizzes, setGeneratedQuizzes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [categories, setCategories] = useState([]);

    useEffect(() => {
        loadCategories();
    }, []);

    const loadCategories = async () => {
        try {
            const response = await getApprovedTags();
            const tags = response?.data || [];
            const tagNames = tags.map(tag => tag.tagName);
            setCategories(tagNames);
        } catch (error) {
            console.error('Error loading categories:', error);
            setCategories([]); // Empty array on error
        }
    };

    const handleGenerate = async () => {
        if (!category.trim()) {
            setError('Please select a category');
            return;
        }

        const num = parseInt(numQuestions);
        if (isNaN(num) || num < 1 || num > 10) {
            setError('Please enter a valid number between 1 and 10');
            return;
        }

        setError('');
        setLoading(true);
        setGeneratedQuizzes([]);

        try {
            const data = await generateQuizzes(category, num);
            setGeneratedQuizzes(data || []);
        } catch (err) {
            setError(err.message || 'Failed to generate quizzes');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Configuration Section */}
            <div className="bg-dark-sidebar border border-dark-border rounded-xl p-6">
                <h2 className="text-xl font-bold text-white mb-6">Quiz Generation</h2>

                {/* Preset Categories */}
                <div className="mb-6">
                    <label className="text-gray-400 font-medium mb-3 block">Select Category</label>
                    <div className="flex gap-2 flex-wrap">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                onClick={() => setCategory(cat)}
                                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                                    category === cat
                                        ? 'bg-cyan-accent text-dark-bg'
                                        : 'bg-dark-hover text-text-secondary hover:bg-white/5'
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Number of Questions */}
                <div className="mb-6">
                    <InputRow
                        label="Number of Questions"
                        value={numQuestions}
                        onChange={setNumQuestions}
                    />
                    <p className="text-xs text-gray-500 mt-2 text-right">Max: 10 questions</p>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                        {error}
                    </div>
                )}

                {/* Generate Button */}
                <button
                    onClick={handleGenerate}
                    disabled={loading}
                    className="w-full bg-cyan-accent hover:brightness-110 text-dark-bg font-bold py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? (
                        <span className="flex items-center justify-center gap-2">
                            <div className="animate-spin h-5 w-5 border-3 border-dark-bg border-t-transparent rounded-full"></div>
                            Generating...
                        </span>
                    ) : (
                        'Generate Quizzes'
                    )}
                </button>
            </div>

            {/* Generated Quizzes Display */}
            {generatedQuizzes.length > 0 && (
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-white">
                            Generated Questions ({generatedQuizzes.length})
                        </h2>
                        <span className="text-sm text-yellow-400">
                            ⚠️ This data will disappear on page refresh
                        </span>
                    </div>

                    <div className="space-y-4">
                        {generatedQuizzes.map((quiz, index) => (
                            <GeneratedQuizCard key={index} quiz={quiz} index={index} />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}