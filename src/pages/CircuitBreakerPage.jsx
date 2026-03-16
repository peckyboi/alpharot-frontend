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
import { toast } from 'sonner';
import { Text } from '@/components/retroui/Text';
import { Button } from '@/components/retroui/Button';
import { Card } from '@/components/retroui/Card';
import { Alert } from '@/components/retroui/Alert';
import { Label } from '@/components/retroui/Label';
import { Loader } from '@/components/retroui/Loader';

const STATE_CONFIG = {
    CLOSED: {
        label: 'Active',
        description: 'Video uploads are operating normally.',
        alertStatus: 'success',
        dotColor: 'bg-green-500',
        icon: CheckCircle,
        iconClass: 'text-green-800',
        descriptionClass: 'text-green-800',
    },
    FORCED_OPEN: {
        label: 'Paused',
        description: 'Video uploads have been manually suspended.',
        alertStatus: 'error',
        dotColor: 'bg-red-500',
        icon: XCircle,
        iconClass: 'text-red-800',
        descriptionClass: 'text-red-800',
    },
    OPEN: {
        label: 'Paused',
        description: 'Video uploads are currently suspended.',
        alertStatus: 'error',
        dotColor: 'bg-red-500',
        icon: XCircle,
        iconClass: 'text-red-800',
        descriptionClass: 'text-red-800',
    },
    HALF_OPEN: {
        label: 'Testing',
        description: 'Circuit breaker is probing to see if service has recovered.',
        alertStatus: 'warning',
        dotColor: 'bg-yellow-500',
        icon: Activity,
        iconClass: 'text-yellow-800',
        descriptionClass: 'text-yellow-800',
    },
};

const DEFAULT_CONFIG = {
    label: 'Unknown',
    description: 'Status is unavailable.',
    alertStatus: 'warning',
    dotColor: 'bg-yellow-500',
    icon: Activity,
    iconClass: 'text-yellow-800',
    descriptionClass: 'text-yellow-800',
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <Card className="w-full max-w-md animate-fade-in">
                <Card.Header>
                    <div className="flex items-center gap-3">
                        <AlertTriangle className="w-5 h-5 text-destructive shrink-0" />
                        <div>
                            <Card.Title>Pause Video Uploads</Card.Title>
                            <Text as="p" className="text-sm text-muted-foreground mt-0.5">
                                This will prevent contributors from uploading videos.
                            </Text>
                        </div>
                    </div>
                </Card.Header>
                <Card.Content>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="pause-reason">
                                Reason for pausing <span className="text-destructive">*</span>
                            </Label>
                            <textarea
                                id="pause-reason"
                                rows={3}
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                onBlur={() => setTouched(true)}
                                placeholder="e.g. Scheduled maintenance, storage capacity reached, investigating upload issues…"
                                disabled={loading}
                                className="w-full border-2 border-black rounded px-3 py-2 bg-background text-foreground placeholder:text-muted-foreground resize-none focus:outline-none disabled:opacity-50 text-sm"
                            />
                            {touched && !isValid && (
                                <Text as="p" className="text-xs text-destructive">
                                    A reason is required — it will be shown to contributors.
                                </Text>
                            )}
                            <Text as="p" className="text-xs text-muted-foreground">
                                This message will be displayed to contributors who attempt to upload while uploads are paused.
                            </Text>
                        </div>

                        <div className="flex gap-3 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onCancel}
                                disabled={loading}
                                className="flex-1 justify-center"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={loading}
                                className="flex-1 justify-center bg-destructive hover:bg-destructive/90 text-white border-destructive"
                            >
                                {loading ? <Loader size="sm" variant="secondary" /> : 'Confirm Pause'}
                            </Button>
                        </div>
                    </form>
                </Card.Content>
            </Card>
        </div>
    );
}

function ConfirmResetModal({ onConfirm, onCancel, loading }) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <Card className="w-full max-w-md animate-fade-in">
                <Card.Header>
                    <div className="flex items-center gap-3">
                        <RotateCcw className="w-5 h-5 text-yellow-600 shrink-0" />
                        <div>
                            <Card.Title>Reset Circuit Breaker</Card.Title>
                            <Text as="p" className="text-sm text-muted-foreground mt-0.5">
                                This will restore the circuit breaker to its initial state.
                            </Text>
                        </div>
                    </div>
                </Card.Header>
                <Card.Content className="space-y-4">
                    <Text as="p" className="text-sm text-muted-foreground">
                        Resetting clears all counters and statistics. The circuit breaker will re-enter its default{' '}
                        <span className="font-medium text-foreground">CLOSED</span> (active) state. Use this to recover from an automatically tripped state.
                    </Text>
                    <div className="flex gap-3 pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onCancel}
                            disabled={loading}
                            className="flex-1 justify-center"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={onConfirm}
                            disabled={loading}
                            className="flex-1 justify-center"
                        >
                            {loading ? <Loader size="sm" variant="secondary" /> : 'Confirm Reset'}
                        </Button>
                    </div>
                </Card.Content>
            </Card>
        </div>
    );
}

function StatCard({ label, value }) {
    return (
        <Card className="p-4">
            <Text as="p" className="text-xs text-muted-foreground font-medium mb-1">{label}</Text>
            <Text as="p" className="text-xl font-bold">{value ?? '—'}</Text>
        </Card>
    );
}

export default function CircuitBreakerPage() {
    const [status, setStatus] = useState(null);
    const [loadingStatus, setLoadingStatus] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [showPauseModal, setShowPauseModal] = useState(false);
    const [showResetModal, setShowResetModal] = useState(false);

    const fetchStatus = useCallback(async () => {
        setLoadingStatus(true);
        try {
            const res = await checkCircultBreakerStatus();
            if (res?.data) {
                setStatus(res.data);
            } else {
                toast.error('Failed to fetch status', { description: 'Could not load circuit breaker status.', action: { label: 'Close', onClick: () => {} } });
            }
        } catch {
            toast.error('Failed to fetch status', { description: 'Could not load circuit breaker status.', action: { label: 'Close', onClick: () => {} } });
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
                toast.success('Uploads paused', { description: 'Video uploads have been paused successfully.', action: { label: 'Close', onClick: () => {} } });
            } else {
                toast.error('Action failed', { description: 'Failed to pause uploads. Please try again.', action: { label: 'Close', onClick: () => {} } });
            }
        } catch {
            toast.error('Action failed', { description: 'Failed to pause uploads. Please try again.', action: { label: 'Close', onClick: () => {} } });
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
                toast.success('Uploads resumed', { description: 'Video uploads have been resumed successfully.', action: { label: 'Close', onClick: () => {} } });
            } else {
                toast.error('Action failed', { description: 'Failed to resume uploads. Please try again.', action: { label: 'Close', onClick: () => {} } });
            }
        } catch {
            toast.error('Action failed', { description: 'Failed to resume uploads. Please try again.', action: { label: 'Close', onClick: () => {} } });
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
                toast.success('Circuit breaker reset', { description: 'Circuit breaker has been reset to its initial state.', action: { label: 'Close', onClick: () => {} } });
            } else {
                toast.error('Action failed', { description: 'Failed to reset circuit breaker. Please try again.', action: { label: 'Close', onClick: () => {} } });
            }
        } catch {
            toast.error('Action failed', { description: 'Failed to reset circuit breaker. Please try again.', action: { label: 'Close', onClick: () => {} } });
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

    const formatDate = (value) => {
        if (!value) return '—';
        let date;
        if (typeof value === 'object' && value.seconds != null) {
            date = new Date(value.seconds * 1000);
        } else {
            date = new Date(value);
        }
        if (isNaN(date.getTime())) return '—';
        return date.toLocaleString(undefined, {
            dateStyle: 'medium',
            timeStyle: 'short',
        });
    };

    return (
        <main className="flex flex-1 flex-col items-center overflow-y-auto h-full">
            <div className="w-full max-w-2xl animate-fade-in pt-12 pb-24 px-6">

                {/* Header */}
                <div className="mb-10 flex items-start justify-between gap-4">
                    <div>
                        <Text as="h2" className="mb-2">Video Upload Circuit Breaker</Text>
                        <Text as="p" className="text-muted-foreground">Control and monitor contributor video upload availability.</Text>
                    </div>
                    <Button
                        variant="outline"
                        onClick={fetchStatus}
                        disabled={loadingStatus}
                        title="Refresh status"
                        className="mt-1 px-3"
                    >
                        <RefreshCw className={`w-4 h-4 ${loadingStatus ? 'animate-spin' : ''}`} />
                    </Button>
                </div>

                {/* Status Banner */}
                {loadingStatus ? (
                    <Card className="w-full mb-6 p-6">
                        <div className="flex items-center gap-3 text-muted-foreground">
                            <Loader size="sm" />
                            <Text as="p" className="text-sm">Fetching status…</Text>
                        </div>
                    </Card>
                ) : (
                    <Alert status={config.alertStatus} className="mb-6">
                        <div className="flex items-start gap-3">
                            <div className="relative mt-0.5 shrink-0">
                                <StatusIcon className={`w-6 h-6 ${config.iconClass}`} />
                                <span className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full ${config.dotColor} ring-2 ring-background animate-pulse`} />
                            </div>
                            <div className="flex-1">
                                <div className="flex items-baseline gap-3 flex-wrap">
                                    <Alert.Title>Uploads {config.label}</Alert.Title>
                                    <span className="text-xs font-mono bg-black/10 px-2 py-0.5 rounded">
                                        {stateKey ?? 'N/A'}
                                    </span>
                                </div>
                                <Alert.Description className={config.descriptionClass}>
                                    <p className="mt-1">{config.description}</p>
                                    {status?.reason && (
                                        <div className="mt-3 p-3 bg-black/10 rounded border border-black/10">
                                            <p className="text-xs font-medium uppercase tracking-wide mb-1">Recorded reason</p>
                                            <p className="text-sm">{status.reason}</p>
                                        </div>
                                    )}
                                    {status?.lastUpdated && (
                                        <div className="flex items-center gap-1.5 mt-3 text-xs">
                                            <Clock className="w-3.5 h-3.5" />
                                            Last updated: {formatDate(status.lastUpdated)}
                                        </div>
                                    )}
                                </Alert.Description>
                            </div>
                        </div>
                    </Alert>
                )}

                {/* Stats */}
                {status && !loadingStatus && (
                    <div className="grid grid-cols-2 gap-3 mb-6">
                        <StatCard label="Failure Rate" value={status.failureRate} />
                        <StatCard label="Buffered Calls" value={status.numberOfBufferedCalls} />
                        <StatCard label="Successful Calls" value={status.numberOfSuccessfulCalls} />
                        <StatCard label="Failed Calls" value={status.numberOfFailedCalls} />
                    </div>
                )}

                {/* Controls */}
                {!loadingStatus && (
                    <Card className="w-full mb-6">
                        <Card.Header>
                            <Card.Title>Controls</Card.Title>
                        </Card.Header>
                        <Card.Content className="space-y-4">
                            {isUploadsActive && (
                                <div className="flex items-start gap-4">
                                    <div className="flex-1">
                                        <Text as="p" className="text-sm font-medium">Pause video uploads</Text>
                                        <Text as="p" className="text-xs text-muted-foreground mt-0.5">
                                            Contributors will be informed that uploads are temporarily unavailable.
                                        </Text>
                                    </div>
                                    <Button
                                        onClick={() => setShowPauseModal(true)}
                                        disabled={actionLoading}
                                        className="shrink-0 bg-destructive hover:bg-destructive/90 text-white border-destructive"
                                    >
                                        Pause Uploads
                                    </Button>
                                </div>
                            )}

                            {isManuallyPaused && (
                                <div className="flex items-start gap-4">
                                    <div className="flex-1">
                                        <Text as="p" className="text-sm font-medium">Resume video uploads</Text>
                                        <Text as="p" className="text-xs text-muted-foreground mt-0.5">
                                            Contributors will be able to upload videos again immediately.
                                        </Text>
                                    </div>
                                    <Button
                                        onClick={handleResume}
                                        disabled={actionLoading}
                                        className="shrink-0"
                                    >
                                        {actionLoading ? <Loader size="sm" variant="secondary" /> : 'Resume Uploads'}
                                    </Button>
                                </div>
                            )}

                            {isAutoTripped && (
                                <Alert status="warning">
                                    <Alert.Title>Circuit breaker tripped automatically</Alert.Title>
                                    <Alert.Description className="text-yellow-800">
                                        The system detected a high failure rate and opened the circuit breaker automatically.
                                        Investigate the underlying issue before resuming, then use Reset to restore normal operation.
                                    </Alert.Description>
                                </Alert>
                            )}

                            <div className="border-t-2 border-black pt-4 flex items-start gap-4">
                                <div className="flex-1">
                                    <Text as="p" className="text-sm font-medium">Reset circuit breaker</Text>
                                    <Text as="p" className="text-xs text-muted-foreground mt-0.5">
                                        Clears all counters and returns to the initial closed state. Use to recover from an auto-tripped circuit.
                                    </Text>
                                </div>
                                <Button
                                    variant="outline"
                                    onClick={() => setShowResetModal(true)}
                                    disabled={actionLoading}
                                    className="shrink-0 flex items-center gap-2"
                                >
                                    <RotateCcw className="w-4 h-4" />
                                    Reset
                                </Button>
                            </div>
                        </Card.Content>
                    </Card>
                )}

                {/* About */}
                <Card className="w-full">
                    <Card.Header>
                        <Card.Title className="flex items-center gap-2">
                            <Activity className="w-4 h-4" />
                            About the Circuit Breaker
                        </Card.Title>
                    </Card.Header>
                    <Card.Content>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                            <li className="flex gap-2">
                                <span className="text-green-600 font-bold shrink-0">CLOSED</span>
                                <span>— Normal operation. Uploads are accepted.</span>
                            </li>
                            <li className="flex gap-2">
                                <span className="text-red-600 font-bold shrink-0">FORCED OPEN</span>
                                <span>— Manually paused by an admin. All upload attempts are rejected.</span>
                            </li>
                            <li className="flex gap-2">
                                <span className="text-red-600 font-bold shrink-0">OPEN</span>
                                <span>— Uploads suspended. May be manually paused or tripped due to failures.</span>
                            </li>
                            <li className="flex gap-2">
                                <span className="text-yellow-600 font-bold shrink-0">HALF OPEN</span>
                                <span>— Probing phase. A limited number of calls are allowed to test recovery.</span>
                            </li>
                        </ul>
                    </Card.Content>
                </Card>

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
