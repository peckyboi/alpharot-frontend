import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Tag } from "lucide-react";
import EditableTagPill from "./EditableTagPill";

// DraggableTag renders a portal ghost at document.body level during drag,completely bypassing modal stacking contexts and overflow clipping.
function DraggableTag({ tag, onStop, onDragStart, onDragEnd }) {
    const tagRef = useRef(null);
    const [dragging, setDragging] = useState(false);
    const [ghostPos, setGhostPos] = useState({ x: 0, y: 0 });
    const offsetRef = useRef({ x: 0, y: 0 });

    const handleMouseDown = (e) => {
        e.preventDefault();
        const rect = tagRef.current.getBoundingClientRect();
        offsetRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        setGhostPos({ x: e.clientX - offsetRef.current.x, y: e.clientY - offsetRef.current.y });
        setDragging(true);
        onDragStart?.();
    };

    useEffect(() => {
        if (!dragging) return;

        const handleMouseMove = (e) => {
            setGhostPos({
                x: e.clientX - offsetRef.current.x,
                y: e.clientY - offsetRef.current.y,
            });
        };

        const handleMouseUp = (e) => {
            setDragging(false);
            onDragEnd?.();
            onStop(e, tag);
        };

        document.addEventListener("mousemove", handleMouseMove);
        document.addEventListener("mouseup", handleMouseUp);
        return () => {
            document.removeEventListener("mousemove", handleMouseMove);
            document.removeEventListener("mouseup", handleMouseUp);
        };
    }, [dragging]);

    return (
        <>
            {/* Original tag — dims while dragging so user sees it "lift" */}
            <span
                ref={tagRef}
                onMouseDown={handleMouseDown}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border select-none bg-cyan-900/30 border-cyan-700 text-cyan-300 hover:bg-cyan-900/50 ${
                    dragging ? "opacity-30 cursor-grabbing" : "cursor-grab"
                }`}
            >
                <Tag className="w-3 h-3" />
                {tag.tagName}
            </span>

            {/* Ghost — rendered at document.body via portal, always on top */}
            {dragging &&
                createPortal(
                    <span
                        style={{
                            position: "fixed",
                            left: ghostPos.x,
                            top: ghostPos.y,
                            zIndex: 99999,
                            pointerEvents: "none",
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border cursor-grabbing select-none bg-cyan-900/80 border-cyan-500 text-cyan-200 shadow-xl"
                    >
                        <Tag className="w-3 h-3" />
                        {tag.tagName}
                    </span>,
                    document.body
                )}
        </>
    );
}

/**
 * Shared drag-and-drop tag management component
 * Used by: AllVideosTab, FlaggedContentTab, VideoReviewPage
 */
export default function DraggableTagManagement({
                                                   assignedTagIds = [],
                                                   allTags = [],
                                                   onRemoveTag,
                                                   onAddTag,
                                                   removingTag = null,
                                                   isDragging = false,
                                                   onDragStart,
                                                   onDragEnd,
                                               }) {
    const [tagSearchQuery, setTagSearchQuery] = useState("");

    const handleDragStop = (e, tag) => {
        onDragEnd?.();

        const modalDropZone = document.getElementById("modal-tag-drop-zone");
        if (!modalDropZone) return;

        const rect = modalDropZone.getBoundingClientRect();
        const mouseX = e.clientX;
        const mouseY = e.clientY;

        if (
            mouseX >= rect.left &&
            mouseX <= rect.right &&
            mouseY >= rect.top &&
            mouseY <= rect.bottom
        ) {
            if (!assignedTagIds?.includes(tag.tagId)) {
                onAddTag?.(tag.tagId);
            }
        }
    };

    return (
        <>
            <h3 className="text-sm font-semibold text-white mb-3">Tags</h3>

            {/* Assigned Tags - Drop Zone */}
            <div
                id="modal-tag-drop-zone"
                className={`min-h-[60px] p-3 border-2 border-dashed rounded-lg mb-4 ${
                    isDragging
                        ? "border-cyan-accent bg-cyan-900/20"
                        : "border-dark-border bg-dark-sidebar"
                }`}
            >
                <p className="text-xs text-text-secondary mb-2">
                    {isDragging ? "Drop tag here to assign" : "Assigned tags:"}
                </p>
                <div className="flex flex-wrap gap-2">
                    {assignedTagIds && assignedTagIds.length > 0 ? (
                        assignedTagIds.map((tagId) => (
                            <EditableTagPill
                                key={tagId}
                                tagId={tagId}
                                onRemove={() => onRemoveTag?.(tagId)}
                                removing={removingTag === tagId}
                            />
                        ))
                    ) : (
                        <p className="text-text-muted text-sm">No tags assigned yet</p>
                    )}
                </div>
            </div>

            {/* Available Tags - Draggable Pool */}
            <div className="bg-dark-bg border border-dark-border rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-semibold text-white">
                        Available Tags (Drag to Assign)
                    </h4>
                    <input
                        type="text"
                        value={tagSearchQuery}
                        onChange={(e) => setTagSearchQuery(e.target.value)}
                        placeholder="Search..."
                        className="px-2 py-1 bg-dark-sidebar border border-dark-border rounded text-white text-xs placeholder-text-secondary focus:outline-none focus:border-cyan-accent transition w-32"
                    />
                </div>
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                    {allTags
                        .filter(
                            (tag) =>
                                tag.tagName
                                    .toLowerCase()
                                    .includes(tagSearchQuery.toLowerCase()) &&
                                !assignedTagIds?.includes(tag.tagId)
                        )
                        .map((tag) => (
                            <DraggableTag
                                key={tag.tagId}
                                tag={tag}
                                onDragStart={onDragStart}
                                onDragEnd={onDragEnd}
                                onStop={(e) => handleDragStop(e, tag)}
                            />
                        ))}
                </div>
            </div>
        </>
    );
}
