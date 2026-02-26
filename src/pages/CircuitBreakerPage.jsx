import React, { useState, useEffect, useCallback } from 'react';
import {
    checkCircultBreakerStatus,
    openCircuitBreaker,
    closeCircuitBreaker,
    resetCircuitBreaker,
} from '../services/videoService';
import {
    Activity,
    AlertTriangle,
    CheckCircle,
    RefreshCw,
    XCircle,
    Clock,
    RotateCcw,
} from 'lucide-react';

const STATE_CONFIG = {
    CLOSED: {
        label: 'Active',
        description: 'Video uploads are operating normally.',
        color: 'text-green-400',
        bg: 'bg-green-900/20',
        border: 'border-green-700/50',
        dotColor: 'bg-green-400',
        icon: CheckCircle,
    },
    FORCED_OPEN: {
        label: 'Paused',
        description: 'Video uploads have been manually suspended.',
        color: 'text-red-400',
        bg: 'bg-red-900/20',
        border: 'border-red-700/50',
        dotColor: 'bg-red-400',
        icon: XCircle,
    },
    OPEN: {
        label: 'Paused',
        description: 'Video uploads are currently suspended.',
        color: 'text-red-400',
        bg: 'bg-red-900/20',
        border: 'border-red-700/50',
        dotColor: 'bg-red-400',
        icon: XCircle,
    },
    HALF_OPEN: {
        label: 'Testing',
        description: 'Circuit breaker is probing to see if service has recovered.',
        color: 'text-yellow-400',
        bg: 'bg-yellow-900/20',
        border: 'border-yellow-700/50',
        dotColor: 'bg-yellow-400',
        icon: Activity,
    },
};

const DEFAULT_CONFIG = {
    label: 'Unknown',
    description: 'Status is unavailable.',
    color: 'text-gray-400',
    bg: 'bg-gray-900/20',
    border: 'border-gray-700/50',
    dotColor: 'bg-gray-400',
    icon: Activity,
};

function ConfirmPauseModal({ onConfirm, onCancel, loading }) {
    const [reason, setReason] = useState('');
    const [touched, setTouched] = useState(false);

    const isValid = reason.trim().length > 0;

    const handleSubmit = (e) => {
        e.preventDefault();
        setTouched(true);
        if (isValid) onConfirm(reason.trim());
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
            <div className="bg-dark-hover border border-dark-border rounded-xl w-full max-w-md mx-4 shadow-2xl animate-fade-in">
                <div className="p-6 border-b border-dark-border">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-red-900/40 flex items-center justify-center shrink-0">
                            <AlertTriangle className="w-5 h-5 text-red-400" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-white">Pause Video Uploads</h2>
                            <p className="text-gray-400 text-sm">This will prevent contributors from uploading videos.</p>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    <div className="space-y-2">
                        <label htmlFor="pause-reason" className="block text-sm font-medium text-gray-300">
                            Reason for pausing <span className="text-red-400">*</span>
                        </label>
                        <textarea
                            id="pause-reason"
                            rows={3}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            onBlur={() => setTouched(true)}
                            placeholder="e.g. Scheduled maintenance, storage capacity reached, investigating upload issues…"
                            disabled={loading}
                            className="w-full bg-black border border-gray-700 text-white px-4 py-3 rounded-lg text-sm resize-none focus:outline-none focus:border-red-500 transition-colors disabled:opacity-50 placeholder-gray-600"
                        />
                        {touched && !isValid && (
                            <p className="text-red-400 text-xs">A reason is required — it will be shown to contributors.</p>
                        )}
                        <p className="text-gray-500 text-xs">
                            This message will be displayed to contributors who attempt to upload videos while uploads are paused.
                        </p>
                    </div>

                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onCancel}
                            disabled={loading}
                            className="flex-1 px-4 py-2.5 rounded-lg border border-gray-600 text-gray-300 text-sm font-medium hover:bg-gray-800 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 px-4 py-2.5 rounded-lg bg-red-600 text-white text-sm font-bold hover:bg-red-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                    Pausing…
                                </>
                            ) : (
                                'Confirm Pause'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function ConfirmResetModal({ onConfirm, onCancel, loading }) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
            <div className="bg-dark-hover border border-dark-border rounded-xl w-full max-w-md mx-4 shadow-2xl animate-fade-in">
                <div className="p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-yellow-900/40 flex items-center justify-center shrink-0">
                            <RotateCcw className="w-5 h-5 text-yellow-400" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-white">Reset Circuit Breaker</h2>
                            <p className="text-gray-400 text-sm">This will restore the circuit breaker to its initial state.</p>
                        </div>
                    </div>
                    <p className="text-gray-400 text-sm mb-6">
                        Resetting clears all counters and statistics. The circuit breaker will re-enter its default <span className="text-white font-medium">CLOSED</span> (active) state. Use this to recover from an automatically tripped state.
                    </p>
                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onCancel}
                            disabled={loading}
                            className="flex-1 px-4 py-2.5 rounded-lg border border-gray-600 text-gray-300 text-sm font-medium hover:bg-gray-800 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={onConfirm}
                            disabled={loading}
                            className="flex-1 px-4 py-2.5 rounded-lg bg-yellow-600 text-white text-sm font-bold hover:bg-yellow-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                    Resetting…
                                </>
                            ) : (
                                'Confirm Reset'
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function StatCard({ label, value }) {
    return (
        <div className="bg-dark-hover rounded-lg p-4 flex flex-col gap-1">
            <p className="text-gray-400 text-xs font-medium">{label}</p>
            <p className="text-white text-xl font-bold">{value ?? '—'}</p>
        </div>
    );
}

export default function CircuitBreakerPage() {
    const [status, setStatus] = useState(null);
    const [loadingStatus, setLoadingStatus] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [showPauseModal, setShowPauseModal] = useState(false);
    const [showResetModal, setShowResetModal] = useState(false);
    const [toast, setToast] = useState(null);

    const showToast = (message, type = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    const fetchStatus = useCallback(async () => {
        setLoadingStatus(true);
        try {
            const res = await checkCircultBreakerStatus();
            if (res?.data) {
                setStatus(res.data);
            } else {
                showToast('Failed to fetch circuit breaker status.', 'error');
            }
        } catch {
            showToast('Failed to fetch circuit breaker status.', 'error');
        } finally {
            setLoadingStatus(false);
        }
    }, []);

    useEffect(() => {
        fetchStatus();
    }, [fetchStatus]);

    const handlePause = async (reason) => {
        setActionLoading(true);
        try {
            const res = await openCircuitBreaker(reason);
            if (res?.data) {
                setShowPauseModal(false);
                await fetchStatus();
                showToast('Video uploads have been paused successfully.');
            } else {
                showToast('Failed to pause uploads. Please try again.', 'error');
            }
        } catch {
            showToast('Failed to pause uploads. Please try again.', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    const handleResume = async () => {
        setActionLoading(true);
        try {
            const res = await closeCircuitBreaker('Service restored by admin');
            if (res?.data) {
                await fetchStatus();
                showToast('Video uploads have been resumed successfully.');
            } else {
                showToast('Failed to resume uploads. Please try again.', 'error');
            }
        } catch {
            showToast('Failed to resume uploads. Please try again.', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    const handleReset = async () => {
        setActionLoading(true);
        try {
            const res = await resetCircuitBreaker();
            if (res?.data) {
                setShowResetModal(false);
                await fetchStatus();
                showToast('Circuit breaker has been reset to its initial state.');
            } else {
                showToast('Failed to reset circuit breaker. Please try again.', 'error');
            }
        } catch {
            showToast('Failed to reset circuit breaker. Please try again.', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    const stateKey = status?.state;
    const config = STATE_CONFIG[stateKey] ?? DEFAULT_CONFIG;
    const StatusIcon = config.icon;
    const isUploadsActive = stateKey === 'CLOSED';
    const isManuallyPaused = stateKey === 'FORCED_OPEN' || stateKey === 'OPEN';
    const isAutoTripped = stateKey === 'HALF_OPEN';

    const formatDate = (iso) => {
        if (!iso) return '—';
        try {
            return new Date(iso).toLocaleString(undefined, {
                dateStyle: 'medium',
                timeStyle: 'short',
            });
        } catch {
            return iso;
        }
    };

    return (
        <main className="flex flex-1 flex-col items-center bg-black text-white overflow-y-auto h-screen">
            {toast && (
                <div
                    className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-lg shadow-xl border text-sm font-medium animate-fade-in ${
                        toast.type === 'error'
                            ? 'bg-red-900/80 border-red-700 text-red-200'
                            : 'bg-green-900/80 border-green-700 text-green-200'
                    }`}
                >
                    {toast.type === 'error' ? (
                        <XCircle className="w-4 h-4 shrink-0" />
                    ) : (
                        <CheckCircle className="w-4 h-4 shrink-0" />
                    )}
                    {toast.message}
                </div>
            )}

            <div className="w-full max-w-2xl animate-fade-in pt-12 pb-24 px-6">
                <div className="mb-10 flex items-start justify-between gap-4">
                    <div>
                        <h1 className="text-4xl font-bold mb-2">Video Upload Circuit Breaker</h1>
                        <p className="text-gray-400 text-lg">Control and monitor contributor video upload availability.</p>
                    </div>
                    <button
                        onClick={fetchStatus}
                        disabled={loadingStatus}
                        title="Refresh status"
                        className="mt-1 p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors disabled:opacity-40 cursor-pointer"
                    >
                        <RefreshCw className={`w-5 h-5 ${loadingStatus ? 'animate-spin' : ''}`} />
                    </button>
                </div>

                <div className={`rounded-xl p-6 mb-6 border ${config.bg} ${config.border}`}>
                    {loadingStatus ? (
                        <div className="flex items-center gap-3 text-gray-400">
                            <RefreshCw className="w-5 h-5 animate-spin" />
                            <span className="text-sm">Fetching status…</span>
                        </div>
                    ) : (
                        <div className="flex items-start gap-4">
                            <div className="relative mt-0.5">
                                <StatusIcon className={`w-7 h-7 ${config.color}`} />
                                <span className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full ${config.dotColor} ring-2 ring-black animate-pulse`} />
                            </div>
                            <div className="flex-1">
                                <div className="flex items-baseline gap-3 flex-wrap">
                                    <h2 className={`text-2xl font-bold ${config.color}`}>
                                        Uploads {config.label}
                                    </h2>
                                    <span className="text-gray-500 text-xs font-mono bg-gray-800 px-2 py-0.5 rounded">
                                        {stateKey ?? 'N/A'}
                                    </span>
                                </div>
                                <p className="text-gray-300 text-sm mt-1">{config.description}</p>
                                {status?.reason && (
                                    <div className="mt-3 p-3 bg-black/30 rounded-lg border border-gray-700">
                                        <p className="text-gray-400 text-xs font-medium uppercase tracking-wide mb-1">Recorded reason</p>
                                        <p className="text-gray-200 text-sm">{status.reason}</p>
                                    </div>
                                )}
                                {status?.lastUpdated && (
                                    <div className="flex items-center gap-1.5 mt-3 text-gray-500 text-xs">
                                        <Clock className="w-3.5 h-3.5" />
                                        Last updated: {formatDate(status.lastUpdated)}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {status && !loadingStatus && (
                    <div className="grid grid-cols-2 gap-3 mb-6">
                        <StatCard label="Failure Rate" value={status.failureRate} />
                        <StatCard label="Buffered Calls" value={status.numberOfBufferedCalls} />
                        <StatCard label="Successful Calls" value={status.numberOfSuccessfulCalls} />
                        <StatCard label="Failed Calls" value={status.numberOfFailedCalls} />
                    </div>
                )}

                {!loadingStatus && (
                    <div className="bg-dark-hover rounded-xl p-6 mb-6 space-y-4">
                        <h3 className="text-base font-bold text-white">Controls</h3>

                        {isUploadsActive && (
                            <div className="flex items-start gap-4">
                                <div className="flex-1">
                                    <p className="text-sm text-gray-300 font-medium">Pause video uploads</p>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        Contributors will be informed that uploads are temporarily unavailable.
                                    </p>
                                </div>
                                <button
                                    onClick={() => setShowPauseModal(true)}
                                    disabled={actionLoading}
                                    className="shrink-0 px-5 py-2 rounded-lg bg-red-600 text-white text-sm font-bold hover:bg-red-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                >
                                    Pause Uploads
                                </button>
                            </div>
                        )}

                        {isManuallyPaused && (
                            <div className="flex items-start gap-4">
                                <div className="flex-1">
                                    <p className="text-sm text-gray-300 font-medium">Resume video uploads</p>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        Contributors will be able to upload videos again immediately.
                                    </p>
                                </div>
                                <button
                                    onClick={handleResume}
                                    disabled={actionLoading}
                                    className="shrink-0 px-5 py-2 rounded-lg bg-green-600 text-white text-sm font-bold hover:bg-green-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center gap-2"
                                >
                                    {actionLoading ? (
                                        <><RefreshCw className="w-4 h-4 animate-spin" /> Resuming…</>
                                    ) : (
                                        'Resume Uploads'
                                    )}
                                </button>
                            </div>
                        )}

                        {isAutoTripped && (
                            <div className={`p-4 rounded-lg ${config.bg} ${config.border} border`}>
                                <div className="flex items-start gap-3">
                                    <AlertTriangle className={`w-5 h-5 ${config.color} shrink-0 mt-0.5`} />
                                    <div className="flex-1">
                                        <p className={`text-sm font-medium ${config.color}`}>
                                            Circuit breaker tripped automatically
                                        </p>
                                        <p className="text-xs text-gray-400 mt-1">
                                            The system detected a high failure rate and opened the circuit breaker automatically. Investigate the underlying issue before resuming, then use Reset to restore normal operation.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="border-t border-gray-800 pt-4 flex items-start gap-4">
                            <div className="flex-1">
                                <p className="text-sm text-gray-300 font-medium">Reset circuit breaker</p>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Clears all counters and returns to the initial closed state. Use to recover from an auto-tripped circuit.
                                </p>
                            </div>
                            <button
                                onClick={() => setShowResetModal(true)}
                                disabled={actionLoading}
                                className="shrink-0 px-5 py-2 rounded-lg border border-gray-600 text-gray-300 text-sm font-medium hover:bg-gray-800 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center gap-2"
                            >
                                <RotateCcw className="w-4 h-4" />
                                Reset
                            </button>
                        </div>
                    </div>
                )}

                <div className="bg-dark-hover border border-dark-border rounded-xl p-6">
                    <h3 className="text-sm font-bold text-gray-300 mb-3 flex items-center gap-2">
                        <Activity className="w-4 h-4 text-cyan-400" />
                        About the Circuit Breaker
                    </h3>
                    <ul className="space-y-2 text-gray-500 text-sm">
                        <li className="flex gap-2">
                            <span className="text-green-400 font-bold shrink-0">CLOSED</span>
                            <span>— Normal operation. Uploads are accepted.</span>
                        </li>
                        <li className="flex gap-2">
                            <span className="text-red-400 font-bold shrink-0">FORCED OPEN</span>
                            <span>— Manually paused by an admin. All upload attempts are rejected.</span>
                        </li>
                        <li className="flex gap-2">
                            <span className="text-red-400 font-bold shrink-0">OPEN</span>
                            <span>— Uploads suspended. May be manually paused or tripped due to failures.</span>
                        </li>
                        <li className="flex gap-2">
                            <span className="text-yellow-400 font-bold shrink-0">HALF OPEN</span>
                            <span>— Probing phase. A limited number of calls are allowed to test recovery.</span>
                        </li>
                    </ul>
                </div>
            </div>

            {showPauseModal && (
                <ConfirmPauseModal
                    onConfirm={handlePause}
                    onCancel={() => setShowPauseModal(false)}
                    loading={actionLoading}
                />
            )}
            {showResetModal && (
                <ConfirmResetModal
                    onConfirm={handleReset}
                    onCancel={() => setShowResetModal(false)}
                    loading={actionLoading}
                />
            )}
        </main>
    );
}
