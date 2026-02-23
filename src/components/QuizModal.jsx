import { useState, useEffect } from "react";
import { X, RefreshCw, Check, XCircle, Loader2, CheckCircle2, Trophy, AlertCircle } from "lucide-react";
import { getRandomQuizByCategory, submitQuizAttempt, getCategoryProgress } from "../services/quizService";

/**
 * QuizModal - Displays a quiz in a modal overlay
 * @param {boolean} isOpen - Whether the modal is open
 * @param {function} onClose - Callback when modal closes
 * @param {string} category - Quiz category to fetch
 */
export default function QuizModal({ isOpen, onClose, category }) {
    const [quiz, setQuiz] = useState(null);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [selectedOptions, setSelectedOptions] = useState(new Set());
    const [submitted, setSubmitted] = useState(false);
    const [result, setResult] = useState(null);
    const [progress, setProgress] = useState(null);

    useEffect(() => {
        if (isOpen && category) {
            fetchQuiz();
            fetchProgress();
        }
    }, [isOpen, category]);

    const fetchProgress = async () => {
        const { progress: fetchedProgress } = await getCategoryProgress(category);
        if (fetchedProgress) {
            setProgress(fetchedProgress.percentCompleted);
        }
    };

    const fetchQuiz = async () => {
        setLoading(true);
        setError(null);
        setQuiz(null);
        setSelectedOptions(new Set());
        setSubmitted(false);
        setResult(null);

        const { quiz: fetchedQuiz, error: fetchError } = await getRandomQuizByCategory(category);

        setLoading(false);

        if (fetchError) {
            setError(fetchError);
        } else {
            setQuiz(fetchedQuiz);
        }
    };

    const handleOptionToggle = (optionId) => {
        if (submitted) return;

        // For SINGLE_SELECT and TRUE_FALSE, only allow one selection
        if (quiz?.type === "SINGLE_SELECT" || quiz?.type === "TRUE_FALSE") {
            setSelectedOptions(new Set([optionId]));
        } else {
            // MULTIPLE_SELECT allows multiple
            const newSelected = new Set(selectedOptions);
            if (newSelected.has(optionId)) {
                newSelected.delete(optionId);
            } else {
                newSelected.add(optionId);
            }
            setSelectedOptions(newSelected);
        }
    };

    const handleSubmit = async () => {
        if (!quiz || selectedOptions.size === 0 || submitting) return;

        setSubmitting(true);
        setError(null);

        const { result: apiResult, error: submitError } = await submitQuizAttempt(
            quiz.id,
            Array.from(selectedOptions)
        );

        setSubmitting(false);

        if (submitError) {
            setError(submitError);
            return;
        }

        setResult(apiResult);
        setSubmitted(true);

        // Refetch progress after submission
        fetchProgress();
    };

    const handleClose = () => {
        setQuiz(null);
        setError(null);
        setSelectedOptions(new Set());
        setSubmitted(false);
        setResult(null);
        setProgress(null);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                onClick={handleClose}
            />

            {/* Modal */}
            <div className="relative bg-dark-card border border-dark-border rounded-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className={`border-b ${
                    submitted
                        ? result?.correct
                            ? "border-green-500/30 bg-green-500/5"
                            : "border-red-500/30 bg-red-500/5"
                        : "border-dark-border"
                }`}>
                    <div className="flex items-center justify-between p-4">
                        <div className="flex items-center gap-2">
                            {submitted && (
                                result?.correct
                                    ? <CheckCircle2 className="w-5 h-5 text-green-400" />
                                    : <XCircle className="w-5 h-5 text-red-400" />
                            )}
                            <h2 className="text-lg font-bold text-white">
                                {category} Quiz
                            </h2>
                        </div>
                        <button
                            onClick={handleClose}
                            className="p-1 text-text-muted hover:text-white transition-colors cursor-pointer"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Progress Bar */}
                    {progress !== null && (
                        <div className="px-4 pb-3">
                            <div className="flex items-center justify-between text-xs text-text-muted mb-1">
                                <span>Category Progress</span>
                                <span>{Math.round(progress)}%</span>
                            </div>
                            <div className="h-2 bg-dark-border rounded-full overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all duration-500 ${
                                        progress >= 100
                                            ? "bg-green-500"
                                            : "bg-cyan-accent"
                                    }`}
                                    style={{ width: `${Math.min(progress, 100)}%` }}
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Content */}
                <div className="p-4">
                    {loading && <LoadingState />}
                    {error && !loading && <ErrorState error={error} onRetry={fetchQuiz} />}
                    {!loading && !error && !quiz && <EmptyState category={category} />}
                    {!loading && quiz && (
                        <QuizContent
                            quiz={quiz}
                            selectedOptions={selectedOptions}
                            onOptionToggle={handleOptionToggle}
                            submitted={submitted}
                            result={result}
                        />
                    )}
                </div>

                {/* Footer */}
                {quiz && !loading && (
                    <div className="flex gap-3 p-4 border-t border-dark-border">
                        {!submitted ? (
                            <>
                                <button
                                    onClick={handleClose}
                                    className="flex-1 py-2.5 rounded-lg text-sm font-medium bg-dark-hover text-text-secondary hover:text-white transition-colors cursor-pointer"
                                >
                                    Close
                                </button>
                                <button
                                    onClick={handleSubmit}
                                    disabled={selectedOptions.size === 0 || submitting}
                                    className="flex-1 py-2.5 rounded-lg text-sm font-bold bg-cyan-accent text-dark-bg hover:brightness-110 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Submitting...
                                        </>
                                    ) : (
                                        "Submit"
                                    )}
                                </button>
                            </>
                        ) : (
                            <button
                                onClick={handleClose}
                                className={`w-full py-2.5 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                                    result?.correct
                                        ? "bg-green-500 text-white hover:bg-green-400"
                                        : "bg-red-500 text-white hover:bg-red-400"
                                }`}
                            >
                                Close
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

function LoadingState() {
    return (
        <div className="flex flex-col items-center justify-center py-12">
            <div className="w-8 h-8 border-2 border-cyan-accent border-t-transparent rounded-full animate-spin" />
            <p className="mt-4 text-text-muted text-sm">Loading quiz...</p>
        </div>
    );
}

function ErrorState({ error, onRetry }) {
    return (
        <div className="flex flex-col items-center justify-center py-12">
            <XCircle className="w-12 h-12 text-red-400 mb-4" />
            <p className="text-red-400 text-sm mb-4">{error}</p>
            <button
                onClick={onRetry}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-dark-hover text-white hover:bg-dark-border transition-colors cursor-pointer flex items-center gap-2"
            >
                <RefreshCw className="w-4 h-4" />
                Try Again
            </button>
        </div>
    );
}

function EmptyState({ category }) {
    return (
        <div className="flex flex-col items-center justify-center py-12">
            <p className="text-text-muted text-sm">
                No quizzes available for "{category}" right now.
            </p>
            <p className="text-text-muted text-xs mt-2">
                Check back later!
            </p>
        </div>
    );
}

function QuizContent({ quiz, selectedOptions, onOptionToggle, submitted, result }) {
    // Use feedback from API result if available, otherwise use quiz options
    const displayOptions = result?.feedback || quiz.options;

    return (
        <div className="space-y-4">
            {/* Question */}
            <p className="text-white font-medium">{quiz.question}</p>

            {/* Quiz type hint */}
            <p className="text-text-muted text-xs">
                {quiz.type === "MULTIPLE_SELECT"
                    ? "Select all that apply"
                    : quiz.type === "TRUE_FALSE"
                    ? "True or False"
                    : "Select one answer"}
            </p>

            {/* Options */}
            <div className="space-y-2">
                {displayOptions.map((option) => (
                    <OptionItem
                        key={option.id}
                        option={option}
                        isSelected={submitted ? option.wasSelected : selectedOptions.has(option.id)}
                        onToggle={() => onOptionToggle(option.id)}
                        submitted={submitted}
                        isRadio={quiz.type === "SINGLE_SELECT" || quiz.type === "TRUE_FALSE"}
                    />
                ))}
            </div>

            {/* Results */}
            {submitted && result && (
                <ResultSummary result={result} />
            )}
        </div>
    );
}

function OptionItem({ option, isSelected, onToggle, submitted, isRadio }) {
    const getOptionStyle = () => {
        if (!submitted) {
            return isSelected
                ? "border-cyan-accent bg-cyan-accent/10"
                : "border-dark-border hover:border-text-muted";
        }

        // After submission - use isCorrect from feedback
        if (option.correct) {
            return "border-green-500 bg-green-500/10";
        }
        if (isSelected && !option.correct) {
            return "border-red-500 bg-red-500/10";
        }
        return "border-dark-border opacity-50";
    };

    return (
        <button
            onClick={onToggle}
            disabled={submitted}
            className={`w-full p-3 rounded-lg border text-left transition-all cursor-pointer disabled:cursor-default ${getOptionStyle()}`}
        >
            <div className="flex items-start gap-3">
                {/* Checkbox or Radio */}
                <div
                    className={`w-5 h-5 ${isRadio ? "rounded-full" : "rounded"} border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected
                            ? submitted
                                ? option.correct
                                    ? "border-green-500 bg-green-500"
                                    : "border-red-500 bg-red-500"
                                : "border-cyan-accent bg-cyan-accent"
                            : "border-text-muted"
                    }`}
                >
                    {isSelected && (isRadio
                        ? <div className="w-2 h-2 rounded-full bg-white" />
                        : <Check className="w-3 h-3 text-white" />
                    )}
                    {submitted && option.correct && !isSelected && (
                        <div className="w-2 h-2 rounded-full bg-green-500" />
                    )}
                </div>

                <div className="flex-1">
                    <span className={`text-sm ${submitted && option.correct ? "text-green-400" : "text-white"}`}>
                        {option.text}
                    </span>

                    {/* Justification (shown after submit) */}
                    {submitted && option.justification && (
                        <p className="text-xs text-text-muted mt-1">
                            {option.justification}
                        </p>
                    )}
                </div>
            </div>
        </button>
    );
}

function ResultSummary({ result }) {
    const { correct: isCorrect, message, feedback } = result;

    // Calculate stats from feedback
    const correctOptions = feedback?.filter(opt => opt.correct) || [];
    const correctSelected = feedback?.filter(opt => opt.correct && opt.wasSelected).length || 0;
    const wrongSelected = feedback?.filter(opt => !opt.correct && opt.wasSelected).length || 0;

    return (
        <div
            className={`p-4 rounded-lg border ${
                isCorrect
                    ? "border-green-500 bg-green-500/10"
                    : "border-red-500 bg-red-500/10"
            }`}
        >
            <div className="flex items-center gap-3">
                {isCorrect ? (
                    <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center shrink-0">
                        <Trophy className="w-5 h-5 text-green-400" />
                    </div>
                ) : (
                    <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center shrink-0">
                        <AlertCircle className="w-5 h-5 text-red-400" />
                    </div>
                )}
                <div>
                    <p className={`font-bold text-lg ${isCorrect ? "text-green-400" : "text-red-400"}`}>
                        {isCorrect ? "Correct!" : "Incorrect"}
                    </p>
                    <p className="text-sm text-text-secondary">
                        {message || (
                            <>
                                {correctSelected}/{correctOptions.length} correct choice{correctOptions.length !== 1 ? "s" : ""}
                                {wrongSelected > 0 && ` · ${wrongSelected} wrong`}
                            </>
                        )}
                    </p>
                </div>
            </div>
        </div>
    );
}
