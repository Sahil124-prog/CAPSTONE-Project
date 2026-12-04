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
        className="w-full bg-transparent border-none px-3 py-2 text-[#1E3A2A] placeholder:text-[#9A9080] focus:outline-none focus:ring-0 text-[14px] font-medium"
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
          className="text-[#6B6B6B] hover:text-[#1E3A2A] p-1.5 rounded-[4px] hover:bg-[#EEE8D8] transition-colors cursor-pointer"
        >
          ✕
        </button>
      )}

      {/* Autocomplete Dropdown */}
      {isOpen && suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 top-full mt-2 bg-[#F7F3E8] border border-[#C8B97A] rounded-[6px] overflow-hidden z-50 divide-y divide-[#D9D0B8]">
          {suggestions.map((item, idx) => (
            <li
              key={`${item.code}_${idx}`}
              onMouseDown={() => handleChoose(item)}
              className={`px-4 py-2.5 cursor-pointer flex items-center justify-between gap-3 transition-colors ${
                idx === activeIndex ? "bg-[#E8E0CC]" : "hover:bg-[#EEE8D8]"
              }`}
            >
              <div className="flex flex-col">
                <span className="text-sm font-bold text-[#1E3A2A]">
                  {item.term}
                </span>
                <span className="text-[11px] font-medium text-[#5A7A62]">
                  {item.tradition}
                </span>
              </div>
              <span className="font-mono text-xs font-semibold text-[#F2EDDF] bg-[#2D5A3D] px-2 py-0.5 rounded-[4px]">
                {item.code}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
