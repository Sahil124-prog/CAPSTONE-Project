import { useState, useEffect, useRef } from "react";

export function AutocompleteInput({
  value,
  onChange,
  onSelectSuggestion,
  onClearText,
  onFocus,
  onBlur,
  placeholder,
  tradition,
  mode,
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const skipFetchRef = useRef(false);
  const wrapperRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced 250ms fetch on keystroke
  useEffect(() => {
    if (skipFetchRef.current) {
      skipFetchRef.current = false;
      return;
    }

    const trimmed = value.trim();
    if (trimmed.length < 1) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `http://localhost:8000/api/suggest?q=${encodeURIComponent(
            trimmed
          )}&tradition=${encodeURIComponent(tradition)}&mode=${encodeURIComponent(
            mode
          )}`
        );
        if (res.ok) {
          const data = await res.json();
          const list = data.suggestions || [];
          setSuggestions(list);
          setIsOpen(list.length > 0);
          setActiveIndex(-1);
        }
      } catch (err) {
        console.error("Autocomplete error:", err);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [value, tradition, mode]);

  const handleChoose = (item) => {
    skipFetchRef.current = true;
    const chosenValue = mode === "icd11" ? item.code : item.term;
    setSuggestions([]);
    setIsOpen(false);
    setActiveIndex(-1);
    onSelectSuggestion(chosenValue);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      setIsOpen(false);
      if (isOpen && activeIndex >= 0 && suggestions[activeIndex]) {
        e.preventDefault();
        handleChoose(suggestions[activeIndex]);
      }
      return;
    }

    if (!isOpen || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(prev + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div ref={wrapperRef} className="relative flex-1 flex items-center w-full">
      <input
        type="text"
        value={value}
        onChange={onChange}
        onFocus={(e) => {
          if (suggestions.length > 0) setIsOpen(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          onBlur?.(e);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        className="w-full bg-transparent border-none px-4 py-3 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0 text-lg font-medium"
      />

      {value && (
        <button
          type="button"
          onClick={() => {
            setSuggestions([]);
            setIsOpen(false);
            onClearText();
          }}
          title="Clear input text"
          className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
        >
          ✕
        </button>
      )}

      {/* Autocomplete Dropdown */}
      {isOpen && suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 top-full mt-2 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-50 divide-y divide-slate-100">
          {suggestions.map((item, idx) => (
            <li
              key={`${item.code}_${idx}`}
              onMouseDown={() => handleChoose(item)}
              className={`px-4 py-2.5 cursor-pointer flex items-center justify-between gap-3 transition-colors ${
                idx === activeIndex ? "bg-indigo-50" : "hover:bg-slate-50"
              }`}
            >
              <div className="flex flex-col">
                <span className="text-sm font-bold text-slate-800">
                  {item.term}
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  {item.tradition}
                </span>
              </div>
              <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                {item.code}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}