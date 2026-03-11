import { useState, useEffect } from "react";
import { X, RefreshCw, Check, XCircle, Loader2, CheckCircle2, Trophy, AlertCircle, HelpCircle } from "lucide-react";
import { getRandomQuizByCategory, submitQuizAttempt, getCategoryProgress } from "../services/quizService";

/**
 * QuizModal - Displays a quiz panel inline next to the video
 * @param {function} onClose - Callback when modal closes
 * @param {string} category - Quiz category to fetch
 */
export default function QuizModal({ onClose, category }) {
    const [quiz, setQuiz] = useState(null);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [selectedOptions, setSelectedOptions] = useState(new Set());
    const [submitted, setSubmitted] = useState(false);
    const [result, setResult] = useState(null);
    const [progress, setProgress] = useState(null);

    useEffect(() => {
        if (category) {
            fetchQuiz();
            fetchProgress();
        }
    }, [category]);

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

        if (quiz?.type === "SINGLE_SELECT" || quiz?.type === "TRUE_FALSE") {
            setSelectedOptions(new Set([optionId]));
        } else {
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

    return (
        <div className="absolute inset-4 bottom-28 z-[70] bg-black/80 backdrop-blur-md rounded-xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className={`p-4 border-b ${
                submitted
                    ? result?.correct
                        ? "border-green-500/30 bg-green-500/5"
                        : "border-red-500/30 bg-red-500/5"
                    : "border-white/10"
            }`}>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center ${
                            submitted
                                ? result?.correct
                                    ? "bg-green-500/20"
                                    : "bg-red-500/20"
                                : "bg-cyan-accent/20"
                        }`}>
                            {submitted ? (
                                result?.correct
                                    ? <CheckCircle2 className="w-4 h-4 text-green-400" />
                                    : <XCircle className="w-4 h-4 text-red-400" />
                            ) : (
                                <HelpCircle className="w-4 h-4 text-cyan-accent" />
                            )}
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-white">
                                {category || "Quiz"}
                            </h2>
                            {progress !== null && (
                                <p className="text-xs text-white/50">
                                    {Math.round(progress)}% complete
                                </p>
                            )}
                        </div>
                    </div>
                    <button
                        onClick={handleClose}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                    >
                        <X className="w-4 h-4 text-white" />
                    </button>
                </div>

                {/* Progress Bar */}
                {progress !== null && (
                    <div className="h-1 bg-white/10 rounded-full overflow-hidden mt-3">
                        <div
                            className={`h-full rounded-full transition-all duration-500 ${
                                progress >= 100 ? "bg-green-500" : "bg-cyan-accent"
                            }`}
                            style={{ width: `${Math.min(progress, 100)}%` }}
                        />
                    </div>
                )}
            </div>

            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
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

            {/* Footer Actions */}
            {quiz && !loading && (
                <div className="p-4 border-t border-white/10">
                    {!submitted ? (
                        <button
                            onClick={handleSubmit}
                            disabled={selectedOptions.size === 0 || submitting}
                            className="w-full py-3 rounded-xl text-sm font-bold bg-cyan-accent text-dark-bg hover:brightness-110 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {submitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Checking...
                                </>
                            ) : (
                                "Submit Answer"
                            )}
                        </button>
                    ) : (
                        <button
                            onClick={fetchQuiz}
                            className="w-full py-3 rounded-xl text-sm font-bold bg-white/10 text-white hover:bg-white/20 transition-all cursor-pointer flex items-center justify-center gap-2"
                        >
                            <RefreshCw className="w-4 h-4" />
                            Next Question
                        </button>
                    )}
                </div>
            )}

            {/* Custom scrollbar styles */}
            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.2);
                    border-radius: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: rgba(255, 255, 255, 0.3);
                }
            `}</style>
        </div>
    );
}

function LoadingState() {
    return (
        <div className="flex flex-col items-center justify-center py-16">
            <div className="w-10 h-10 border-2 border-cyan-accent border-t-transparent rounded-full animate-spin" />
            <p className="mt-4 text-white/50 text-sm">Loading quiz...</p>
        </div>
    );
}

function ErrorState({ error, onRetry }) {
    return (
        <div className="flex flex-col items-center justify-center py-16">
            <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center mb-3">
                <XCircle className="w-6 h-6 text-red-400" />
            </div>
            <p className="text-red-400 text-sm mb-4">{error}</p>
            <button
                onClick={onRetry}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer flex items-center gap-2"
            >
                <RefreshCw className="w-4 h-4" />
                Try Again
            </button>
        </div>
    );
}

function EmptyState({ category }) {
    return (
        <div className="flex flex-col items-center justify-center py-16">
            <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center mb-3">
                <HelpCircle className="w-6 h-6 text-white/40" />
            </div>
            <p className="text-white/70 text-sm text-center">
                No quizzes available for "{category}"
            </p>
            <p className="text-white/40 text-xs mt-1">
                Check back later!
            </p>
        </div>
    );
}

function QuizContent({ quiz, selectedOptions, onOptionToggle, submitted, result }) {
    const displayOptions = result?.feedback || quiz.options;

    return (
        <div className="space-y-3">
            {/* Question */}
            <div>
                <p className="text-white text-sm font-medium leading-relaxed">
                    {quiz.question}
                </p>
                <p className="text-white/40 text-[10px] mt-1">
                    {quiz.type === "MULTIPLE_SELECT"
                        ? "Select all that apply"
                        : quiz.type === "TRUE_FALSE"
                        ? "True or False"
                        : "Select one answer"}
                </p>
            </div>

            {/* Options */}
            <div className="grid grid-cols-2 gap-2">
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
                : "border-white/20 hover:border-white/40 bg-white/5";
        }

        if (option.correct) {
            return "border-green-500 bg-green-500/10";
        }
        if (isSelected && !option.correct) {
            return "border-red-500 bg-red-500/10";
        }
        return "border-white/10 bg-white/5 opacity-50";
    };

    return (
        <button
            onClick={onToggle}
            disabled={submitted}
            className={`w-full p-2 rounded-lg border text-left transition-all cursor-pointer disabled:cursor-default ${getOptionStyle()}`}
        >
            <div className="flex items-start gap-2">
                {/* Checkbox or Radio */}
                <div
                    className={`w-3.5 h-3.5 ${isRadio ? "rounded-full" : "rounded"} border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isSelected
                            ? submitted
                                ? option.correct
                                    ? "border-green-500 bg-green-500"
                                    : "border-red-500 bg-red-500"
                                : "border-cyan-accent bg-cyan-accent"
                            : "border-white/40"
                    }`}
                >
                    {isSelected && (isRadio
                        ? <div className="w-1 h-1 rounded-full bg-white" />
                        : <Check className="w-2 h-2 text-white" />
                    )}
                    {submitted && option.correct && !isSelected && (
                        <div className="w-1 h-1 rounded-full bg-green-500" />
                    )}
                </div>

                <div className="flex-1 min-w-0">
                    <span className={`text-xs leading-relaxed ${
                        submitted && option.correct ? "text-green-400 font-medium" : "text-white"
                    }`}>
                        {option.text}
                    </span>

                    {submitted && option.justification && (
                        <p className="text-[10px] text-white/50 mt-0.5 leading-relaxed">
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

    const correctOptions = feedback?.filter(opt => opt.correct) || [];
    const correctSelected = feedback?.filter(opt => opt.correct && opt.wasSelected).length || 0;
    const wrongSelected = feedback?.filter(opt => !opt.correct && opt.wasSelected).length || 0;

    return (
        <div
            className={`p-4 rounded-lg border ${
                isCorrect
                    ? "border-green-500/50 bg-green-500/10"
                    : "border-red-500/50 bg-red-500/10"
            }`}
        >
            <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    isCorrect ? "bg-green-500/20" : "bg-red-500/20"
                }`}>
                    {isCorrect ? (
                        <Trophy className="w-5 h-5 text-green-400" />
                    ) : (
                        <AlertCircle className="w-5 h-5 text-red-400" />
                    )}
                </div>
                <div>
                    <p className={`font-bold text-lg ${isCorrect ? "text-green-400" : "text-red-400"}`}>
                        {isCorrect ? "Correct!" : "Incorrect"}
                    </p>
                    <p className="text-xs text-white/60">
                        {message || (
                            <>
                                {correctSelected}/{correctOptions.length} correct
                                {wrongSelected > 0 && ` · ${wrongSelected} wrong`}
                            </>
                        )}
                    </p>
                </div>
            </div>
        </div>
    );
}
