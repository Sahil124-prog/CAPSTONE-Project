import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { AutocompleteInput } from "./components/AutocompleteInput";
import { TraditionExplorer } from "./components/TraditionExplorer";
import { HelpModal } from "./components/HelpModal";

const isBrowserReload = () => {
  const navEntries = performance.getEntriesByType?.("navigation");
  return navEntries && navEntries[0]?.type === "reload";
};

if (isBrowserReload()) {
  sessionStorage.removeItem("ayulink_last_mode");
  sessionStorage.removeItem("ayulink_last_term");
  sessionStorage.removeItem("ayulink_last_tradition");
  sessionStorage.removeItem("ayulink_last_results");
  sessionStorage.removeItem("ayulink_last_searched");
  sessionStorage.removeItem("ayulink_reviewed_items");
}

function LotusIcon({ className = "w-8 h-7" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 40 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M20 4C17.2 9.5 16.5 15.8 20 23C23.5 15.8 22.8 9.5 20 4Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M19.5 23C14.2 19.2 11.2 13.8 11.5 7.5C15.5 9.8 18.2 15.2 19.5 23Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M20.5 23C25.8 19.2 28.8 13.8 28.5 7.5C24.5 9.8 21.8 15.2 20.5 23Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M18.8 23.5C12.2 22.8 6.8 19.2 4.5 13.5C10.2 13.8 15.2 17.5 18.8 23.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M21.2 23.5C27.8 22.8 33.2 19.2 35.5 13.5C29.8 13.8 24.8 17.5 21.2 23.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M9 26.5C14 25 26 25 31 26.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Dashboard() {
  const [mode, setMode] = useState(
    () => sessionStorage.getItem("ayulink_last_mode") || "namaste"
  );
  const [activeTab, setActiveTab] = useState("search");
  const [resultTab, setResultTab] = useState("overview");
  const [selectedResultIndex, setSelectedResultIndex] = useState(0);
  const [searchTerm, setSearchTerm] = useState(
    () => sessionStorage.getItem("ayulink_last_term") || ""
  );
  const [tradition, setTradition] = useState(
    () => sessionStorage.getItem("ayulink_last_tradition") || "Ayurveda"
  );
  const [results, setResults] = useState(() => {
    const saved = sessionStorage.getItem("ayulink_last_results");
    return saved ? JSON.parse(saved) : [];
  });
  const [searched, setSearched] = useState(
    () => sessionStorage.getItem("ayulink_last_searched") === "true"
  );
  const [reviewedItems, setReviewedItems] = useState(() => {
    const saved = sessionStorage.getItem("ayulink_reviewed_items");
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });
  const [compareTray, setCompareTray] = useState([]);
  const [searchHistory, setSearchHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("search_history") || "[]");
    } catch {
      return [];
    }
  });
  const [didYouMean, setDidYouMean] = useState(null);
  const [, setInputFocused] = useState(false);
  const [focusIndex, setFocusIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  // Auth State
  const [userRole, setUserRole] = useState(null);
  const [userName, setUserName] = useState(null);
  const navigate = useNavigate();

  const serifStyle = { fontFamily: '"Playfair Display", Georgia, serif' };
  const sansStyle = { fontFamily: '"Inter", system-ui, -apple-system, sans-serif' };

  useEffect(() => {
    const role = localStorage.getItem("ayulink_active_role");
    const name = localStorage.getItem("ayulink_active_name");

    if (!role) {
      navigate("/login");
    } else {
      setUserRole(role);
      setUserName(role.toLowerCase() === "admin" ? "Sahil" : name);
    }
  }, [navigate]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [userMenuOpen]);

  const handleToggleCompare = (card) => {
    const id =
      card.namaste_code || `${card.namaste_term || searchTerm}_${card.code}`;
    setCompareTray((prev) => {
      const exists = prev.some((item) => item.id === id);
      if (exists) return prev.filter((item) => item.id !== id);
      const entry = {
        id,
        queryParam:
          card.namaste_code && card.namaste_code !== "GOLD"
            ? card.namaste_code
            : card.namaste_term || searchTerm,
        label: card.namaste_term || searchTerm,
        data: {
          namaste_code: card.namaste_code || "N/A",
          namaste_term: card.namaste_term || searchTerm,
          tradition: card.tradition || tradition,
          description:
            card.description ||
            "Traditional clinical concept indexed in NAMASTE.",
          icd11_code: card.code,
          icd11_term: card.term,
          confidence: card.confidence,
          icd10_code: card.icd10_code || "N/A",
        },
      };
      if (prev.length >= 2) return [prev[1], entry];
      return [...prev, entry];
    });
  };

  const saveToHistory = (term) => {
    const clean = term.trim();
    if (!clean) return;
    setSearchHistory((prev) => {
      const updated = [
        clean,
        ...prev.filter((h) => h.toLowerCase() !== clean.toLowerCase()),
      ].slice(0, 10);
      localStorage.setItem("search_history", JSON.stringify(updated));
      return updated;
    });
  };

  const clearHistory = () => {
    setSearchHistory([]);
    localStorage.removeItem("search_history");
  };

  const clearSearchState = () => {
    setSearchTerm("");
    setResults([]);
    setSearched(false);
    setDidYouMean(null);
    setFocusIndex(-1);
    setSelectedResultIndex(0);
    sessionStorage.removeItem("ayulink_last_term");
    sessionStorage.removeItem("ayulink_last_results");
    sessionStorage.removeItem("ayulink_last_searched");
  };

  // Global Keyboard Navigation: ArrowDown / ArrowUp / Enter / Escape
  useEffect(() => {
    const handler = (e) => {
      const tag = document.activeElement?.tagName;
      const isTyping =
        tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA";

      if (e.key === "Escape") {
        if (userMenuOpen) {
          setUserMenuOpen(false);
          return;
        }
        if (isTyping) {
          document.activeElement.blur();
        } else if (results.length > 0 || searched) {
          clearSearchState();
        }
        return;
      }

      if (isTyping || results.length === 0 || activeTab !== "search") return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setFocusIndex((i) => Math.min(i + 1, results.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocusIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter" && focusIndex >= 0 && results[focusIndex]) {
        e.preventDefault();
        const selected = results[focusIndex];
        const detailSlug = encodeURIComponent(
          selected.namaste_code || selected.code
        );
        navigate(`/detail/${detailSlug}`, {
          state: {
            result: selected,
            searchedTerm: selected.namaste_term || searchTerm,
            tradition: selected.tradition || tradition,
          },
        });
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [results, focusIndex, searched, searchTerm, tradition, activeTab, userMenuOpen, navigate]);

  const handleModeSwitch = (newMode) => {
    if (newMode === mode) return;
    setMode(newMode);
    sessionStorage.setItem("ayulink_last_mode", newMode);
    clearSearchState();
    if (newMode === "icd11" && tradition === "Ayurveda") {
      setTradition("All");
    } else if (newMode === "namaste" && tradition === "All") {
      setTradition("Ayurveda");
    }
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setSearchTerm(val);

    if (val.trim() === "") {
      setResults([]);
      setSearched(false);
      setDidYouMean(null);
      setFocusIndex(-1);
      setSelectedResultIndex(0);
      sessionStorage.removeItem("ayulink_last_term");
      sessionStorage.removeItem("ayulink_last_results");
      sessionStorage.removeItem("ayulink_last_searched");
    }
  };

  const handleLogout = () => {
    setUserMenuOpen(false);
    localStorage.removeItem("ayulink_active_role");
    localStorage.removeItem("ayulink_active_name");
    clearSearchState();
    sessionStorage.removeItem("ayulink_last_mode");
    sessionStorage.removeItem("ayulink_last_tradition");
    sessionStorage.removeItem("ayulink_reviewed_items");
    navigate("/");
  };

  const executeSearch = async (termOverride) => {
    const cleanTerm = (termOverride ?? searchTerm).trim();
    if (!cleanTerm) return;

    saveToHistory(cleanTerm);
    setInputFocused(false);
    setFocusIndex(-1);
    setSelectedResultIndex(0);
    setResultTab("overview");
    setSearchTerm(cleanTerm);
    setLoading(true);
    setSearched(true);
    setResults([]);
    setDidYouMean(null);

    try {
      let fetchedResults = [];

      if (mode === "namaste") {
        const response = await fetch("http://localhost:8000/api/map", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            term: cleanTerm,
            tradition,
          }),
        });

        if (!response.ok) {
          throw new Error(`ML service returned ${response.status}`);
        }

        const data = await response.json();
        fetchedResults = data.results || [];
      } else {
        const response = await fetch(
          `http://localhost:8000/api/reverse?code=${encodeURIComponent(
            cleanTerm
          )}&tradition=${encodeURIComponent(tradition)}`
        );

        if (!response.ok) {
          throw new Error(`Reverse lookup failed (${response.status})`);
        }

        const data = await response.json();
        fetchedResults = data.results || [];
      }

      setResults(fetchedResults);
      if (
        fetchedResults.length > 0 &&
        document.activeElement?.tagName === "INPUT"
      ) {
        document.activeElement.blur();
      }

      // Fetch trigram "Did you mean?" if empty or top confidence is weak (< 0.65)
      const topConfidence = fetchedResults[0]?.confidence ?? 0;
      if (fetchedResults.length === 0 || topConfidence < 0.65) {
        const closestRes = await fetch(
          `http://localhost:8000/api/suggest/closest?q=${encodeURIComponent(
            cleanTerm
          )}&tradition=${encodeURIComponent(tradition)}&mode=${encodeURIComponent(
            mode
          )}`
        ).catch(() => null);

        if (closestRes && closestRes.ok) {
          const closestData = await closestRes.json();
          if (
            closestData.suggestion &&
            closestData.suggestion.toLowerCase() !== cleanTerm.toLowerCase()
          ) {
            setDidYouMean(closestData.suggestion);
          }
        }
      }

      sessionStorage.setItem("ayulink_last_mode", mode);
      sessionStorage.setItem("ayulink_last_term", cleanTerm);
      sessionStorage.setItem("ayulink_last_tradition", tradition);
      sessionStorage.setItem(
        "ayulink_last_results",
        JSON.stringify(fetchedResults)
      );
      sessionStorage.setItem("ayulink_last_searched", "true");
    } catch (error) {
      console.error("Search failed:", error);
      alert("Unable to fetch mapping results. Please check the ML service.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    executeSearch();
  };

  const handleReview = async (result, status) => {
    const itemKey = `${result.namaste_term || searchTerm}_${result.code}`;
    try {
      const response = await fetch("http://localhost:8000/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaste_term: result.namaste_term || searchTerm,
          icd11_code: result.code,
          icd11_term: result.term,
          tradition: result.tradition || tradition,
          confidence_score: result.confidence,
          status: status,
        }),
      });

      if (response.ok) {
        setReviewedItems((prev) => {
          const updated = new Set(prev).add(itemKey);
          sessionStorage.setItem(
            "ayulink_reviewed_items",
            JSON.stringify([...updated])
          );
          return updated;
        });
      }
    } catch (error) {
      console.error("Review submission failed:", error);
    }
  };

  const handleExportCSV = () => {
    if (!results.length) return;

    const escapeCsv = (val) => {
      const str = String(val ?? "");
      return `"${str.replace(/"/g, '""')}"`;
    };

    const headers = [
      "NAMASTE Code",
      "NAMASTE Term",
      "Tradition",
      "ICD-11 TM2 Code",
      "TM2 Description",
      "ICD-10 Crosswalk",
      "Confidence (%)",
    ];

    const rows = results.map((r) => [
      r.namaste_code || "N/A",
      r.namaste_term || searchTerm,
      r.tradition || tradition,
      r.code,
      r.term,
      r.icd10_code || "N/A",
      (r.confidence * 100).toFixed(1),
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const slug = (searchTerm || "mappings")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "_");

    link.href = url;
    link.setAttribute("download", `ayulink_${slug}_mappings.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!userRole) return null;

  const activeResult = results[selectedResultIndex] || results[0] || null;
  const activeItemKey = activeResult
    ? `${activeResult.namaste_term || searchTerm}_${activeResult.code}`
    : "";
  const activeCompareId = activeResult
    ? activeResult.namaste_code || activeItemKey
    : "";
  const isActiveCompared = activeResult
    ? compareTray.some((c) => c.id === activeCompareId)
    : false;
  const isActiveReviewed = activeResult
    ? reviewedItems.has(activeItemKey)
    : false;

  const confPct = activeResult
    ? Math.min(Math.max(activeResult.confidence * 100, 0), 100)
    : 0;
  const confLabel =
    confPct >= 75
      ? "High Confidence"
      : confPct >= 55
        ? "Moderate"
        : "Low Confidence";

  const activeDescription = activeResult
    ? activeResult.description ||
    `${activeResult.term || "This concept"} is indexed in the WHO ICD-11 Traditional Medicine Module 2 crosswalk for ${activeResult.tradition || tradition}.`
    : "";
  const descSpaceIdx = activeDescription.indexOf(" ");
  const descFirstWord =
    descSpaceIdx > 0 ? activeDescription.slice(0, descSpaceIdx) : activeDescription;
  const descRest = descSpaceIdx > 0 ? activeDescription.slice(descSpaceIdx) : "";

  const activeSignals = activeResult?.breakdown || {
    semantic: Math.min((activeResult?.confidence || 0) * 1.05, 0.99),
    tradition_alignment: 0.1,
    morphology: Math.min((activeResult?.confidence || 0) * 0.85, 0.95),
    frequency:
      activeResult?.icd10_code && activeResult.icd10_code !== "N/A" ? 0.6 : 0.35,
  };

  return (
    <div
      className="min-h-screen bg-[#F2EDDF] text-[#1E3A2A] flex flex-col"
      style={sansStyle}
    >
      {/* Custom Linen Navigation Bar */}
      <header className="w-full bg-[#F2EDDF] border-b border-[#C8B97A] relative z-50 overflow-visible">
        <div className="pointer-events-none select-none absolute inset-0 overflow-hidden">
          <svg
            className="absolute right-20 -top-2 w-40 h-24 text-[#1E3A2A] opacity-[0.15]"
            viewBox="0 0 180 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M15 90C55 62 95 40 155 15"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M68 58C48 45 40 28 42 12C60 22 70 38 68 58Z"
              fill="currentColor"
              fillOpacity="0.25"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <path
              d="M95 44C102 22 118 10 138 6C132 24 116 38 95 44Z"
              fill="currentColor"
              fillOpacity="0.25"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <path
              d="M112 36C128 45 144 46 160 40C146 56 128 54 112 36Z"
              fill="currentColor"
              fillOpacity="0.25"
              stroke="currentColor"
              strokeWidth="1.2"
            />
          </svg>
        </div>

        <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-3 flex flex-wrap items-center justify-between gap-4 relative z-10">
          {/* Left: Lotus Logo + Title + Subtitle + Vertical Gold Divider */}
          <div className="flex items-center gap-6">
            <Link to="/dashboard" className="flex items-center gap-3 text-[#1E3A2A]">
              <LotusIcon className="w-9 h-8 text-[#1E3A2A] shrink-0" />
              <div>
                <div
                  className="text-[20px] md:text-[22px] font-bold leading-tight text-[#1E3A2A]"
                  style={serifStyle}
                >
                  AyuLink Mapping Engine
                </div>
                <div
                  className="text-[12px] italic text-[#3D3D3D]"
                  style={serifStyle}
                >
                  Bridging Ayurveda and Modern Medicine
                </div>
              </div>
            </Link>

            <div className="hidden lg:block w-[1px] h-10 bg-[#C8B97A]" />

            {/* Center Nav Links */}
            <nav className="hidden md:flex items-center gap-7 text-[14px] text-[#1E3A2A]">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 pb-1 border-b-2 border-[#B8893A] font-semibold text-[#1E3A2A]"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                </svg>
                Home
              </Link>
              <Link
                to="/stats"
                className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors duration-200"
              >
                About
              </Link>
              <Link
                to="/batch"
                className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors duration-200"
              >
                Resources
              </Link>
              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                className="inline-flex items-center gap-1 pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors duration-200 cursor-pointer"
              >
                Help
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.75"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M12 18h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </button>
            </nav>
          </div>

          {/* Right: User Avatar Pill Dropdown */}
          <div ref={userMenuRef} className="relative z-50">
            <button
              type="button"
              aria-expanded={userMenuOpen}
              onClick={() => setUserMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#C8B97A] bg-[#F7F3E8] text-[#1E3A2A] text-[14px] font-medium hover:bg-[#EEE8D8] transition-colors duration-200 cursor-pointer"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.75"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                />
              </svg>
              <span>{userName}</span>
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 8.25l-7.5 7.5-7.5-7.5"
                />
              </svg>
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-[#F7F3E8] border border-[#C8B97A] rounded-[8px] shadow-lg py-1.5 z-50 text-[13px] text-[#1E3A2A]">
                <div className="px-4 py-2 border-b border-[#D9D0B8]">
                  <div className="font-semibold">{userName}</div>
                  <div className="text-[11px] text-[#6B6B6B]">{userRole} Account</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab(activeTab === "search" ? "browse" : "search");
                    setUserMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-[#EEE8D8] transition-colors cursor-pointer"
                >
                  {activeTab === "search" ? "Browse Traditions" : "Search Crosswalk"}
                </button>
                <Link
                  to="/review"
                  onClick={() => setUserMenuOpen(false)}
                  className="block px-4 py-2 hover:bg-[#EEE8D8] transition-colors"
                >
                  Expert Review Queue
                </Link>
                <Link
                  to="/leaderboard"
                  onClick={() => setUserMenuOpen(false)}
                  className="block px-4 py-2 hover:bg-[#EEE8D8] transition-colors"
                >
                  Leaderboard
                </Link>
                {userRole?.toLowerCase() === "admin" && (
                  <Link
                    to="/admin"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2 hover:bg-[#EEE8D8] transition-colors"
                  >
                    Admin Analytics
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-2 border-t border-[#D9D0B8] text-[#8B2E2E] font-medium hover:bg-[#EEE8D8] transition-colors cursor-pointer"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-5 md:px-8 mt-[24px] pb-12 relative z-10">
        {activeTab === "browse" ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[22px] font-bold text-[#1E3A2A]" style={serifStyle}>
                Browse Traditions Index
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab("search")}
                className="px-4 py-2 rounded-[6px] bg-[#2D5A3D] text-[#F2EDDF] text-[13px] font-semibold"
              >
                ← Back to Search Mapping
              </button>
            </div>
            <TraditionExplorer />
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-[20px] items-stretch">
            {/* LEFT PANEL (30%): Search Clinical Mapping */}
            <section className="w-full lg:w-[30%] rounded-[10px] border border-[#C8B97A] bg-[#EEE8D8] flex flex-col overflow-hidden">
              {/* Header */}
              <div className="bg-[#2D5A3D] text-[#F2EDDF] px-5 py-3.5 flex items-center gap-2.5">
                <svg
                  className="w-5 h-5 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                  />
                </svg>
                <h2 className="text-[16px] font-semibold tracking-wide">
                  Search Clinical Mapping
                </h2>
              </div>

              {/* Body */}
              <div className="p-5 flex-1 flex flex-col justify-between relative overflow-hidden">
                <div className="space-y-5 relative z-10">
                  {/* Search Input Form */}
                  <form onSubmit={handleSearch} className="space-y-3">
                    <div className="h-[48px] w-full bg-[#FFFFFF] border border-[#C8B97A] rounded-[6px] flex items-center pl-3.5 pr-2">
                      <svg
                        className="w-4 h-4 text-[#9A9080] shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                        />
                      </svg>
                      <AutocompleteInput
                        value={searchTerm}
                        onChange={handleInputChange}
                        onSelectSuggestion={(chosen) => executeSearch(chosen)}
                        onClearText={clearSearchState}
                        onFocus={() => setInputFocused(true)}
                        onBlur={() =>
                          setTimeout(() => setInputFocused(false), 150)
                        }
                        tradition={tradition}
                        mode={mode}
                        placeholder={
                          mode === "namaste"
                            ? "Search NAMASTE term (e.g. Jwara, Vata)"
                            : "Enter ICD-11 code or disorder..."
                        }
                      />
                    </div>

                    {/* Subtle Mode Switcher */}
                    <div className="flex items-center justify-between text-[11px] text-[#3D3D3D]">
                      <button
                        type="button"
                        onClick={() =>
                          handleModeSwitch(mode === "namaste" ? "icd11" : "namaste")
                        }
                        className="underline hover:text-[#1E3A2A] cursor-pointer"
                      >
                        {mode === "namaste"
                          ? "Switch to ICD-11 → NAMASTE"
                          : "Switch to NAMASTE → ICD-11"}
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="font-semibold text-[#1E3A2A] hover:underline cursor-pointer"
                      >
                        {loading ? "Searching..." : "Run Search →"}
                      </button>
                    </div>
                  </form>

                  {/* Filter by Tradition */}
                  <div className="space-y-2">
                    <label className="block text-[13px] font-semibold text-[#1E3A2A]">
                      Filter by tradition:
                    </label>
                    <div className="relative flex items-center h-[44px] w-full bg-[#FDFAF4] border border-[#C8B97A] rounded-[6px] px-3">
                      <svg
                        className="w-4 h-4 text-[#2D5A3D] shrink-0 mr-2"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="1.75"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 21c0-7 4-13 14-16-2 9-7 13-14 16z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 21c3-4 6-7 10-9"
                        />
                      </svg>
                      <select
                        value={tradition}
                        onChange={(e) => setTradition(e.target.value)}
                        className="w-full h-full bg-transparent border-none text-[14px] font-medium text-[#1E3A2A] focus:outline-none appearance-none cursor-pointer pr-6"
                      >
                        {mode === "icd11" && (
                          <option value="All">All Traditions</option>
                        )}
                        <option value="Ayurveda">Ayurveda</option>
                        <option value="Siddha">Siddha</option>
                        <option value="Unani">Unani</option>
                      </select>
                      <svg
                        className="w-4 h-4 text-[#1E3A2A] pointer-events-none absolute right-3"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </div>
                  </div>

                  {/* Recent Searches */}
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1E3A2A]">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="1.75"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z"
                          />
                        </svg>
                        <span>Recent Searches</span>
                      </div>
                      {searchHistory.length > 0 && (
                        <button
                          type="button"
                          onClick={clearHistory}
                          className="text-[11px] text-[#6B6B6B] hover:text-[#1E3A2A] underline cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {searchHistory.length === 0 ? (
                      <p className="text-[12px] text-[#6B6B6B] italic">
                        No recent searches yet.
                      </p>
                    ) : (
                      <div className="flex flex-col items-start gap-2">
                        {searchHistory.slice(0, 6).map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => executeSearch(item)}
                            className="inline-flex items-center gap-2 bg-[#E8E0CC] hover:bg-[#DDD3B8] text-[#1E3A2A] rounded-[20px] px-[16px] py-[8px] text-[13px] font-medium transition-colors duration-200 cursor-pointer"
                          >
                            <svg
                              className="w-3.5 h-3.5 shrink-0"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth="1.75"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z"
                              />
                            </svg>
                            <span>{item}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Botanical Decorations + Motto */}
                <div className="pt-12 pb-2 relative z-10">
                  <div className="flex items-center justify-center gap-3">
                    <div className="w-8 h-[1px] bg-[#C8B97A]" />
                    <p
                      className="text-[12px] italic text-[#1E3A2A] text-center leading-snug"
                      style={serifStyle}
                    >
                      Ancient Wisdom.
                      <br />
                      Modern Insight.
                    </p>
                    <div className="w-8 h-[1px] bg-[#C8B97A]" />
                  </div>
                </div>

                {/* Faint Leaf Sprig Bottom-Left */}
                <svg
                  className="pointer-events-none select-none absolute bottom-0 left-0 w-24 h-28 text-[#1E3A2A] opacity-[0.1]"
                  viewBox="0 0 100 120"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path d="M15 115C25 80 40 50 62 22" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M32 76C14 70 8 56 10 42C24 48 34 62 32 76Z" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1" />
                  <path d="M44 54C56 42 70 40 82 44C72 56 58 60 44 54Z" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1" />
                </svg>

                {/* Faint Mortar & Pestle Bottom-Right */}
                <svg
                  className="pointer-events-none select-none absolute bottom-0 right-1 w-24 h-24 text-[#1E3A2A] opacity-[0.12]"
                  viewBox="0 0 100 100"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path d="M22 52h56c-2 18-12 30-28 30S24 70 22 52z" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M36 82h28v6H36z" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M58 52L76 22l6 4-14 26" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </div>
            </section>

            {/* RIGHT PANEL (70%): Mapping Result */}
            <section className="w-full lg:w-[70%] rounded-[10px] border border-[#C8B97A] bg-[#F7F3E8] flex flex-col overflow-hidden relative">
              {/* Header */}
              <div className="bg-[#2D5A3D] text-[#F2EDDF] px-6 py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <svg
                    className="w-5 h-5 shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  <h2 className="text-[16px] font-semibold tracking-wide">
                    Mapping Result
                  </h2>
                </div>

                {searched && !loading && results.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportCSV}
                    className="text-[12px] font-medium text-[#F2EDDF] hover:underline cursor-pointer"
                  >
                    Download CSV ↓
                  </button>
                )}
              </div>

              {/* Body */}
              <div className="p-6 md:p-8 flex-1 relative overflow-hidden">
                <svg
                  className="pointer-events-none select-none absolute top-2 right-3 w-32 h-32 text-[#1E3A2A] opacity-[0.06]"
                  viewBox="0 0 120 120"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M20 100C30 55 60 28 105 15C95 62 65 92 20 100Z"
                    fill="currentColor"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path d="M20 100L105 15" stroke="currentColor" strokeWidth="1.5" />
                </svg>

                {loading ? (
                  <div className="py-20 text-center space-y-2 relative z-10">
                    <p
                      className="text-[20px] font-bold text-[#1E3A2A]"
                      style={serifStyle}
                    >
                      Searching clinical terminology...
                    </p>
                    <p className="text-[14px] text-[#6B6B6B]">
                      Evaluating semantic vector matches and ICD-11 TM2 crosswalks.
                    </p>
                  </div>
                ) : !searched ? (
                  <div className="py-20 text-center space-y-2 relative z-10">
                    <h3
                      className="text-[24px] font-bold text-[#1E3A2A]"
                      style={serifStyle}
                    >
                      {mode === "namaste"
                        ? "Ready for Clinical Queries"
                        : "Reverse EHR Lookup Ready"}
                    </h3>
                    <p className="text-[15px] text-[#3D3D3D] max-w-md mx-auto leading-relaxed">
                      {mode === "namaste"
                        ? "Enter a NAMASTE clinical term on the left to view semantically mapped WHO ICD-11 codes and ICD-10 crosswalks."
                        : "Enter a WHO ICD-11 TM2 code (e.g., SM16, SS50) or disorder name to discover matching Ayurveda, Siddha, and Unani concepts."}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6 relative z-10">
                    {/* Did You Mean? Banner */}
                    {didYouMean && (
                      <div className="bg-[#EEE8D8] border border-[#C8B97A] rounded-[6px] px-4 py-2.5 text-[13px] text-[#1E3A2A]">
                        {results.length === 0
                          ? "No exact matches found. "
                          : "Showing low-confidence matches. "}
                        Did you mean:{" "}
                        <button
                          type="button"
                          onClick={() => executeSearch(didYouMean)}
                          className="font-bold underline text-[#2D5A3D] cursor-pointer"
                        >
                          {didYouMean}
                        </button>
                        ?
                      </div>
                    )}

                    {results.length === 0 ? (
                      <div className="py-16 text-center space-y-1.5">
                        <p
                          className="text-[20px] font-bold text-[#1E3A2A]"
                          style={serifStyle}
                        >
                          No results found for &quot;{searchTerm}&quot;
                        </p>
                        <p className="text-[13px] text-[#6B6B6B]">
                          Try checking the spelling or switching traditions.
                        </p>
                      </div>
                    ) : (
                      activeResult && (
                        <>
                          {/* Candidate Selector if multiple results */}
                          {results.length > 1 && (
                            <div className="flex flex-wrap items-center gap-2 pb-1">
                              <span className="text-[12px] font-semibold text-[#6B6B6B]">
                                Candidates ({results.length}):
                              </span>
                              {results.map((cand, idx) => (
                                <button
                                  key={`${cand.code}_${idx}`}
                                  type="button"
                                  onClick={() => setSelectedResultIndex(idx)}
                                  className={`px-2.5 py-1 rounded-[4px] text-[12px] font-medium border transition-colors duration-200 cursor-pointer ${idx === selectedResultIndex
                                    ? "bg-[#2D5A3D] text-[#F2EDDF] border-[#2D5A3D]"
                                    : "bg-[#EEE8D8] text-[#1E3A2A] border-[#C8B97A] hover:bg-[#E8E0CC]"
                                    }`}
                                >
                                  #{idx + 1} {cand.code}
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Term Heading */}
                          <h1
                            className="text-[32px] md:text-[36px] font-bold text-[#1E3A2A] leading-tight capitalize"
                            style={serifStyle}
                          >
                            {activeResult.namaste_term || searchTerm}
                            {activeResult.term ? ` (${activeResult.term})` : ""}
                          </h1>

                          {/* ICD-11 Code Row */}
                          <div className="inline-flex items-center bg-[#E8E0CC] rounded-[6px] overflow-hidden">
                            <span className="px-3.5 py-1.5 text-[14px] font-bold text-[#1E3A2A]">
                              ICD-11 Code:
                            </span>
                            <span className="bg-[#2D5A3D] text-[#F2EDDF] text-[14px] font-semibold px-[14px] py-[6px] rounded-[6px]">
                              {activeResult.code}
                            </span>
                          </div>

                          {/* Confidence Score Row */}
                          <div className="flex flex-wrap items-center gap-3.5">
                            <span className="text-[14px] font-bold text-[#1E3A2A]">
                              Confidence Score:
                            </span>

                            <div className="w-full sm:w-[55%] max-w-[340px] h-[12px] bg-[#D4CBAA] rounded-[4px] overflow-hidden">
                              <div
                                className="h-full bg-[#2D5A3D] rounded-[4px] transition-all duration-200"
                                style={{ width: `${confPct}%` }}
                              />
                            </div>

                            <span className="text-[16px] font-bold text-[#1E3A2A]">
                              {confPct.toFixed(0)}%
                            </span>

                            <div className="h-5 w-[1px] bg-[#C8B97A] hidden sm:block" />

                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#2D5A3D] text-[#1E3A2A] text-[13px] font-medium bg-[#F7F3E8]">
                              <svg
                                className="w-4 h-4 text-[#2D5A3D]"
                                fill="currentColor"
                                viewBox="0 0 20 20"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                                  clipRule="evenodd"
                                />
                              </svg>
                              {confLabel}
                            </span>
                          </div>

                          {/* Tabs: Overview | Clinical Evidence | Expert Notes */}
                          <div className="pt-2">
                            <div className="flex flex-wrap items-end gap-1.5 border-b-2 border-[#C8B97A]">
                              <button
                                type="button"
                                onClick={() => setResultTab("overview")}
                                className={`inline-flex items-center gap-2 px-4 py-2 text-[14px] font-semibold rounded-t-[6px] transition-colors duration-200 cursor-pointer ${resultTab === "overview"
                                  ? "bg-[#2D5A3D] text-[#F2EDDF]"
                                  : "bg-[#EEE8D8] text-[#1E3A2A] border border-b-0 border-[#C8B97A]"
                                  }`}
                              >
                                <svg
                                  className="w-4 h-4"
                                  fill="currentColor"
                                  viewBox="0 0 20 20"
                                >
                                  <path
                                    fillRule="evenodd"
                                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                                    clipRule="evenodd"
                                  />
                                </svg>
                                Overview
                              </button>

                              <button
                                type="button"
                                onClick={() => setResultTab("evidence")}
                                className={`inline-flex items-center gap-2 px-4 py-2 text-[14px] font-semibold rounded-t-[6px] transition-colors duration-200 cursor-pointer ${resultTab === "evidence"
                                  ? "bg-[#2D5A3D] text-[#F2EDDF]"
                                  : "bg-[#EEE8D8] text-[#1E3A2A] border border-b-0 border-[#C8B97A]"
                                  }`}
                              >
                                <svg
                                  className="w-4 h-4"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                                  />
                                </svg>
                                Clinical Evidence
                              </button>

                              <button
                                type="button"
                                onClick={() => setResultTab("notes")}
                                className={`inline-flex items-center gap-2 px-4 py-2 text-[14px] font-semibold rounded-t-[6px] transition-colors duration-200 cursor-pointer ${resultTab === "notes"
                                  ? "bg-[#2D5A3D] text-[#F2EDDF]"
                                  : "bg-[#EEE8D8] text-[#1E3A2A] border border-b-0 border-[#C8B97A]"
                                  }`}
                              >
                                <svg
                                  className="w-4 h-4"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                                  />
                                </svg>
                                Expert Notes
                              </button>
                            </div>

                            {/* Tab Content */}
                            {resultTab === "overview" && (
                              <div className="pt-5 space-y-6">
                                <p
                                  className="text-[16px] text-[#2C2C2C] leading-[1.8]"
                                  style={serifStyle}
                                >
                                  <strong className="font-bold">
                                    {descFirstWord}
                                  </strong>
                                  {descRest}
                                </p>

                                {/* Crosswalk Codes Strip */}
                                <div className="bg-[#E8E2CE] rounded-[6px] p-[12px] space-y-2.5">
                                  <div className="flex items-center gap-2 text-[14px] font-bold text-[#1E3A2A]">
                                    <svg
                                      className="w-4 h-4"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                      stroke="currentColor"
                                      strokeWidth="1.75"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M12 3v18m-7-4h14M5 8l-2 5h4L5 8zm14 0l-2 5h4l-2-5zM5 8h14"
                                      />
                                    </svg>
                                    <span>Crosswalk Codes:</span>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2.5">
                                    <span className="bg-[#E8E0CC] border border-[#C8B97A]/60 text-[#1E3A2A] rounded-[20px] px-[14px] py-[6px] text-[13px] font-medium">
                                      ICD-10: {activeResult.icd10_code || "N/A"}
                                    </span>
                                    <span className="bg-[#E8E0CC] border border-[#C8B97A]/60 text-[#1E3A2A] rounded-[20px] px-[14px] py-[6px] text-[13px] font-medium">
                                      NAMASTE: {activeResult.namaste_code || "N/A"}
                                    </span>
                                    <span className="bg-[#E8E0CC] border border-[#C8B97A]/60 text-[#1E3A2A] rounded-[20px] px-[14px] py-[6px] text-[13px] font-medium">
                                      Tradition: {activeResult.tradition || tradition}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            )}

                            {resultTab === "evidence" && (
                              <div className="pt-5 space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                                  <div className="bg-[#EEE8D8] border border-[#C8B97A] rounded-[6px] p-3.5 flex justify-between">
                                    <span className="font-semibold text-[#1E3A2A]">
                                      Semantic Similarity
                                    </span>
                                    <span className="font-mono font-bold text-[#2D5A3D]">
                                      {(activeSignals.semantic * 100).toFixed(0)}%
                                    </span>
                                  </div>
                                  <div className="bg-[#EEE8D8] border border-[#C8B97A] rounded-[6px] p-3.5 flex justify-between">
                                    <span className="font-semibold text-[#1E3A2A]">
                                      Tradition Alignment
                                    </span>
                                    <span className="font-mono font-bold text-[#2D5A3D]">
                                      +{(activeSignals.tradition_alignment * 100).toFixed(0)}%
                                    </span>
                                  </div>
                                  <div className="bg-[#EEE8D8] border border-[#C8B97A] rounded-[6px] p-3.5 flex justify-between">
                                    <span className="font-semibold text-[#1E3A2A]">
                                      Morphological Overlap
                                    </span>
                                    <span className="font-mono font-bold text-[#2D5A3D]">
                                      {(activeSignals.morphology * 100).toFixed(0)}%
                                    </span>
                                  </div>
                                  <div className="bg-[#EEE8D8] border border-[#C8B97A] rounded-[6px] p-3.5 flex justify-between">
                                    <span className="font-semibold text-[#1E3A2A]">
                                      Clinical Frequency
                                    </span>
                                    <span className="font-mono font-bold text-[#2D5A3D]">
                                      {(activeSignals.frequency * 100).toFixed(0)}%
                                    </span>
                                  </div>
                                </div>

                                <div className="pt-1">
                                  <Link
                                    to={`/detail/${encodeURIComponent(
                                      activeResult.namaste_code || activeResult.code
                                    )}`}
                                    state={{
                                      result: activeResult,
                                      searchedTerm:
                                        activeResult.namaste_term || searchTerm,
                                      tradition: activeResult.tradition || tradition,
                                    }}
                                    className="inline-block px-4 py-2 rounded-[4px] bg-[#2D5A3D] text-[#F2EDDF] text-[13px] font-medium hover:bg-[#1E3A2A] transition-colors duration-200"
                                  >
                                    Open Full Concept & FHIR Details →
                                  </Link>
                                </div>
                              </div>
                            )}

                            {resultTab === "notes" && (
                              <div className="pt-5 space-y-4">
                                <p className="text-[14px] text-[#3D3D3D] leading-relaxed">
                                  Validate this terminology mapping for the Gold Set or add it to side-by-side comparison.
                                </p>
                                <div className="flex flex-wrap items-center gap-3">
                                  {isActiveReviewed ? (
                                    <span className="text-[13px] font-semibold text-[#2D5A3D] bg-[#E8E0CC] border border-[#C8B97A] px-3.5 py-2 rounded-[4px]">
                                      ✓ Feedback Saved
                                    </span>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleReview(activeResult, "APPROVED")
                                        }
                                        className="px-4 py-2 rounded-[4px] bg-[#2D5A3D] hover:bg-[#1E3A2A] text-[#F2EDDF] text-[13px] font-semibold transition-colors duration-200 cursor-pointer"
                                      >
                                        ✓ Approve Mapping
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleReview(activeResult, "REJECTED")
                                        }
                                        className="px-4 py-2 rounded-[4px] bg-[#EEE8D8] hover:bg-[#E8E0CC] border border-[#C8B97A] text-[#1E3A2A] text-[13px] font-semibold transition-colors duration-200 cursor-pointer"
                                      >
                                        ✕ Reject Mapping
                                      </button>
                                    </>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => handleToggleCompare(activeResult)}
                                    className={`px-4 py-2 rounded-[4px] border text-[13px] font-semibold transition-colors duration-200 cursor-pointer ${isActiveCompared
                                      ? "bg-[#2D5A3D] text-[#F2EDDF] border-[#2D5A3D]"
                                      : "bg-[#F7F3E8] text-[#1E3A2A] border-[#C8B97A] hover:bg-[#EEE8D8]"
                                      }`}
                                  >
                                    {isActiveCompared ? "✓ Selected for Compare" : "+ Compare"}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </>
                      )
                    )}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Floating Side-by-Side Compare Tray */}
      {compareTray.length > 0 && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-2xl bg-[#1E3A2A] text-[#F2EDDF] rounded-[8px] px-5 py-3 border border-[#C8B97A] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold uppercase tracking-wider text-[#C8B97A]">
              Compare ({compareTray.length}/2):
            </span>
            {compareTray.map((item) => (
              <span
                key={item.id}
                className="bg-[#2D5A3D] border border-[#C8B97A]/50 px-2.5 py-1 rounded-[4px] font-semibold capitalize flex items-center gap-1.5"
              >
                {item.label}
                <button
                  type="button"
                  onClick={() =>
                    setCompareTray((prev) =>
                      prev.filter((x) => x.id !== item.id)
                    )
                  }
                  className="text-[#F2EDDF]/70 hover:text-[#F2EDDF]"
                >
                  ✕
                </button>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareTray([])}
              className="text-xs font-medium text-[#F2EDDF]/80 hover:text-[#F2EDDF] px-2 py-1"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={compareTray.length < 2}
              onClick={() =>
                navigate(
                  `/compare?a=${encodeURIComponent(
                    compareTray[0].queryParam
                  )}&b=${encodeURIComponent(compareTray[1].queryParam)}`,
                  {
                    state: {
                      pair: { a: compareTray[0].data, b: compareTray[1].data },
                    },
                  }
                )
              }
              className="bg-[#B8893A] hover:bg-[#C8B97A] disabled:opacity-40 text-[#1E3A2A] font-bold text-xs px-4 py-2 rounded-[4px] transition-colors"
            >
              Compare Now →
            </button>
          </div>
        </div>
      )}

      {/* Forest Green Footer */}
      <footer className="w-full bg-[#2D5A3D] text-[#F2EDDF] min-h-[56px] flex items-center">
        <div className="max-w-[1280px] w-full mx-auto px-5 md:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[14px]">
            <LotusIcon className="w-6 h-5 text-[#F2EDDF]" />
            <span className="font-bold" style={serifStyle}>
              AyuLink
            </span>
            <span className="opacity-85">&bull; Integrative Health Informatics Platform</span>
          </div>

          <div className="flex items-center gap-3 text-[13px] opacity-95">
            <Link to="/stats" className="hover:underline">
              Privacy Policy
            </Link>
            <span>|</span>
            <Link to="/stats" className="hover:underline">
              Terms of Use
            </Link>
            <span>|</span>
            <Link to="/login" className="hover:underline">
              Contact Us
            </Link>
          </div>
        </div>
      </footer>

      <HelpModal isOpen={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}