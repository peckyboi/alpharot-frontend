import { useEffect, useState, useCallback } from "react";
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from "lucide-react";
import { showToast } from "../../components/Toast";
import { getApprovedTags } from "../../services/tagService";
import { getSuggestedDefinitions, reviewDefinition, getDictionarySummary } from "../../services/dictionaryService";
import { Button } from "@/components/retroui/Button";
import { Badge } from "@/components/retroui/Badge";
import { Dialog } from "@/components/retroui/Dialog";
import { Loader } from "@/components/retroui/Loader";
import { Select } from "@/components/retroui/Select";
import { Label } from "@/components/retroui/Label";

const PAGE_SIZE = 10;

const toDate = (val) => {
    if (!val) return null;
    if (typeof val === "string") return new Date(val);
    if (val.seconds != null) return new Date(val.seconds * 1000);
    return null;
};
const formatDate = (val) => {
    const d = toDate(val);
    if (!d) return "N/A";
    return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
};
const getPreview = (text, len = 80) => {
    if (!text) return "No content";
    return text.length > len ? `${text.slice(0, len)}…` : text;
};

function StatusBadge({ isApproved, reviewedAt }) {
    const isRejected = reviewedAt && !isApproved;
    if (isRejected)
        return <Badge size="sm" className="bg-red-500 text-white border-2 border-black justify-center">Rejected</Badge>;
    if (isApproved)
        return <Badge size="sm" className="bg-green-500 text-white border-2 border-black justify-center">Approved</Badge>;
    return <Badge size="sm" className="bg-orange-400 text-white border-2 border-black justify-center">Pending</Badge>;
}

function Pagination({ currentPage, totalPages, hasNext, hasPrevious, onPage }) {
    if (totalPages <= 1) return null;
    return (
        <div className="flex items-center justify-center gap-2 py-3 border-t-2 border-black">
            <Button variant="outline" size="sm" disabled={!hasPrevious} onClick={() => onPage(currentPage - 1)} className="gap-1 border-2 border-black">
                <ChevronLeft className="w-3 h-3" /> Previous
            </Button>
            <div className="flex gap-1">
                {[...Array(totalPages)].map((_, i) => (
                    <Button key={i} variant={currentPage === i ? "default" : "outline"} size="sm"
                            onClick={() => onPage(i)} className="w-8 h-8 p-0 justify-center border-2 border-black">
                        {i + 1}
                    </Button>
                ))}
            </div>
            <Button variant="outline" size="sm" disabled={!hasNext} onClick={() => onPage(currentPage + 1)} className="gap-1 border-2 border-black">
                Next <ChevronRight className="w-3 h-3" />
            </Button>
        </div>
    );
}

function ReviewDialog({ item, tagName, onClose, onReviewed }) {
    const [actionLoading, setActionLoading] = useState(null);
    if (!item) return null;
    const isPending = !item.reviewedAt;

    const handleReview = async (isApprove) => {
        setActionLoading(isApprove ? "approve" : "reject");
        try {
            await reviewDefinition(item.tagId, item.id, isApprove);
            showToast(`Definition ${isApprove ? "approved" : "rejected"} successfully`, "success");
            onReviewed();
        } catch (err) {
            showToast(err.message || "Action failed", "error");
        } finally {
            setActionLoading(null);
        }
    };

    return (
        <Dialog open={!!item} onOpenChange={(open) => { if (!open) onClose(); }}>
            <Dialog.Content size="lg" aria-describedby={undefined}>
                <Dialog.Header>
                    <span className="font-head font-bold text-base">Review Definition</span>
                </Dialog.Header>
                <div className="px-5 py-4 border-b-2 border-black bg-muted">
                    <p className="text-xs text-muted-foreground font-sans mb-1">Tag</p>
                    <p className="text-sm font-head font-semibold text-foreground">{tagName}</p>
                    <p className="text-xs text-muted-foreground font-sans mt-3 mb-1">Definition</p>
                    <p className="text-sm text-foreground font-sans wrap-break-word">{item.definition}</p>
                    <div className="mt-3 flex items-center gap-3 flex-wrap">
                        <StatusBadge isApproved={item.isApproved} reviewedAt={item.reviewedAt} />
                        <span className="text-xs text-muted-foreground font-sans">Submitted {formatDate(item.createdAt)}</span>
                        {item.reviewedAt && <span className="text-xs text-muted-foreground font-sans">· Reviewed {formatDate(item.reviewedAt)}</span>}
                    </div>
                </div>
                <Dialog.Footer>
                    <Button variant="outline" onClick={onClose} className="border-2 border-black">Close</Button>
                    {isPending && (
                        <>
                            <Button onClick={() => handleReview(false)} disabled={!!actionLoading}
                                    className="bg-destructive text-white border-2 border-black hover:bg-red-600">
                                {actionLoading === "reject" ? "Rejecting…" : "✕ Reject"}
                            </Button>
                            <Button variant="outline" onClick={() => handleReview(true)} disabled={!!actionLoading}
                                    className="border-2 border-black text-green-700 hover:bg-green-100">
                                {actionLoading === "approve" ? "Approving…" : "✓ Approve"}
                            </Button>
                        </>
                    )}
                </Dialog.Footer>
            </Dialog.Content>
        </Dialog>
    );
}

function TagSection({ tag, counts, currentDefinition, status, onReviewItem }) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [data, setData] = useState(null);
    const [page, setPage] = useState(0);
    const [loading, setLoading] = useState(false);

    const countForStatus = counts == null ? null : (
        status === "pending"  ? counts.pending  :
            status === "approved" ? counts.approved :
                status === "rejected" ? counts.rejected :
                    counts.total
    );
    const isEmpty = countForStatus != null && countForStatus === 0;

    const loadData = useCallback(async (p) => {
        setLoading(true);
        try {
            const result = await getSuggestedDefinitions(tag.tagId, status, p, PAGE_SIZE);
            setData(result);
        } catch (err) {
            showToast(err.message || "Failed to load definitions", "error");
        } finally {
            setLoading(false);
        }
    }, [tag.tagId, status]);

    useEffect(() => { if (isExpanded && !data && !isEmpty) loadData(0); }, [isExpanded, data, isEmpty, loadData]);

    const handlePageChange = (p) => { setPage(p); loadData(p); };
    const refresh = useCallback(() => loadData(page), [loadData, page]);

    const items = data?.definitions ?? [];
    const total = data?.totalDefinitions;

    return (
        <>
            <div
                onClick={() => !isEmpty && setIsExpanded((v) => !v)}
                className={`grid grid-cols-[2fr_1fr_40px] items-center px-6 py-4 transition border-b-2 border-black last:border-b-0 ${
                    isEmpty ? "opacity-50 cursor-default" : "hover:bg-muted cursor-pointer"
                }`}
            >
                <span className="text-foreground font-head font-semibold text-sm truncate pr-4">{tag.tagName}</span>
                <div className="flex justify-center">
                    {countForStatus == null
                        ? <span className="text-muted-foreground text-sm font-sans">—</span>
                        : countForStatus === 0
                            ? <span className="text-muted-foreground text-sm font-sans">None</span>
                            : <span className="text-sm font-sans text-foreground font-medium">{countForStatus}</span>
                    }
                </div>
                <div className="flex justify-end text-muted-foreground">
                    {!isEmpty && (
                        loading && !data ? <Loader size="sm" /> : isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                    )}
                </div>
            </div>

            {isExpanded && (
                <div className="bg-muted/30 border-b-2 border-black">
                    {/* Current approved definition */}
                    <div className="px-8 py-4 border-b-2 border-black bg-primary/15">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="text-xs font-head font-bold text-purple-800 uppercase tracking-widest">Current Definition</span>
                        </div>
                        {currentDefinition
                            ? <p className="text-sm font-sans font-normal text-muted-foreground leading-relaxed border-l-4 border-purple-800 pl-3">{currentDefinition}</p>
                            : <p className="text-sm font-sans text-muted-foreground italic border-l-4 border-purple-800/30 pl-3">Not set</p>
                        }
                    </div>
                    {loading && !data ? (
                        <div className="flex items-center justify-center gap-2 py-6 text-muted-foreground">
                            <Loader size="sm" /><span className="text-sm font-sans">Loading definitions…</span>
                        </div>
                    ) : items.length === 0 ? (
                        <div className="py-5 text-center text-sm text-muted-foreground font-sans">No definitions found for this scope</div>
                    ) : (
                        <>
                            <div className="grid grid-cols-[3fr_1fr_1fr_1fr] px-8 py-2 border-b-2 border-black bg-muted">
                                <span className="text-xs text-muted-foreground font-medium">Definition{total != null ? ` (${total})` : ""}</span>
                                <span className="text-xs text-muted-foreground font-medium">Submitted</span>
                                <span className="text-xs text-muted-foreground font-medium text-center">Status</span>
                                <span className="text-xs text-muted-foreground font-medium text-right">Action</span>
                            </div>
                            {items.map((item, idx) => (
                                <div key={item.id}
                                     className={`grid grid-cols-[3fr_1fr_1fr_1fr] items-center px-8 py-3 transition hover:bg-muted ${idx !== items.length - 1 ? "border-b border-black/20" : ""}`}>
                                    <span className="text-sm font-sans text-muted-foreground truncate pr-4">{getPreview(item.definition)}</span>
                                    <span className="text-sm font-sans text-muted-foreground">{formatDate(item.createdAt)}</span>
                                    <div className="flex justify-center">
                                        <StatusBadge isApproved={item.isApproved} reviewedAt={item.reviewedAt} />
                                    </div>
                                    <div className="flex justify-end">
                                        <button onClick={() => onReviewItem({ ...item, tagId: tag.tagId, _refresh: refresh }, tag.tagName)}
                                                className="text-muted-foreground hover:text-foreground text-sm font-sans transition cursor-pointer underline underline-offset-2">
                                            review &gt;
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {data && <Pagination currentPage={data.currentPage} totalPages={data.totalPages} hasNext={data.hasNext} hasPrevious={data.hasPrevious} onPage={handlePageChange} />}
                        </>
                    )}
                </div>
            )}
        </>
    );
}

export default function DefinitionsTab() {
    const [tags, setTags] = useState([]);
    const [tagsLoading, setTagsLoading] = useState(true);
    const [countsMap, setCountsMap] = useState({});
    const [status, setStatus] = useState("all");
    const [reviewItem, setReviewItem] = useState(null);
    const [reviewTagName, setReviewTagName] = useState("");

    useEffect(() => {
        const loadData = async () => {
            setTagsLoading(true);
            try {
                const [tagsResult, summaryResult] = await Promise.allSettled([
                    getApprovedTags(),
                    getDictionarySummary(),
                ]);
                if (tagsResult.status === "fulfilled") {
                    setTags(tagsResult.value?.data || []);
                } else {
                    showToast(tagsResult.reason?.message || "Failed to load tags", "error");
                }
                if (summaryResult.status === "fulfilled") {
                    const map = {};
                    (summaryResult.value || []).forEach(({ tagId, definitionCount, currentDefinition }) => {
                        map[tagId] = { counts: definitionCount, currentDefinition: currentDefinition ?? null };
                    });
                    setCountsMap(map);
                }
            } finally {
                setTagsLoading(false);
            }
        };
        loadData();
    }, []);

    const refreshSummary = useCallback(async () => {
        try {
            const summary = await getDictionarySummary();
            const map = {};
            (summary || []).forEach(({ tagId, definitionCount, currentDefinition }) => {
                map[tagId] = { counts: definitionCount, currentDefinition: currentDefinition ?? null };
            });
            setCountsMap(map);
        } catch {
            // non-fatal
        }
    }, []);

    const openReview = (item, tagName) => { setReviewItem(item); setReviewTagName(tagName); };
    const closeReview = () => setReviewItem(null);
    const handleReviewed = () => {
        if (reviewItem?._refresh) reviewItem._refresh();
        refreshSummary();
        closeReview();
    };

    return (
        <div>
            <div className="mb-6 flex items-center gap-4">
                <Label>Status:</Label>
                <Select value={status} onValueChange={setStatus}>
                    <Select.Trigger><Select.Value /></Select.Trigger>
                    <Select.Content>
                        <Select.Item value="all">All</Select.Item>
                        <Select.Item value="pending">Pending</Select.Item>
                        <Select.Item value="approved">Approved</Select.Item>
                        <Select.Item value="rejected">Rejected</Select.Item>
                    </Select.Content>
                </Select>
            </div>

            <div className="border-2 border-black rounded overflow-hidden shadow-md">
                <div className="grid grid-cols-[2fr_1fr_40px] px-6 py-3 bg-muted border-b-2 border-black">
                    <span className="text-muted-foreground text-sm font-medium">Tag</span>
                    <span className="text-muted-foreground text-sm font-medium text-center">Definitions</span>
                    <span className="text-muted-foreground text-sm font-medium text-right">Expand</span>
                </div>
                <div className="flex flex-col bg-background">
                    {tagsLoading ? (
                        <div className="flex items-center justify-center py-12"><Loader size="md" /></div>
                    ) : tags.length === 0 ? (
                        <div className="p-8 text-center text-muted-foreground text-sm font-sans">No tags found.</div>
                    ) : (
                        tags.map((tag) => (
                            <TagSection
                                key={`${tag.tagId}-definition-${status}`}
                                tag={tag}
                                counts={countsMap[tag.tagId]?.counts ?? null}
                                currentDefinition={countsMap[tag.tagId]?.currentDefinition ?? null}
                                status={status}
                                onReviewItem={openReview}
                            />
                        ))
                    )}
                </div>
            </div>

            <ReviewDialog item={reviewItem} tagName={reviewTagName} onClose={closeReview} onReviewed={handleReviewed} />
        </div>
    );
}