import { useState, useEffect } from "react";
import { X, RefreshCw, Check, XCircle, Loader2, CheckCircle2, Trophy, AlertCircle, HelpCircle } from "lucide-react";
import { getRandomQuizByCategory, submitQuizAttempt, getCategoryProgress } from "../services/quizService";
import { Button } from "@/components/retroui/Button";
import { Text } from "@/components/retroui/Text";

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

    /* eslint-disable react-hooks/set-state-in-effect */
    useEffect(() => {
        if (category) {
            fetchQuiz();
            fetchProgress();
        }
    }, [category]); // eslint-disable-line react-hooks/exhaustive-deps
    /* eslint-enable react-hooks/set-state-in-effect */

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

    const headerBg = submitted
        ? result?.correct
            ? "bg-green-600 border-b-2 border-green-900"
            : "bg-red-600 border-b-2 border-red-900"
        : "bg-primary border-b-2 border-foreground";

    return (
        <div className="absolute inset-4 bottom-28 z-[70] bg-card border-2 border-border shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col overflow-hidden">
            {/* Header */}
            <div className={`p-4 ${headerBg}`}>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 border-2 border-white/40 flex items-center justify-center shrink-0">
                            {submitted ? (
                                result?.correct
                                    ? <CheckCircle2 className="w-4 h-4 text-white" />
                                    : <XCircle className="w-4 h-4 text-white" />
                            ) : (
                                <HelpCircle className="w-4 h-4 text-white" />
                            )}
                        </div>
                        <div>
                            <Text as="h6" className="text-white">{category || "Quiz"}</Text>
                            {progress !== null && (
                                <Text as="p" className="text-xs text-white/70">
                                    {Math.round(progress)}% complete
                                </Text>
                            )}
                        </div>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleClose}
                        className="w-8 h-8 text-white hover:bg-white/20 border-0 shadow-none hover:translate-x-0 hover:translate-y-0"
                    >
                        <X className="w-4 h-4" />
                    </Button>
                </div>

                {/* Progress Bar */}
                {progress !== null && (
                    <div className="h-1.5 bg-white/20 border border-white/30 overflow-hidden mt-3">
                        <div
                            className="h-full bg-white transition-all duration-500"
                            style={{ width: `${Math.min(progress, 100)}%` }}
                        />
                    </div>
                )}
            </div>

            {/* Scrollable Content Area */}
            <div className="quiz-scroll flex-1 overflow-y-auto p-4">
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
                <div className="p-4 border-t-2 border-border bg-card">
                    {!submitted ? (
                        <Button
                            onClick={handleSubmit}
                            disabled={selectedOptions.size === 0 || submitting}
                            className="w-full"
                        >
                            {submitting ? (
                                <span className="flex items-center justify-center gap-2">
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Checking...
                                </span>
                            ) : (
                                "Submit Answer"
                            )}
                        </Button>
                    ) : (
                        <Button
                            variant="outline"
                            onClick={fetchQuiz}
                            className="w-full"
                        >
                            <RefreshCw className="w-4 h-4 mr-2" />
                            Next Question
                        </Button>
                    )}
                </div>
            )}

            <style>{`
                .quiz-scroll::-webkit-scrollbar {
                    width: 6px;
                }
                .quiz-scroll::-webkit-scrollbar-track {
                    background: var(--muted);
                    border-left: 2px solid var(--border);
                }
                .quiz-scroll::-webkit-scrollbar-thumb {
                    background: var(--primary);
                    border: 2px solid var(--border);
                }
                .quiz-scroll::-webkit-scrollbar-thumb:hover {
                    background: var(--primary-hover);
                }
            `}</style>
        </div>
    );
}

function LoadingState() {
    return (
        <div className="flex flex-col items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <Text as="p" className="mt-4 text-muted-foreground text-sm">Loading quiz...</Text>
        </div>
    );
}

function ErrorState({ error, onRetry }) {
    return (
        <div className="flex flex-col items-center justify-center py-16">
            <div className="w-12 h-12 border-2 border-destructive flex items-center justify-center mb-3">
                <XCircle className="w-6 h-6 text-destructive" />
            </div>
            <Text as="p" className="text-destructive text-sm mb-4 text-center">{error}</Text>
            <Button variant="outline" size="sm" onClick={onRetry}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
            </Button>
        </div>
    );
}

function EmptyState({ category }) {
    return (
        <div className="flex flex-col items-center justify-center py-16">
            <div className="w-12 h-12 border-2 border-border flex items-center justify-center mb-3">
                <HelpCircle className="w-6 h-6 text-muted-foreground" />
            </div>
            <Text as="p" className="text-foreground text-sm text-center">
                No quizzes available for "{category}"
            </Text>
            <Text as="p" className="text-muted-foreground text-xs mt-1">Check back later!</Text>
        </div>
    );
}

function QuizContent({ quiz, selectedOptions, onOptionToggle, submitted, result }) {
    const displayOptions = result?.feedback || quiz.options;

    return (
        <div className="space-y-3">
            {/* Question */}
            <div className="pb-2 border-b-2 border-border">
                <Text as="p" className="text-sm font-medium leading-relaxed">{quiz.question}</Text>
                <Text as="p" className="text-muted-foreground text-xs mt-1">
                    {quiz.type === "MULTIPLE_SELECT"
                        ? "Select all that apply"
                        : quiz.type === "TRUE_FALSE"
                        ? "True or False"
                        : "Select one answer"}
                </Text>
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
                ? "border-primary bg-primary/10"
                : "border-border hover:border-primary bg-background";
        }
        if (option.correct) return "border-green-600 bg-green-600/10";
        if (isSelected && !option.correct) return "border-destructive bg-destructive/10";
        return "border-border bg-muted opacity-50";
    };

    const getIndicatorStyle = () => {
        if (isSelected) {
            if (submitted) {
                return option.correct
                    ? "border-green-600 bg-green-600"
                    : "border-destructive bg-destructive";
            }
            return "border-primary bg-primary";
        }
        if (submitted && option.correct) return "border-green-600";
        return "border-border";
    };

    return (
        <button
            onClick={onToggle}
            disabled={submitted}
            className={`w-full p-2 border-2 text-left transition-all cursor-pointer disabled:cursor-default ${getOptionStyle()}`}
        >
            <div className="flex items-start gap-2">
                <div className={`w-3.5 h-3.5 border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors ${isRadio ? "rounded-full" : ""} ${getIndicatorStyle()}`}>
                    {isSelected && (isRadio
                        ? <div className="w-1 h-1 rounded-full bg-white" />
                        : <Check className="w-2 h-2 text-white" />
                    )}
                    {submitted && option.correct && !isSelected && (
                        <div className="w-1.5 h-1.5 rounded-full bg-green-600" />
                    )}
                </div>

                <div className="flex-1 min-w-0">
                    <Text as="p" className={`text-xs leading-relaxed ${
                        submitted && option.correct ? "text-green-600 font-semibold" : ""
                    }`}>
                        {option.text}
                    </Text>
                    {submitted && option.justification && (
                        <Text as="p" className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                            {option.justification}
                        </Text>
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
        <div className={`p-4 border-2 ${
            isCorrect ? "border-green-600 bg-green-600/10" : "border-destructive bg-destructive/10"
        }`}>
            <div className="flex items-center gap-3">
                <div className={`w-10 h-10 border-2 flex items-center justify-center shrink-0 ${
                    isCorrect ? "border-green-600" : "border-destructive"
                }`}>
                    {isCorrect
                        ? <Trophy className="w-5 h-5 text-green-600" />
                        : <AlertCircle className="w-5 h-5 text-destructive" />
                    }
                </div>
                <div>
                    <Text as="p" className={`font-bold text-lg ${isCorrect ? "text-green-600" : "text-destructive"}`}>
                        {isCorrect ? "Correct!" : "Incorrect"}
                    </Text>
                    <Text as="p" className="text-xs text-muted-foreground">
                        {message || (
                            <>
                                {correctSelected}/{correctOptions.length} correct
                                {wrongSelected > 0 && ` · ${wrongSelected} wrong`}
                            </>
                        )}
                    </Text>
                </div>
            </div>
        </div>
    );
}
