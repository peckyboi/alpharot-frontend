import { useState } from "react";
import { TrendingUp, Hash, X, Search } from "lucide-react";
import { Text } from "@/components/retroui/Text";
import { Input } from "@/components/retroui/Input";
import { Button } from "@/components/retroui/Button";
import { Badge } from "@/components/retroui/Badge";
import { Card } from "@/components/retroui/Card";

/**
 * TrendingTopics - Displays trending topics/tags
 * @param {Array} topics - Array of trending tag objects
 * @param {Function} onTopicClick - Callback when a topic is clicked
 * @param {Function} onReset - Callback to reset filter and show all content
 * @param {Number} selectedTagId - Currently selected tag ID
 */
export default function TrendingTopics({ topics = [], trendingTopics = [], onTopicClick, onReset, selectedTagId }) {
    const [searchQuery, setSearchQuery] = useState("");

    // When searching, filter from all topics; otherwise show trending topics
    const displayTopics = searchQuery.trim()
        ? topics.filter(topic =>
            topic.tagName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (topic.tagDesc && topic.tagDesc.toLowerCase().includes(searchQuery.toLowerCase()))
        )
        : trendingTopics;

    return (
        <div className="trending-scroll w-80 h-[90%] bg-card border-2 border-border rounded-base shadow-md p-6 overflow-y-auto">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
                <TrendingUp className="w-6 h-6 text-primary" />
                <Text as="h4">Trending Topics</Text>
            </div>

            {/* Search Bar */}
            <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                    type="text"
                    placeholder="Search topics..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-9"
                />
                {searchQuery && (
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-1 top-1/2 -translate-y-1/2 w-7 h-7"
                    >
                        <X className="w-4 h-4" />
                    </Button>
                )}
            </div>

            {/* Trending Topics List */}
            <div className="space-y-3">
                {displayTopics.length > 0 ? (
                    displayTopics.map((topic, index) => {
                        const isSelected = selectedTagId === topic.tagId;
                        return (
                            <Card
                                key={topic.tagId || index}
                                onClick={() => onTopicClick && onTopicClick(topic.tagId)}
                                className={`w-full cursor-pointer p-4 ${
                                    isSelected
                                        ? "bg-primary text-primary-foreground shadow-none translate-x-0.75 translate-y-0.75"
                                        : "hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-sm"
                                }`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <Hash className={`w-4 h-4 shrink-0 ${isSelected ? "text-primary-foreground" : "text-primary"}`} />
                                            <Text as="h6" className={`wrap-break-word ${isSelected ? "text-primary-foreground" : ""}`}>
                                                {topic.tagName}
                                            </Text>
                                        </div>
                                        {topic.tagDesc && (
                                            <Text as="p" className={`text-sm line-clamp-2 ${isSelected ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                                                {topic.tagDesc}
                                            </Text>
                                        )}
                                    </div>
                                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                                        <Badge variant={isSelected ? "solid" : "outline"} size="sm">
                                            #{index + 1}
                                        </Badge>
                                        {topic.contentCount !== undefined && (
                                            <Text as="p" className={`text-xs ${isSelected ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                                                {topic.contentCount} {topic.contentCount === 1 ? "video" : "videos"}
                                            </Text>
                                        )}
                                    </div>
                                </div>
                            </Card>
                        );
                    })
                ) : (
                    <div className="flex flex-col items-center justify-center py-12">
                        <TrendingUp className="w-12 h-12 mb-3 text-muted-foreground opacity-50" />
                        <Text as="p" className="text-sm text-center text-muted-foreground">
                            {searchQuery
                                ? `No topics found for "${searchQuery}"`
                                : "No trending topics available"}
                        </Text>
                    </div>
                )}
            </div>

            <style>{`
                .trending-scroll::-webkit-scrollbar {
                    width: 6px;
                }
                .trending-scroll::-webkit-scrollbar-track {
                    background: var(--muted);
                    border-left: 2px solid var(--border);
                }
                .trending-scroll::-webkit-scrollbar-thumb {
                    background: var(--primary);
                    border: 2px solid var(--border);
                }
                .trending-scroll::-webkit-scrollbar-thumb:hover {
                    background: var(--primary-hover);
                }
            `}</style>
        </div>
    );
}
