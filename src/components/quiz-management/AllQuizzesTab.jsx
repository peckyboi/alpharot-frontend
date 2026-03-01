import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllQuizzes, getQuizzesByCategory } from '../../services/quizService';
import { getApprovedTags } from '../../services/tagService';

function formatDate(dateStr) {
    if (!dateStr) return '';

    // Handle Firestore timestamp format {seconds, nanos}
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
            className="grid grid-cols-[2.5fr_1.2fr_0.8fr_0.8fr] gap-4 items-center px-6 py-4 bg-dark-hover rounded-xl hover:bg-white/5 transition cursor-pointer text-left w-full border border-dark-border"
        >
            <div className="flex flex-col min-w-0 overflow-hidden">
                <span className="text-white font-medium truncate">{quiz.question}</span>
                <span className="text-xs text-text-muted mt-1 truncate">ID: {quiz.id}</span>
            </div>
            <span className="text-sm text-cyan-accent font-medium truncate">{quiz.category}</span>
            <span className="text-sm text-text-muted truncate">{quiz.type}</span>
            <span className="text-sm text-text-muted text-right">{formatDate(quiz.createdAt)}</span>
        </button>
    );
}

export default function AllQuizzesTab({ onTotalChange }) {
    const navigate = useNavigate();
    const [quizzes, setQuizzes] = useState([]);
    const [filteredQuizzes, setFilteredQuizzes] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [sortOrder, setSortOrder] = useState('recent'); // 'recent' or 'oldest'
    const [categories, setCategories] = useState(['All']);
    const [loading, setLoading] = useState(true);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(0);
    const [pageSize] = useState(10);
    const [totalQuizzes, setTotalQuizzes] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [hasNext, setHasNext] = useState(false);
    const [hasPrevious, setHasPrevious] = useState(false);

    useEffect(() => {
        loadCategories();
    }, []);

    useEffect(() => {
        loadQuizzes();
    }, [selectedCategory, currentPage]);

    useEffect(() => {
        // Sort the fetched quizzes on client side
        const sorted = [...quizzes].sort((a, b) => {
            const dateA = a.createdAt?.seconds || new Date(a.createdAt).getTime() / 1000 || 0;
            const dateB = b.createdAt?.seconds || new Date(b.createdAt).getTime() / 1000 || 0;

            return sortOrder === 'recent' ? dateB - dateA : dateA - dateB;
        });

        setFilteredQuizzes(sorted);
    }, [sortOrder, quizzes]);

    useEffect(() => {
        // Notify parent of total quizzes count (only when loaded, not initial 0)
        if (onTotalChange && totalQuizzes > 0) {
            onTotalChange(totalQuizzes);
        }
    }, [totalQuizzes, onTotalChange]);

    const loadCategories = async () => {
        try {
            const response = await getApprovedTags();
            // getApprovedTags returns axios response, extract data array
            const tags = response?.data || [];
            const tagNames = tags.map(tag => tag.tagName);
            setCategories(['All', ...tagNames]);
        } catch (error) {
            console.error('Error loading categories:', error);
            // Fallback to default categories
            setCategories(['All', 'Slang', 'Pop Culture', 'Gaming', 'Memes', 'Gen Alpha']);
        }
    };

    const loadQuizzes = async () => {
        try {
            setLoading(true);
            let data;

            if (selectedCategory === 'All') {
                data = await getAllQuizzes(currentPage, pageSize);
            } else {
                data = await getQuizzesByCategory(selectedCategory, currentPage, pageSize);
            }

            // Handle pagination response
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

    const handleQuizClick = (quizId) => {
        navigate(`/quiz-management/${quizId}`);
    };

    const handlePageChange = (newPage) => {
        setCurrentPage(newPage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="animate-spin h-8 w-8 border-4 border-gray-600 border-t-cyan-400 rounded-full"></div>
            </div>
        );
    }

    return (
        <div>
            {/* Filters */}
            <div className="mb-6 flex items-center gap-6">
                {/* Category Filter */}
                <div className="flex items-center gap-3">
                    <label htmlFor="category-filter" className="text-sm text-text-secondary">
                        Filter by Category:
                    </label>
                    <div className="relative">
                        <select
                            id="category-filter"
                            value={selectedCategory}
                            onChange={(e) => {
                                setSelectedCategory(e.target.value);
                                setCurrentPage(0); // Reset to first page when category changes
                            }}
                            className="appearance-none bg-dark-sidebar border-2 border-dark-border rounded-lg pl-4 pr-10 py-1.5 text-white font-medium focus:outline-none focus:border-cyan-accent transition-colors cursor-pointer hover:border-gray-600 min-w-[180px]"
                        >
                            {categories.map((cat) => (
                                <option key={cat} value={cat} className="bg-dark-sidebar text-white">
                                    {cat}
                                </option>
                            ))}
                        </select>
                        {/* Custom dropdown arrow */}
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-400">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Sort Filter */}
                <div className="flex items-center gap-3">
                    <label htmlFor="sort-filter" className="text-sm text-text-secondary">
                        Sort by:
                    </label>
                    <div className="relative">
                        <select
                            id="sort-filter"
                            value={sortOrder}
                            onChange={(e) => setSortOrder(e.target.value)}
                            className="appearance-none bg-dark-sidebar border-2 border-dark-border rounded-lg pl-4 pr-10 py-1.5 text-white font-medium focus:outline-none focus:border-cyan-accent transition-colors cursor-pointer hover:border-gray-600 min-w-[180px]"
                        >
                            <option value="recent" className="bg-dark-sidebar text-white">
                                Most Recent
                            </option>
                            <option value="oldest" className="bg-dark-sidebar text-white">
                                Oldest First
                            </option>
                        </select>
                        {/* Custom dropdown arrow */}
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-400">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </div>
                    </div>
                </div>
            </div>

            {/* Quizzes Table */}
            <div className="rounded-xl overflow-hidden border border-dark-border">
                {/* Header */}
                <div className="grid grid-cols-[2.5fr_1.2fr_0.8fr_0.8fr] gap-4 px-6 py-3 bg-dark-sidebar border-b border-dark-border">
                    <span className="text-text-muted text-sm font-medium">Question</span>
                    <span className="text-text-muted text-sm font-medium">Category</span>
                    <span className="text-text-muted text-sm font-medium">Type</span>
                    <span className="text-text-muted text-sm font-medium text-right">Date Created</span>
                </div>

                {/* Rows */}
                <div className="flex flex-col gap-2 p-3 bg-dark-sidebar">
                    {filteredQuizzes.length === 0 ? (
                        <div className="text-center py-8 text-text-muted">
                            No quizzes found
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
                <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={!hasPrevious}
                    className="px-4 py-2 bg-dark-hover border border-dark-border rounded-lg text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/5 transition-colors"
                >
                    Previous
                </button>

                <div className="flex gap-1">
                    {[...Array(totalPages || 1)].map((_, index) => (
                        <button
                            key={index}
                            onClick={() => handlePageChange(index)}
                            className={`w-10 h-10 rounded-lg font-medium transition-colors ${
                                currentPage === index
                                    ? 'bg-cyan-accent text-dark-bg'
                                    : 'bg-dark-hover text-white hover:bg-white/5'
                            }`}
                        >
                            {index + 1}
                        </button>
                    ))}
                </div>

                <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={!hasNext}
                    className="px-4 py-2 bg-dark-hover border border-dark-border rounded-lg text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/5 transition-colors"
                >
                    Next
                </button>
            </div>
        </div>
    );
}