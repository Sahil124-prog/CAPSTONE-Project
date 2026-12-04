import { useState, useEffect, useCallback } from "react";
import { useLocation, Link } from "react-router-dom";

function LotusIcon({ className = "w-7 h-6" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 40 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M20 4C17.2 9.5 16.5 15.8 20 23C23.5 15.8 22.8 9.5 20 4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M19.5 23C14.2 19.2 11.2 13.8 11.5 7.5C15.5 9.8 18.2 15.2 19.5 23Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M20.5 23C25.8 19.2 28.8 13.8 28.5 7.5C24.5 9.8 21.8 15.2 20.5 23Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M18.8 23.5C12.2 22.8 6.8 19.2 4.5 13.5C10.2 13.8 15.2 17.5 18.8 23.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M21.2 23.5C27.8 22.8 33.2 19.2 35.5 13.5C29.8 13.8 24.8 17.5 21.2 23.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M9 26.5C14 25 26 25 31 26.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export default function ReviewQueue() {
  const location = useLocation();
  const prefill = location.state || null;

  // Reviewer JWT Auth State
  const [token, setToken] = useState(
    () => localStorage.getItem("ayulink_reviewer_token") || ""
  );
  const [reviewerEmail, setReviewerEmail] = useState(
    () => localStorage.getItem("ayulink_reviewer_email") || "reviewer@ayulink.org"
  );
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Flashcard Queue State
  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [targetGoal, setTargetGoal] = useState(200);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // "Suggest different code" inline override state
  const [showOverrideInput, setShowOverrideInput] = useState(false);
  const [overrideCode, setOverrideCode] = useState("");
  const [overrideTerm, setOverrideTerm] = useState("");

  const serifStyle = { fontFamily: '"Playfair Display", Georgia, serif' };
  const sansStyle = { fontFamily: '"Inter", system-ui, -apple-system, sans-serif' };

  const fetchQueue = useCallback(
    async (activeToken) => {
      if (!activeToken) return;
      setLoadingQueue(true);
      setCurrentIndex(0);
      setQueue([]);
      try {
        const res = await fetch(
          "/api/priority/unreviewed?limit=25",
          {
            headers: { Authorization: `Bearer ${activeToken}` },
          }
        );

        if (res.status === 401) {
          localStorage.removeItem("ayulink_reviewer_token");
          setToken("");
          return;
        }

        if (res.ok) {
          const data = await res.json();
          let items = data.unreviewed || [];

          if (prefill?.prefillTerm) {
            const prefillItem = {
              namaste_code: prefill.prefillCode || "CUSTOM",
              namaste_term: prefill.prefillTerm,
              tradition: "Ayurveda",
              icd11_code: prefill.suggestedTm2 || "SM16",
              icd11_term: "Clinician-flagged mapping correction",
              confidence: 0.75,
            };
            items = [
              prefillItem,
              ...items.filter(
                (i) =>
                  i.namaste_term.toLowerCase() !==
                  prefill.prefillTerm.toLowerCase()
              ),
            ];
            setShowOverrideInput(true);
            setOverrideCode(prefill.suggestedTm2 || "");
          }

          setQueue(items);
          setCurrentIndex(0);
          setReviewedCount(data.total_reviewed || 0);
          setTargetGoal(data.target_goal || 200);
        }
      } catch (err) {
        console.error("Failed to fetch review queue:", err);
      } finally {
        setLoadingQueue(false);
      }
    },
    [prefill]
  );

  useEffect(() => {
    if (token) {
      fetchQueue(token);
    }
  }, [token, fetchQueue]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: reviewerEmail, password }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setAuthError(errData.detail || "Invalid reviewer passcode.");
        return;
      }

      const data = await res.json();
      localStorage.setItem("ayulink_reviewer_token", data.token);
      localStorage.setItem("ayulink_reviewer_email", data.reviewer);
      setToken(data.token);
      setPassword("");
    } catch {
      setAuthError("Unable to reach authentication service.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleReviewerLogout = () => {
    localStorage.removeItem("ayulink_reviewer_token");
    setToken("");
    setQueue([]);
  };

  const handleDecision = async (decisionStatus) => {
    const current = queue[currentIndex];
    if (!current || submitting) return;

    if (decisionStatus === "CORRECTED" && !overrideCode.trim()) {
      alert("Please enter an ICD-11 TM2 code (e.g., SM16).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          namaste_code: current.namaste_code,
          namaste_term: current.namaste_term,
          tradition: current.tradition,
          icd11_code:
            decisionStatus === "CORRECTED"
              ? overrideCode.trim().toUpperCase()
              : current.icd11_code,
          icd11_term:
            decisionStatus === "CORRECTED"
              ? overrideTerm.trim() ||
                `Expert override (${overrideCode.trim().toUpperCase()})`
              : current.icd11_term,
          confidence_score: current.confidence,
          status: decisionStatus,
        }),
      });

      if (res.ok) {
        setReviewedCount((prev) => prev + 1);
        setShowOverrideInput(false);
        setOverrideCode("");
        setOverrideTerm("");
        setCurrentIndex((prev) => prev + 1);
      }
    } catch (err) {
      console.error("Failed to submit review:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const HeaderNav = () => (
    <header className="w-full bg-[#F2EDDF] border-b border-[#D9D0B8]">
      <nav className="max-w-[1140px] mx-auto px-6 md:px-10 h-20 flex items-center justify-between gap-6">
        <Link to="/" className="flex items-center gap-2.5 text-[#1E3A2A] shrink-0">
          <LotusIcon className="w-8 h-7 text-[#1E3A2A]" />
          <span className="text-[24px] font-bold tracking-tight" style={serifStyle}>
            AyuLink
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-7 text-[14px] text-[#1E3A2A]">
          <Link to="/dashboard" className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors">
            Dashboard
          </Link>
          <Link to="/stats" className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors">
            About
          </Link>
          <Link to="/review" className="pb-1 border-b-2 border-[#B8893A] font-semibold">
            Expert Review
          </Link>
          <Link to="/admin" className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors">
            Analytics
          </Link>
        </div>

        <Link
          to="/dashboard"
          className="px-4 py-1.5 rounded-full border border-[#C8B97A] bg-[#F7F3E8] text-[13px] font-medium text-[#1E3A2A] hover:bg-[#EEE8D8] transition-colors"
        >
          Search Engine
        </Link>
      </nav>
    </header>
  );

  // 1. Protected Login Gate
  if (!token) {
    return (
      <div className="min-h-screen bg-[#F2EDDF] text-[#1E3A2A] flex flex-col" style={sansStyle}>
        <HeaderNav />
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#C8B97A] rounded-[8px] max-w-md w-full p-8 sm:p-10 space-y-6">
            <div>
              <span className="inline-block text-[11px] font-semibold uppercase tracking-[1.5px] text-[#1E3A2A] bg-[#E8E0CC] px-3 py-1 rounded-[20px] mb-3">
                Clinical Validation Gate
              </span>
              <h1 className="text-[28px] font-bold text-[#1E3A2A]" style={serifStyle}>
                Expert Reviewer Portal
              </h1>
              <p className="text-[13px] text-[#3D3D3D] mt-1 leading-relaxed">
                Sign in with your clinical reviewer credentials to validate NAMASTE ↔ ICD-11 TM2 mappings.
              </p>
            </div>

            <div className="w-full h-[1px] bg-[#C8B97A]" />

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[12px] uppercase tracking-[1.5px] font-semibold text-[#1E3A2A] mb-1.5">
                  Reviewer Email
                </label>
                <input
                  type="email"
                  required
                  value={reviewerEmail}
                  onChange={(e) => setReviewerEmail(e.target.value)}
                  className="w-full h-[44px] px-3.5 rounded-[4px] border border-[#C8B97A] bg-[#FDFAF4] text-[14px] text-[#1E3A2A] focus:outline-none focus:border-[#1E3A2A]"
                />
              </div>

              <div>
                <label className="block text-[12px] uppercase tracking-[1.5px] font-semibold text-[#1E3A2A] mb-1.5">
                  Reviewer Passcode
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter reviewer password (default: ayulink2026)"
                  className="w-full h-[44px] px-3.5 rounded-[4px] border border-[#C8B97A] bg-[#FDFAF4] text-[14px] text-[#1E3A2A] focus:outline-none focus:border-[#1E3A2A]"
                />
              </div>

              {authError && (
                <p className="text-[12px] font-medium text-[#C0392B]">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-[46px] bg-[#1E3A2A] hover:bg-[#2A5040] text-[#F2EDDF] font-medium text-[14px] rounded-[4px] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {authLoading ? "Verifying..." : "Unlock Review Queue →"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // 2. Authenticated Flashcard Review Interface
  const currentCard = queue[currentIndex];
  const progressPct = Math.min((reviewedCount / targetGoal) * 100, 100);

  return (
    <div className="min-h-screen bg-[#F2EDDF] text-[#1E3A2A] flex flex-col" style={sansStyle}>
      <HeaderNav />
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Top Header + Reviewer Session Info */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[28px] md:text-[32px] font-bold text-[#1E3A2A]" style={serifStyle}>
              Expert Review Queue
            </h1>
            <p className="text-[13px] text-[#3D3D3D]">
              Signed in as <span className="font-semibold">{reviewerEmail}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleReviewerLogout}
            className="text-[13px] font-medium text-[#1E3A2A] bg-[#FFFFFF] hover:bg-[#EEE8D8] border border-[#C8B97A] px-4 py-2 rounded-[4px] transition-colors cursor-pointer"
          >
            Lock Portal
          </button>
        </div>

        {/* Session Progress Bar */}
        <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[8px] p-4 space-y-2">
          <div className="flex items-center justify-between text-[13px] font-semibold">
            <span className="text-[#1E3A2A]">Gold Set Curation Progress</span>
            <span className="text-[#2D5A3D]">
              {reviewedCount} / {targetGoal} reviewed
            </span>
          </div>
          <div className="w-full h-[6px] bg-[#D4CBAA] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#2D5A3D] rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Flashcard Body */}
        {loadingQueue ? (
          <div className="bg-[#FFFFFF] border border-[#C8B97A] rounded-[8px] p-12 text-center">
            <p className="text-[14px] font-semibold text-[#5A7A62]">
              Loading unreviewed mapping candidates...
            </p>
          </div>
        ) : !currentCard ? (
          <div className="bg-[#FFFFFF] border border-[#C8B97A] rounded-[8px] p-10 text-center space-y-4">
            <h2 className="text-[22px] font-bold text-[#1E3A2A]" style={serifStyle}>
              Batch Complete!
            </h2>
            <p className="text-[14px] text-[#3D3D3D]">
              You have reviewed all items in this queue batch.
            </p>
            <button
              type="button"
              onClick={() => fetchQueue(token)}
              className="bg-[#1E3A2A] hover:bg-[#2A5040] text-[#F2EDDF] text-[13px] font-medium px-5 py-2.5 rounded-[4px] cursor-pointer"
            >
              Load Next 25 Candidates
            </button>
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-[#C8B97A] rounded-[8px] overflow-hidden">
            <div className="bg-[#2D5A3D] text-[#F2EDDF] px-6 py-3 flex items-center justify-between">
              <span className="text-[14px] font-semibold">
                NAMASTE &bull; {currentCard.tradition}
              </span>
              <span className="font-mono text-[12px] bg-[#1E3A2A] px-2.5 py-0.5 rounded-[4px]">
                {currentCard.namaste_code}
              </span>
            </div>

            <div className="p-6 md:p-8 space-y-6">
              <h2 className="text-[28px] md:text-[32px] font-bold text-[#1E3A2A]" style={serifStyle}>
                {currentCard.namaste_term}
              </h2>

              <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[6px] p-5 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[1.5px] text-[#5A7A62]">
                    Suggested WHO ICD-11 Match
                  </span>
                  <span className="font-mono text-[12px] font-semibold text-[#F2EDDF] bg-[#2D5A3D] px-2.5 py-0.5 rounded-[4px]">
                    {currentCard.icd11_code} &bull; {(currentCard.confidence * 100).toFixed(1)}%
                  </span>
                </div>
                <p className="text-[17px] font-bold text-[#1E3A2A]" style={serifStyle}>
                  {currentCard.icd11_term}
                </p>
              </div>

              {showOverrideInput && (
                <div className="bg-[#EEE8D8] border border-[#C8B97A] rounded-[6px] p-4 space-y-3">
                  <p className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#1E3A2A]">
                    Enter Corrected WHO ICD-11 TM2 Code:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={overrideCode}
                      onChange={(e) => setOverrideCode(e.target.value)}
                      placeholder="ICD-11 Code (e.g., SM16)"
                      className="px-3 py-2 rounded-[4px] border border-[#C8B97A] bg-[#FFFFFF] text-[14px] font-mono font-bold text-[#1E3A2A]"
                    />
                    <input
                      type="text"
                      value={overrideTerm}
                      onChange={(e) => setOverrideTerm(e.target.value)}
                      placeholder="TM2 Description (optional)"
                      className="px-3 py-2 rounded-[4px] border border-[#C8B97A] bg-[#FFFFFF] text-[14px] text-[#1E3A2A]"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowOverrideInput(false)}
                      className="text-[12px] font-semibold text-[#3D3D3D] px-3 py-1.5 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleDecision("CORRECTED")}
                      className="text-[12px] font-semibold bg-[#B8893A] hover:bg-[#C8B97A] text-[#F2EDDF] px-4 py-1.5 rounded-[4px] cursor-pointer"
                    >
                      Save Corrected Mapping
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDecision("APPROVED")}
                  className="bg-[#1E3A2A] hover:bg-[#2A5040] text-[#F2EDDF] font-semibold text-[14px] py-3 px-4 rounded-[4px] transition-colors cursor-pointer"
                >
                  ✓ Approve
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDecision("REJECTED")}
                  className="bg-[#FFFFFF] hover:bg-[#EEE8D8] text-[#C0392B] border border-[#C8B97A] font-semibold text-[14px] py-3 px-4 rounded-[4px] transition-colors cursor-pointer"
                >
                  ✕ Reject
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setShowOverrideInput((prev) => !prev)}
                  className="bg-[#EEE8D8] hover:bg-[#E8E0CC] text-[#1E3A2A] border border-[#C8B97A] font-semibold text-[14px] py-3 px-4 rounded-[4px] transition-colors cursor-pointer"
                >
                  ✎ Suggest code
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
