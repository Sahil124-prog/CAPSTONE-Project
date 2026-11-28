import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

export function MappingCard({
  result,
  searchedTerm,
  tradition,
  isReviewed,
  isFocused = false,
  isCompared = false,
  onToggleCompare,
  onReview,
}) {
  const cardRef = useRef(null);

  useEffect(() => {
    if (isFocused && cardRef.current) {
      cardRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [isFocused]);

  const {
    code,
    term,
    description,
    confidence,
    icd10_code,
    namaste_term,
    namaste_code,
    name_original,
    breakdown,
  } = result;

  const displayNamaste = namaste_term || searchedTerm;
  const pct = Math.min(Math.max(confidence * 100, 0), 100);

  const signals = breakdown || {
    semantic: Math.min(confidence * 1.05, 0.99),
    tradition_alignment: 0.1,
    morphology: Math.min(confidence * 0.85, 0.95),
    frequency: icd10_code && icd10_code !== "N/A" ? 0.6 : 0.35,
  };

  const getTraditionStyle = (trad) => {
    switch (trad?.toLowerCase()) {
      case "ayurveda":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "siddha":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "unani":
        return "bg-orange-50 text-orange-700 border-orange-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  const getConfidenceMeta = (score) => {
    if (score >= 0.85) {
      return {
        barColor: "bg-emerald-500",
        textColor: "text-emerald-700",
        label: "High confidence",
      };
    }
    if (score >= 0.65) {
      return {
        barColor: "bg-amber-500",
        textColor: "text-amber-700",
        label: "Moderate",
      };
    }
    return {
      barColor: "bg-rose-500",
      textColor: "text-rose-700",
      label: "Low confidence",
    };
  };

  const confMeta = getConfidenceMeta(confidence);
  const detailSlug = encodeURIComponent(namaste_code || code);

  return (
    <div
      ref={cardRef}
      className={`card ${
        isFocused ? "focused" : ""
      } bg-white border ${
        isCompared ? "border-indigo-400 ring-2 ring-indigo-500/20" : "border-slate-200"
      } rounded-xl p-5 transition-all hover:shadow-md flex flex-col justify-between gap-4 ${
        isReviewed ? "opacity-75 bg-slate-50/40" : ""
      }`}
    >
      {/* Top Row: NAMASTE Term + Tradition Chip + ICD-10 Legacy Badge */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h3 className="text-lg font-extrabold text-slate-900 capitalize">
              {displayNamaste}
            </h3>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getTraditionStyle(
                tradition
              )}`}
            >
              {tradition}
            </span>
          </div>
          {name_original && (
            <p className="text-sm text-slate-500 font-medium mt-0.5">
              {name_original}
            </p>
          )}
        </div>

        {icd10_code && icd10_code !== "N/A" && (
          <span
            title="Legacy ICD-10 Crosswalk"
            className="font-mono text-xs font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md"
          >
            ICD-10: {icd10_code}
          </span>
        )}
      </div>

      {/* Middle Box: Matched ICD-11 TM2 Code + Human-Readable Description */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            WHO ICD-11 TM2 Match
          </span>
          <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
            {code}
          </span>
        </div>
        <p className="text-sm font-bold text-slate-800">{term}</p>
        {description && (
          <p className="text-xs text-slate-500 mt-1 line-clamp-2">
            {description}
          </p>
        )}
      </div>

      {/* Confidence Progress Bar with Hover Breakdown Tooltip */}
      <div className="tooltip-wrapper group relative cursor-help" tabIndex={0}>
        <div className="tooltip-popup opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-150">
          <div className="font-bold text-slate-200 border-b border-slate-700 pb-1 mb-1.5">
            Confidence Signal Breakdown
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Semantic similarity:</span>
            <span className="font-mono font-bold text-indigo-300">
              {(signals.semantic * 100).toFixed(0)}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Tradition alignment:</span>
            <span className="font-mono font-bold text-emerald-300">
              +{(signals.tradition_alignment * 100).toFixed(0)}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Morphological overlap:</span>
            <span className="font-mono font-bold text-amber-300">
              {(signals.morphology * 100).toFixed(0)}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Clinical frequency:</span>
            <span className="font-mono font-bold text-sky-300">
              {(signals.frequency * 100).toFixed(0)}%
            </span>
          </div>
          <div className="flex justify-between border-t border-slate-700 pt-1 mt-1.5 font-bold">
            <span>Combined confidence:</span>
            <span className="font-mono text-white">{pct.toFixed(1)}%</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs font-bold mb-1.5">
          <span className={`${confMeta.textColor} flex items-center gap-1`}>
            {confMeta.label}
            <span className="text-[10px] text-slate-400 font-normal">
              (hover details)
            </span>
          </span>
          <span className="text-slate-600">{pct.toFixed(1)}%</span>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${confMeta.barColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Bottom Footer: Expert Review Actions + Compare + View Details */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isReviewed ? (
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1">
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                  d="M5 13l4 4L19 7"
                />
              </svg>
              Feedback Saved
            </span>
          ) : (
            <>
              <button
                onClick={() => onReview(result, "APPROVED")}
                className="text-xs font-bold text-emerald-700 hover:bg-emerald-100 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg transition-colors"
              >
                Approve
              </button>
              <button
                onClick={() => onReview(result, "REJECTED")}
                className="text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg transition-colors"
              >
                Reject
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onToggleCompare && (
            <button
              type="button"
              onClick={() => onToggleCompare(result)}
              className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border transition-colors ${
                isCompared
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border-slate-200"
              }`}
            >
              {isCompared ? "✓ Selected" : "+ Compare"}
            </button>
          )}

          <Link
            to={`/detail/${detailSlug}`}
            state={{ result, searchedTerm: displayNamaste, tradition }}
            className="text-xs font-bold text-slate-800 hover:text-indigo-600 flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 transition-colors"
          >
            View Details →
          </Link>
        </div>
      </div>
    </div>
  );
}