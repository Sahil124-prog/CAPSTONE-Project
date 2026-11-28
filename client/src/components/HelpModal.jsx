import { useEffect } from "react";

export function HelpModal({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Pinned Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-slate-100 shrink-0">
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full mb-1.5">
              Quick Reference Guide
            </span>
            <h2 className="text-xl md:text-2xl font-extrabold text-slate-900">
              Welcome to AyuLink
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Clinical Terminology Crosswalk: NAMASTE ↔ WHO ICD-11 TM2
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick tour"
            className="text-slate-400 hover:text-slate-700 p-2 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-3.5 text-sm">
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4">
            <h3 className="font-extrabold text-slate-900 mb-1">
              1. What is NAMASTE?
            </h3>
            <p className="text-slate-600 leading-relaxed">
              The <strong>National AYUSH Morbidity and Standardized Terminologies Electronic (NAMASTE)</strong> portal provides standardized clinical diagnosis codes across India&apos;s traditional medicine systems—covering <strong>7,352+ diagnosis concepts</strong> across <strong>Ayurveda</strong>, <strong>Siddha</strong>, and <strong>Unani</strong>.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4">
            <h3 className="font-extrabold text-slate-900 mb-1">
              2. What is WHO ICD-11 TM2?
            </h3>
            <p className="text-slate-600 leading-relaxed">
              The <strong>WHO International Classification of Diseases, 11th Revision — Traditional Medicine Module 2 (Chapter 26)</strong> indexes <strong>648 internationally recognized diagnostic entities</strong> so traditional medicine records interoperate cleanly with global EHR systems and legacy ICD-10 codes.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4">
            <h3 className="font-extrabold text-slate-900 mb-1">
              3. What does AyuLink do?
            </h3>
            <p className="text-slate-600 leading-relaxed">
              AyuLink bridges NAMASTE and WHO ICD-11 TM2 in both directions using vector embeddings (<code>pgvector</code>), Sanskrit transliteration normalization (e.g., <em>jwara</em> ↔ <em>jvara</em>), and multi-signal clinical scoring—with one-click CSV and HL7 FHIR R4 export.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4">
            <h3 className="font-extrabold text-slate-900 mb-2">
              4. How to read confidence scores
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-bold">
              <div className="bg-white border border-emerald-200 rounded-lg p-2.5 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                <div>
                  <div className="text-emerald-700">≥ 85%</div>
                  <div className="text-slate-500 font-medium">High confidence</div>
                </div>
              </div>
              <div className="bg-white border border-amber-200 rounded-lg p-2.5 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                <div>
                  <div className="text-amber-700">65% – 84%</div>
                  <div className="text-slate-500 font-medium">Moderate match</div>
                </div>
              </div>
              <div className="bg-white border border-rose-200 rounded-lg p-2.5 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                <div>
                  <div className="text-rose-700">&lt; 65%</div>
                  <div className="text-slate-500 font-medium">Low / review needed</div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4">
            <h3 className="font-extrabold text-slate-900 mb-1">
              5. How to suggest a correction
            </h3>
            <p className="text-slate-600 leading-relaxed">
              Use <strong>Approve</strong> or <strong>Reject</strong> directly on any result card, or open <strong>View Details →</strong> and click <strong>Suggest a Correction</strong> to submit an expert-verified mapping to the Gold Set.
            </p>
          </div>
        </div>

        {/* Pinned Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-slate-100 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}

