import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { MappingCard } from "./components/MappingCard";
import { AutocompleteInput } from "./components/AutocompleteInput";
import { SkeletonCard } from "./components/SkeletonCard";
import { TraditionExplorer } from "./components/TraditionExplorer";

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

export default function Dashboard() {
  const [mode, setMode] = useState(
    () => sessionStorage.getItem("ayulink_last_mode") || "namaste"
  );
  const [activeTab, setActiveTab] = useState("search");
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
  const [inputFocused, setInputFocused] = useState(false);
  const [focusIndex, setFocusIndex] = useState(-1);
  const [loading, setLoading] = useState(false);

  // Auth State
  const [userRole, setUserRole] = useState(null);
  const [userName, setUserName] = useState(null);
  const navigate = useNavigate();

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
  }, [results, focusIndex, searched, searchTerm, tradition, activeTab, navigate]);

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
      sessionStorage.removeItem("ayulink_last_term");
      sessionStorage.removeItem("ayulink_last_results");
      sessionStorage.removeItem("ayulink_last_searched");
    }
  };

  const handleLogout = () => {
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

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans p-4 md:p-8 pb-24">
      <div className="max-w-6xl mx-auto space-y-8 mt-4 md:mt-8">
        {/* Header */}
        <header className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-xs font-semibold uppercase tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
                  Phase 11 Crosswalk Active
                </div>
                {userRole?.toLowerCase() === "admin" && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center px-3 py-1 rounded-full bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-700 text-xs font-bold uppercase tracking-wide cursor-pointer transition-colors shadow-sm"
                  >
                    View Admin Portal →
                  </Link>
                )}
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900">
                AyuLink Mapping Engine
              </h1>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/70">
              <div className="flex flex-col sm:items-end">
                <span className="text-sm font-bold text-slate-900">
                  {userName}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  {userRole} Account
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="text-sm font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 px-4 py-2 rounded-xl shadow-sm transition-all"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        {/* Top-Level Workspace Mode: Search vs Browse Traditions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex bg-slate-200/70 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab("search")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === "search"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              🔍 Search Crosswalk
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("browse")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === "browse"
                  ? "bg-white text-emerald-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              📚 Browse Traditions
            </button>
          </div>

          {activeTab === "search" && (
            <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto bg-slate-200/70 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => handleModeSwitch("namaste")}
                className={`px-3 sm:px-4 py-2 rounded-lg text-xs font-bold transition-all text-center ${
                  mode === "namaste"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                NAMASTE → ICD-11
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch("icd11")}
                className={`px-3 sm:px-4 py-2 rounded-lg text-xs font-bold transition-all text-center ${
                  mode === "icd11"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                ICD-11 → NAMASTE
              </button>
            </div>
          )}
        </div>

        {activeTab === "browse" ? (
          <TraditionExplorer />
        ) : (
          <>
            {/* Search Section + Recent Search History Chips */}
            <div className="space-y-2.5">
              <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-2 relative z-20">
                <form
                  onSubmit={handleSearch}
                  className="flex flex-col md:flex-row items-center gap-2"
                >
                  <div className="flex-1 flex items-center w-full bg-transparent px-4">
                    <svg
                      className="w-5 h-5 text-slate-400 shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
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
                          ? "Search NAMASTE term (e.g., jwara, vata)..."
                          : "Enter ICD-11 code or description (e.g., SM16, Fever disorder)..."
                      }
                    />
                  </div>

                  <div className="hidden md:block w-px h-8 bg-slate-200"></div>

                  <div className="flex w-full md:w-auto items-center gap-2 px-2 pb-2 md:pb-0">
                    <select
                      value={tradition}
                      onChange={(e) => setTradition(e.target.value)}
                      className="w-1/2 md:w-auto bg-transparent border-none py-3 pl-4 pr-8 text-slate-600 font-medium focus:outline-none focus:ring-0 cursor-pointer hover:text-slate-900"
                    >
                      {mode === "icd11" && (
                        <option value="All">All Traditions</option>
                      )}
                      <option value="Ayurveda">Ayurveda</option>
                      <option value="Siddha">Siddha</option>
                      <option value="Unani">Unani</option>
                    </select>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-1/2 md:w-auto bg-slate-900 hover:bg-slate-800 text-white rounded-xl px-6 py-3 font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
                    >
                      {loading
                        ? "Searching..."
                        : mode === "namaste"
                        ? "Search Database"
                        : "Reverse Lookup"}
                    </button>
                  </div>
                </form>
              </section>

              {/* Recent Search History Bar (shown when input is focused & empty) */}
              {inputFocused &&
                searchTerm.trim() === "" &&
                searchHistory.length > 0 && (
                  <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-sm flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                        Recent:
                      </span>
                      {searchHistory.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onMouseDown={() => executeSearch(item)}
                          className="text-xs font-semibold text-slate-700 hover:text-indigo-700 bg-slate-100 hover:bg-indigo-50 border border-slate-200 px-3 py-1 rounded-full transition-colors"
                        >
                          🕒 {item}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onMouseDown={clearHistory}
                      className="text-xs font-bold text-rose-600 hover:text-rose-700 px-2 py-1 rounded hover:bg-rose-50 transition-colors"
                    >
                      Clear history
                    </button>
                  </div>
                )}
            </div>

            {/* Results Section */}
            <section className="min-h-[400px] flex flex-col">
              {loading && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <SkeletonCard key={i} />
                  ))}
                </div>
              )}

              {!searched && !loading && (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex-1 flex flex-col items-center justify-center text-center p-12">
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-5 border border-slate-100">
                    <svg
                      className="w-8 h-8 text-slate-300"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.5"
                        d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-1">
                    {mode === "namaste"
                      ? "Ready for Queries"
                      : "Reverse EHR Lookup Ready"}
                  </h3>
                  <p className="text-slate-500 max-w-sm font-medium">
                    {mode === "namaste"
                      ? "Enter a NAMASTE clinical term to view semantically mapped WHO ICD-11 codes and ICD-10 crosswalks."
                      : "Enter a WHO ICD-11 TM2 code (e.g., SM16, SS50) or disorder name to discover matching Ayurveda, Siddha, and Unani concepts."}
                  </p>
                </div>
              )}

              {/* Did You Mean? Banner */}
              {searched && !loading && didYouMean && (
                <div className="mb-4 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-amber-900 font-medium">
                    {results.length === 0
                      ? "No exact matches found. "
                      : "Showing low-confidence matches. "}
                    Did you mean:{" "}
                    <button
                      type="button"
                      onClick={() => executeSearch(didYouMean)}
                      className="font-extrabold underline text-indigo-700 hover:text-indigo-900 cursor-pointer"
                    >
                      {didYouMean}
                    </button>
                    ?
                  </p>
                </div>
              )}

              {searched && !loading && results.length === 0 && !didYouMean && (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex-1 flex flex-col items-center justify-center text-center p-12">
                  <p className="text-base font-bold text-slate-800 mb-1">
                    No results found for &quot;{searchTerm}&quot;
                  </p>
                  <p className="text-xs text-slate-500">
                    Try checking the spelling or switching traditions.
                  </p>
                </div>
              )}

              {searched && !loading && results.length > 0 && (
                <div className="space-y-4">
                  {/* Results Toolbar + CSV Export */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-xs font-bold text-slate-600">
                        Showing{" "}
                        <span className="text-slate-900">{results.length}</span>{" "}
                        mapped candidates for{" "}
                        <span className="text-indigo-600">"{searchTerm}"</span>
                      </p>
                      <span className="hidden md:inline-block text-[11px] font-medium text-slate-400">
                        • Tip: Use ↑ / ↓ arrows, Enter to open, Esc to clear
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleExportCSV}
                      className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 px-3.5 py-2 rounded-lg transition-colors"
                    >
                      <svg
                        className="w-4 h-4 text-emerald-600"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                        />
                      </svg>
                      Download CSV
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {results.map((r, idx) => {
                      const itemKey = `${r.namaste_term || searchTerm}_${r.code}`;
                      const compareId = r.namaste_code || itemKey;
                      return (
                        <MappingCard
                          key={`${r.namaste_code || r.code}_${idx}`}
                          result={r}
                          searchedTerm={searchTerm}
                          tradition={r.tradition || tradition}
                          isReviewed={reviewedItems.has(itemKey)}
                          isFocused={focusIndex === idx}
                          isCompared={compareTray.some(
                            (c) => c.id === compareId
                          )}
                          onToggleCompare={handleToggleCompare}
                          onReview={handleReview}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* Floating Side-by-Side Compare Tray */}
      {compareTray.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-2xl bg-slate-900 text-white rounded-2xl px-5 py-3.5 shadow-2xl border border-slate-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold uppercase tracking-wider text-slate-400">
              Compare ({compareTray.length}/2):
            </span>
            {compareTray.map((item) => (
              <span
                key={item.id}
                className="bg-slate-800 border border-slate-700 px-2.5 py-1 rounded-lg font-bold capitalize flex items-center gap-1.5"
              >
                {item.label}
                <button
                  type="button"
                  onClick={() =>
                    setCompareTray((prev) =>
                      prev.filter((x) => x.id !== item.id)
                    )
                  }
                  className="text-slate-400 hover:text-white"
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
              className="text-xs font-semibold text-slate-400 hover:text-white px-2 py-1"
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
              className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-extrabold text-xs px-4 py-2 rounded-xl transition-colors"
            >
              Compare Now →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}