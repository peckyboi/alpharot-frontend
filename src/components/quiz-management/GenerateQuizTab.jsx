import { useState, useEffect } from 'react';
import { generateQuizzes } from '../../services/quizService';
import { getApprovedTags } from '../../services/tagService';
import { Text } from '@/components/retroui/Text';
import { Button } from '@/components/retroui/Button';
import { Card } from '@/components/retroui/Card';
import { Alert } from '@/components/retroui/Alert';
import { Label } from '@/components/retroui/Label';
import { Loader } from '@/components/retroui/Loader';

function InputRow({ label, value, onChange }) {
    return (
        <div className="flex w-full justify-between items-center py-2 border-b-2 border-black">
            <Label className="w-1/3">{label}</Label>
            <input
                type="number"
                min="1"
                max="10"
                value={value}
                onChange={(e) => {
                    const val = e.target.value;
                    if (val === '' || (parseInt(val) >= 1 && parseInt(val) <= 10)) {
                        onChange(val);
                    }
                }}
                className="w-2/3 bg-transparent text-right text-foreground focus:outline-none focus:text-primary transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
        </div>
    );
}

function GeneratedQuizCard({ quiz, index }) {
    return (
        <Card className="w-full">
            <Card.Header>
                <div className="flex items-start justify-between">
                    <Card.Title>Question {index + 1}</Card.Title>
                    <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-medium rounded-full border border-primary/20">
                        {quiz.type}
                    </span>
                </div>
            </Card.Header>
            <Card.Content className="space-y-3">
                <Text as="p" className="font-medium">{quiz.question}</Text>

                <div className="space-y-2 pt-1">
                    {quiz.options.map((option) => (
                        <div
                            key={option.id}
                            className={`p-3 rounded border-2 ${
                                option.correct
                                    ? 'bg-green-100 border-green-600 text-green-800'
                                    : 'bg-background border-black text-muted-foreground'
                            }`}
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-sm">{option.text}</span>
                                {option.correct && (
                                    <svg className="w-4 h-4 text-green-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                )}
                            </div>
                            {option.justification && (
                                <Text as="p" className="text-xs text-muted-foreground mt-1">{option.justification}</Text>
                            )}
                        </div>
                    ))}
                </div>
            </Card.Content>
        </Card>
    );
}

export default function GenerateQuizTab() {
    const [category, setCategory] = useState('');
    const [numQuestions, setNumQuestions] = useState('1');
    const [generatedQuizzes, setGeneratedQuizzes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [categories, setCategories] = useState([]);

    useEffect(() => { loadCategories(); }, []);

    const loadCategories = async () => {
        try {
            const response = await getApprovedTags();
            const tags = response?.data || [];
            setCategories(tags.map(tag => tag.tagName));
        } catch {
            setCategories([]);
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
            {/* Configuration */}
            <Card className="w-full">
                <Card.Header>
                    <Card.Title>Quiz Generation</Card.Title>
                </Card.Header>
                <Card.Content className="space-y-6">
                    {/* Category */}
                    <div>
                        <Label className="mb-3 block">Select Category</Label>
                        <div className="flex gap-2 flex-wrap">
                            {categories.map((cat) => (
                                <Button
                                    key={cat}
                                    variant={category === cat ? 'default' : 'outline'}
                                    onClick={() => setCategory(cat)}
                                    className="text-sm"
                                >
                                    {cat}
                                </Button>
                            ))}
                        </div>
                    </div>

                    {/* Number of Questions */}
                    <div>
                        <InputRow label="Number of Questions" value={numQuestions} onChange={setNumQuestions} />
                        <Text as="p" className="text-xs text-muted-foreground mt-1 text-right">Max: 10 questions</Text>
                    </div>

                    {error && (
                        <Alert status="error">
                            <Alert.Description className="text-red-800">{error}</Alert.Description>
                        </Alert>
                    )}

                    <Button
                        onClick={handleGenerate}
                        disabled={loading}
                        className="w-full justify-center"
                    >
                        {loading ? <Loader size="sm" variant="secondary" /> : 'Generate Quizzes'}
                    </Button>
                </Card.Content>
            </Card>

            {/* Results */}
            {generatedQuizzes.length > 0 && (
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <Text as="h4">Generated Questions ({generatedQuizzes.length})</Text>
                        <Alert status="warning" className="py-1 px-3 w-auto">
                            <Alert.Description className="text-yellow-800 text-xs">
                                This data will disappear on page refresh
                            </Alert.Description>
                        </Alert>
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
