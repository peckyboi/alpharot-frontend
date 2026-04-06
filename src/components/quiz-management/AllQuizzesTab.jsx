import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllQuizzes, getQuizzesByCategory } from '../../services/quizService';
import { getApprovedTags } from '../../services/tagService';
import { Text } from '@/components/retroui/Text';
import { Button } from '@/components/retroui/Button';
import { Label } from '@/components/retroui/Label';
import { Loader } from '@/components/retroui/Loader';
import { Select } from '@/components/retroui/Select';

function formatDate(dateStr) {
    if (!dateStr) return '';
    let date;
    if (dateStr.seconds) {
        date = new Date(dateStr.seconds * 1000);
    } else {
        date = new Date(dateStr);
    }
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const year = String(date.getFullYear()).slice(2);
    return `${month}-${day}-${year}`;
}

function QuizRow({ quiz, onClick }) {
    return (
        <button
            onClick={() => onClick(quiz.id)}
            className="grid grid-cols-[2.5fr_1.2fr_0.8fr_0.8fr] gap-4 items-center px-6 py-4 bg-background rounded border-2 border-black hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none shadow-shadow transition-all cursor-pointer text-left w-full"
        >
            <div className="flex flex-col min-w-0 overflow-hidden">
                <span className="text-foreground font-medium truncate">{quiz.question}</span>
                <span className="text-xs text-muted-foreground mt-1 truncate">ID: {quiz.id}</span>
            </div>
            <span className="text-sm text-primary font-medium truncate">{quiz.category}</span>
            <span className="text-sm text-muted-foreground truncate">{quiz.type}</span>
            <span className="text-sm text-muted-foreground text-right">{formatDate(quiz.createdAt)}</span>
        </button>
    );
}

export default function AllQuizzesTab({ onTotalChange }) {
    const navigate = useNavigate();
    const [quizzes, setQuizzes] = useState([]);
    const [filteredQuizzes, setFilteredQuizzes] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [sortOrder, setSortOrder] = useState('recent');
    const [categories, setCategories] = useState(['All']);
    const [loading, setLoading] = useState(true);

    const [currentPage, setCurrentPage] = useState(0);
    const [pageSize] = useState(10);
    const [totalQuizzes, setTotalQuizzes] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [hasNext, setHasNext] = useState(false);
    const [hasPrevious, setHasPrevious] = useState(false);

    useEffect(() => { loadCategories(); }, []);
    useEffect(() => { loadQuizzes(); }, [selectedCategory, currentPage]);

    useEffect(() => {
        const sorted = [...quizzes].sort((a, b) => {
            const dateA = a.createdAt?.seconds || new Date(a.createdAt).getTime() / 1000 || 0;
            const dateB = b.createdAt?.seconds || new Date(b.createdAt).getTime() / 1000 || 0;
            return sortOrder === 'recent' ? dateB - dateA : dateA - dateB;
        });
        setFilteredQuizzes(sorted);
    }, [sortOrder, quizzes]);

    useEffect(() => {
        if (onTotalChange && totalQuizzes > 0) onTotalChange(totalQuizzes);
    }, [totalQuizzes, onTotalChange]);

    const loadCategories = async () => {
        try {
            const response = await getApprovedTags();
            const tags = response?.data || [];
            setCategories(['All', ...tags.map(tag => tag.tagName)]);
        } catch {
            setCategories(['All', 'Slang', 'Pop Culture', 'Gaming', 'Memes', 'Gen Alpha']);
        }
    };

    const loadQuizzes = async () => {
        try {
            setLoading(true);
            const data = selectedCategory === 'All'
                ? await getAllQuizzes(currentPage, pageSize)
                : await getQuizzesByCategory(selectedCategory, currentPage, pageSize);
            setQuizzes(data.quizzes || []);
            setCurrentPage(data.currentPage || 0);
            setTotalQuizzes(data.totalQuizzes || 0);
            setTotalPages(data.totalPages || 0);
            setHasNext(data.hasNext || false);
            setHasPrevious(data.hasPrevious || false);
        } catch (error) {
            console.error('Error loading quizzes:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleQuizClick = (quizId) => navigate(`/quiz-management/${quizId}`);

    const handlePageChange = (newPage) => {
        setCurrentPage(newPage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader size="lg" />
            </div>
        );
    }

    return (
        <div>
            {/* Filters */}
            <div className="mb-6 flex items-center gap-6 flex-wrap">
                <div className="flex items-center gap-3">
                    <Label>Filter by Category:</Label>
                    <Select value={selectedCategory} onValueChange={(val) => { setSelectedCategory(val); setCurrentPage(0); }}>
                        <Select.Trigger>
                            <Select.Value />
                        </Select.Trigger>
                        <Select.Content style={{ maxHeight: '300px', overflowY: 'auto' }}>
                            {categories.map((cat) => (
                                <Select.Item key={cat} value={cat}>{cat}</Select.Item>
                            ))}
                        </Select.Content>
                    </Select>
                </div>

                <div className="flex items-center gap-3">
                    <Label>Sort by:</Label>
                    <Select value={sortOrder} onValueChange={setSortOrder}>
                        <Select.Trigger>
                            <Select.Value />
                        </Select.Trigger>
                        <Select.Content>
                            <Select.Item value="recent">Most Recent</Select.Item>
                            <Select.Item value="oldest">Oldest First</Select.Item>
                        </Select.Content>
                    </Select>
                </div>
            </div>

            {/* Table */}
            <div className="rounded border-2 border-black overflow-hidden">
                <div className="grid grid-cols-[2.5fr_1.2fr_0.8fr_0.8fr] gap-4 px-6 py-3 bg-muted border-b-2 border-black">
                    <Text as="p" className="text-muted-foreground text-sm font-medium">Question</Text>
                    <Text as="p" className="text-muted-foreground text-sm font-medium">Category</Text>
                    <Text as="p" className="text-muted-foreground text-sm font-medium">Type</Text>
                    <Text as="p" className="text-muted-foreground text-sm font-medium text-right">Date Created</Text>
                </div>

                <div className="flex flex-col gap-2 p-3 bg-background">
                    {filteredQuizzes.length === 0 ? (
                        <div className="text-center py-8">
                            <Text as="p" className="text-muted-foreground">No quizzes found</Text>
                        </div>
                    ) : (
                        filteredQuizzes.map((quiz) => (
                            <QuizRow key={quiz.id} quiz={quiz} onClick={handleQuizClick} />
                        ))
                    )}
                </div>
            </div>

            {/* Pagination */}
            <div className="mt-4 flex justify-center items-center gap-2">
                <Button
                    variant="outline"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={!hasPrevious}
                >
                    Previous
                </Button>

                <div className="flex gap-1">
                    {[...Array(totalPages || 1)].map((_, index) => (
                        <Button
                            key={index}
                            variant={currentPage === index ? 'default' : 'outline'}
                            onClick={() => handlePageChange(index)}
                            className="w-10 h-10 p-0 justify-center"
                        >
                            {index + 1}
                        </Button>
                    ))}
                </div>

                <Button
                    variant="outline"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={!hasNext}
                >
                    Next
                </Button>
            </div>
        </div>
    );
}