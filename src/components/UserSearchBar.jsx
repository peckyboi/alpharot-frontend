import { useState, useEffect, useRef } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/retroui/Input";

/**
 * Reusable debounced search bar for user lookups.
 * Props:
 *   onSearch(query: string) — called after debounce delay with the current input value
 *   placeholder            — input placeholder text (default: "Search by name, username or email...")
 *   debounceMs             — debounce delay in ms (default: 350)
 *   className              — optional wrapper class overrides
 */
export default function UserSearchBar({
                                          onSearch,
                                          placeholder = "Search by name, username or email...",
                                          debounceMs = 350,
                                          className = "",
                                      }) {
    const [value, setValue] = useState("");
    const timerRef = useRef(null);

    useEffect(() => {
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
            onSearch(value.trim());
        }, debounceMs);

        return () => clearTimeout(timerRef.current);
    }, [value]);

    const handleClear = () => {
        setValue("");
        onSearch("");
    };

    return (
        <div className={`relative ${className}`}>
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground z-10 pointer-events-none" />
            <Input
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={placeholder}
                className="pl-9 pr-9"
            />
            {value && (
                <button
                    type="button"
                    onClick={handleClear}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition cursor-pointer"
                    aria-label="Clear search"
                >
                    <X className="w-4 h-4" />
                </button>
            )}
        </div>
    );
}
