import { useState, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";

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

  const fetchQueue = useCallback(
    async (activeToken) => {
      if (!activeToken) return;
      setLoadingQueue(true);
      // Reset index immediately so stale index doesn't trigger "Batch Complete"
      // before the new items even arrive
      setCurrentIndex(0);
      setQueue([]);
      try {
        const res = await fetch(
          "/api/priority/unreviewed?limit=25",  // ← go through Node proxy, not direct to :8000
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
          // ✅ FIX: backend returns { unreviewed: [...] }, not { queue: [...] }
          let items = data.unreviewed || [];

          // If navigated from DetailPage "Suggest a Correction", prepend that item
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
      const res = await fetch("/api/auth/login", {  // ← proxy, not direct :8000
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
      const res = await fetch("/api/feedback", {  // ← proxy, not direct :8000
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

  // 1. Protected Login Gate
  if (!token) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-8 shadow-sm space-y-6">
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full mb-2">
              Clinical Validation Gate
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Expert Reviewer Portal
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-1">
              Sign in with your clinical reviewer credentials to validate NAMASTE ↔ ICD-11 TM2 mappings.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Reviewer Email
              </label>
              <input
                type="email"
                required
                value={reviewerEmail}
                onChange={(e) => setReviewerEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Reviewer Passcode
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter reviewer password (default: ayulink2026)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:border-emerald-500"
              />
            </div>

            {authError && (
              <p className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm py-3 rounded-xl transition-colors disabled:opacity-50"
            >
              {authLoading ? "Verifying..." : "Unlock Review Queue →"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. Authenticated Flashcard Review Interface
  const currentCard = queue[currentIndex];
  const progressPct = Math.min((reviewedCount / targetGoal) * 100, 100);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 p-4 md:p-8">
      <div className="max-w-2xl mx-auto space-y-6 mt-4">
        {/* Top Header + Reviewer Session Info */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">
              Expert Review Queue
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Signed in as <span className="font-bold">{reviewerEmail}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleReviewerLogout}
            className="text-xs font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3.5 py-2 rounded-xl"
          >
            Lock Portal
          </button>
        </div>

        {/* Session Progress Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-600">Gold Set Curation Progress</span>
            <span className="text-emerald-700">
              {reviewedCount} / {targetGoal} reviewed
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Flashcard Body */}
        {loadingQueue ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
            <p className="text-sm font-bold text-slate-500">
              Loading unreviewed mapping candidates...
            </p>
          </div>
        ) : !currentCard ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900">
              Batch Complete! 🎉
            </h2>
            <p className="text-sm text-slate-500">
              You have reviewed all items in this queue batch.
            </p>
            <button
              type="button"
              onClick={() => fetchQueue(token)}
              className="bg-slate-900 text-white text-xs font-bold px-5 py-2.5 rounded-xl"
            >
              Load Next 25 Candidates
            </button>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm space-y-6">
            {/* Top: NAMASTE Term */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  NAMASTE • {currentCard.tradition}
                </span>
                <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded">
                  {currentCard.namaste_code}
                </span>
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 pt-1">
                {currentCard.namaste_term}
              </h2>
            </div>

            {/* Middle: Suggested ICD-11 Match */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Suggested WHO ICD-11 Match
                </span>
                <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded">
                  {currentCard.icd11_code} •{" "}
                  {(currentCard.confidence * 100).toFixed(1)}% confidence
                </span>
              </div>
              <p className="text-lg font-extrabold text-slate-900">
                {currentCard.icd11_term}
              </p>
            </div>

            {/* Optional Inline Override Form */}
            {showOverrideInput && (
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-3">
                <p className="text-xs font-bold text-amber-900">
                  Enter Corrected WHO ICD-11 TM2 Code:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={overrideCode}
                    onChange={(e) => setOverrideCode(e.target.value)}
                    placeholder="ICD-11 Code (e.g., SM16)"
                    className="px-3 py-2 rounded-lg border border-amber-300 bg-white text-sm font-mono font-bold"
                  />
                  <input
                    type="text"
                    value={overrideTerm}
                    onChange={(e) => setOverrideTerm(e.target.value)}
                    placeholder="TM2 Description (optional)"
                    className="px-3 py-2 rounded-lg border border-amber-300 bg-white text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowOverrideInput(false)}
                    className="text-xs font-bold text-slate-600 px-3 py-1.5 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDecision("CORRECTED")}
                    className="text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white px-4 py-1.5 rounded-lg"
                  >
                    Save Corrected Mapping
                  </button>
                </div>
              </div>
            )}

            {/* Bottom: Three Flashcard Action Buttons */}
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision("APPROVED")}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm py-3 px-4 rounded-xl transition-colors shadow-sm"
              >
                ✓ Approve
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision("REJECTED")}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm py-3 px-4 rounded-xl transition-colors shadow-sm"
              >
                ✕ Reject
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowOverrideInput((prev) => !prev)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-bold text-sm py-3 px-4 rounded-xl transition-colors"
              >
                ✎ Suggest different code
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}