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
  const serifStyle = { fontFamily: '"Playfair Display", Georgia, serif' };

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
        return "bg-[#E8E0CC] text-[#1E3A2A] border-[#C8B97A]";
      case "siddha":
        return "bg-[#EEE8D8] text-[#2D5A3D] border-[#C8B97A]";
      case "unani":
        return "bg-[#F7F3E8] text-[#B8893A] border-[#C8B97A]";
      default:
        return "bg-[#E8E0CC] text-[#1E3A2A] border-[#C8B97A]";
    }
  };

  const getConfidenceMeta = (score) => {
    if (score >= 0.85) {
      return {
        barColor: "bg-[#2D5A3D]",
        textColor: "text-[#2D5A3D]",
        label: "High confidence",
      };
    }
    if (score >= 0.65) {
      return {
        barColor: "bg-[#B8893A]",
        textColor: "text-[#B8893A]",
        label: "Moderate",
      };
    }
    return {
      barColor: "bg-[#C0392B]",
      textColor: "text-[#C0392B]",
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
      } bg-[#F7F3E8] border ${
        isCompared ? "border-[#2D5A3D] ring-2 ring-[#2D5A3D]/25" : "border-[#C8B97A]"
      } rounded-[8px] p-5 transition-all flex flex-col justify-between gap-4 ${
        isReviewed ? "opacity-75 bg-[#EEE8D8]" : ""
      }`}
    >
      {/* Top Row: NAMASTE Term + Tradition Chip + ICD-10 Legacy Badge */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h3 className="text-lg font-bold text-[#1E3A2A] capitalize" style={serifStyle}>
              {displayNamaste}
            </h3>
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-[20px] border ${getTraditionStyle(
                tradition
              )}`}
            >
              {tradition}
            </span>
          </div>
          {name_original && (
            <p className="text-sm text-[#5A7A62] font-medium mt-0.5">
              {name_original}
            </p>
          )}
        </div>

        {icd10_code && icd10_code !== "N/A" && (
          <span
            title="Legacy ICD-10 Crosswalk"
            className="font-mono text-xs font-semibold text-[#1E3A2A] bg-[#E8E0CC] border border-[#C8B97A] px-2.5 py-1 rounded-[20px]"
          >
            ICD-10: {icd10_code}
          </span>
        )}
      </div>

      {/* Middle Box: Matched ICD-11 TM2 Code + Human-Readable Description */}
      <div className="bg-[#EEE8D8] border border-[#C8B97A] rounded-[6px] p-3.5">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[#5A7A62]">
            WHO ICD-11 TM2 Match
          </span>
          <span className="font-mono text-xs font-semibold text-[#F2EDDF] bg-[#2D5A3D] px-2 py-0.5 rounded-[4px]">
            {code}
          </span>
        </div>
        <p className="text-sm font-bold text-[#1E3A2A]">{term}</p>
        {description && (
          <p className="text-xs text-[#3D3D3D] mt-1 line-clamp-2">
            {description}
          </p>
        )}
      </div>

      {/* Confidence Progress Bar with Hover Breakdown Tooltip */}
      <div className="tooltip-wrapper group relative cursor-help" tabIndex={0}>
        <div className="tooltip-popup opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-150">
          <div className="font-bold text-[#F2EDDF] border-b border-[#C8B97A]/40 pb-1 mb-1.5">
            Confidence Signal Breakdown
          </div>
          <div className="flex justify-between">
            <span className="text-[#D4CBAA]">Semantic similarity:</span>
            <span className="font-mono font-bold text-[#F2EDDF]">
              {(signals.semantic * 100).toFixed(0)}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#D4CBAA]">Tradition alignment:</span>
            <span className="font-mono font-bold text-[#7BAF86]">
              +{(signals.tradition_alignment * 100).toFixed(0)}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#D4CBAA]">Morphological overlap:</span>
            <span className="font-mono font-bold text-[#B8893A]">
              {(signals.morphology * 100).toFixed(0)}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#D4CBAA]">Clinical frequency:</span>
            <span className="font-mono font-bold text-[#F2EDDF]">
              {(signals.frequency * 100).toFixed(0)}%
            </span>
          </div>
          <div className="flex justify-between border-t border-[#C8B97A]/40 pt-1 mt-1.5 font-bold">
            <span>Combined confidence:</span>
            <span className="font-mono text-[#F2EDDF]">{pct.toFixed(1)}%</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs font-bold mb-1.5">
          <span className={`${confMeta.textColor} flex items-center gap-1`}>
            {confMeta.label}
            <span className="text-[10px] text-[#6B6B6B] font-normal">
              (hover details)
            </span>
          </span>
          <span className="text-[#1E3A2A]">{pct.toFixed(1)}%</span>
        </div>
        <div className="w-full h-2 bg-[#D4CBAA] rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${confMeta.barColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Bottom Footer: Expert Review Actions + Compare + View Details */}
      <div className="pt-3 border-t border-[#D9D0B8] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isReviewed ? (
            <span className="text-xs font-semibold text-[#2D5A3D] bg-[#E8E0CC] px-3 py-1.5 rounded-[4px] border border-[#C8B97A] flex items-center gap-1">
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
                className="text-xs font-semibold text-[#F2EDDF] bg-[#2D5A3D] hover:bg-[#1E3A2A] px-3 py-1.5 rounded-[4px] transition-colors cursor-pointer"
              >
                Approve
              </button>
              <button
                onClick={() => onReview(result, "REJECTED")}
                className="text-xs font-semibold text-[#3D3D3D] hover:text-[#C0392B] hover:bg-[#EEE8D8] border border-[#C8B97A] px-2.5 py-1.5 rounded-[4px] transition-colors cursor-pointer"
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
              className={`text-xs font-semibold px-2.5 py-1.5 rounded-[4px] border transition-colors cursor-pointer ${
                isCompared
                  ? "bg-[#2D5A3D] text-[#F2EDDF] border-[#2D5A3D]"
                  : "bg-[#FFFFFF] hover:bg-[#EEE8D8] text-[#1E3A2A] border-[#C8B97A]"
              }`}
            >
              {isCompared ? "✓ Selected" : "+ Compare"}
            </button>
          )}

          <Link
            to={`/detail/${detailSlug}`}
            state={{ result, searchedTerm: displayNamaste, tradition }}
            className="text-xs font-semibold text-[#F2EDDF] bg-[#1E3A2A] hover:bg-[#2A5040] flex items-center gap-1 px-3 py-1.5 rounded-[4px] transition-colors"
          >
            View Details →
          </Link>
        </div>
      </div>
    </div>
  );
}
