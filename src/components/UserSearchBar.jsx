import { useState, useEffect, useRef } from "react";
import { Search, X } from "lucide-react";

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
        <div className={`relative flex items-center ${className}`}>
            <Search className="absolute left-3 w-4 h-4 text-text-muted pointer-events-none" />
            <input
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={placeholder}
                className="w-full pl-9 pr-9 py-2 bg-dark-sidebar border border-dark-border rounded-lg text-white text-sm placeholder-text-muted focus:outline-none focus:border-cyan-accent transition"
            />
            {value && (
                <button
                    onClick={handleClear}
                    className="absolute right-3 text-text-muted hover:text-white transition cursor-pointer"
                    aria-label="Clear search"
                >
                    <X className="w-4 h-4" />
                </button>
            )}
        </div>
    );
}
