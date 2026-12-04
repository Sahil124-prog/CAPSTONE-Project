import { useEffect } from "react";

export function HelpModal({ isOpen, onClose }) {
  const serifStyle = { fontFamily: '"Playfair Display", Georgia, serif' };
  const sansStyle = { fontFamily: '"Inter", system-ui, -apple-system, sans-serif' };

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
      className="fixed inset-0 z-50 bg-[#1A3025]/60 flex items-center justify-center p-4"
      style={sansStyle}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[8px] max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden"
      >
        {/* Pinned Forest Header Bar */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 bg-[#2D5A3D] text-[#F2EDDF] border-b border-[#C8B97A] shrink-0">
          <div>
            <span className="inline-block text-[11px] font-semibold uppercase tracking-[1.5px] text-[#1E3A2A] bg-[#E8E0CC] px-2.5 py-0.5 rounded-[20px] mb-1.5">
              Quick Reference Guide
            </span>
            <h2 className="text-xl md:text-2xl font-bold text-[#F2EDDF]" style={serifStyle}>
              Welcome to AyuLink
            </h2>
            <p className="text-xs italic text-[#F2EDDF]/85 mt-0.5" style={serifStyle}>
              Clinical Terminology Crosswalk: NAMASTE ↔ WHO ICD-11 TM2
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick tour"
            className="text-[#F2EDDF]/80 hover:text-[#F2EDDF] p-2 rounded-[4px] hover:bg-[#1E3A2A] transition-colors shrink-0 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-3.5 text-sm">
          <div className="bg-[#EEE8D8] border border-[#C8B97A] rounded-[6px] p-4">
            <h3 className="font-bold text-[#1E3A2A] mb-1" style={serifStyle}>
              1. What is NAMASTE?
            </h3>
            <p className="text-[#3D3D3D] leading-relaxed">
              The <strong>National AYUSH Morbidity and Standardized Terminologies Electronic (NAMASTE)</strong> portal provides standardized clinical diagnosis codes across India&apos;s traditional medicine systems—covering <strong>7,352+ diagnosis concepts</strong> across <strong>Ayurveda</strong>, <strong>Siddha</strong>, and <strong>Unani</strong>.
            </p>
          </div>

          <div className="bg-[#EEE8D8] border border-[#C8B97A] rounded-[6px] p-4">
            <h3 className="font-bold text-[#1E3A2A] mb-1" style={serifStyle}>
              2. What is WHO ICD-11 TM2?
            </h3>
            <p className="text-[#3D3D3D] leading-relaxed">
              The <strong>WHO International Classification of Diseases, 11th Revision — Traditional Medicine Module 2 (Chapter 26)</strong> indexes <strong>648 internationally recognized diagnostic entities</strong> so traditional medicine records interoperate cleanly with global EHR systems and legacy ICD-10 codes.
            </p>
          </div>

          <div className="bg-[#EEE8D8] border border-[#C8B97A] rounded-[6px] p-4">
            <h3 className="font-bold text-[#1E3A2A] mb-1" style={serifStyle}>
              3. What does AyuLink do?
            </h3>
            <p className="text-[#3D3D3D] leading-relaxed">
              AyuLink bridges NAMASTE and WHO ICD-11 TM2 in both directions using vector embeddings (<code className="font-mono bg-[#E8E0CC] px-1 rounded">pgvector</code>), Sanskrit transliteration normalization (e.g., <em>jwara</em> ↔ <em>jvara</em>), and multi-signal clinical scoring—with one-click CSV and HL7 FHIR R4 export.
            </p>
          </div>

          <div className="bg-[#EEE8D8] border border-[#C8B97A] rounded-[6px] p-4">
            <h3 className="font-bold text-[#1E3A2A] mb-2" style={serifStyle}>
              4. How to read confidence scores
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-bold">
              <div className="bg-[#FFFFFF] border border-[#C8B97A] rounded-[6px] p-2.5 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2D5A3D] shrink-0" />
                <div>
                  <div className="text-[#2D5A3D]">≥ 85%</div>
                  <div className="text-[#3D3D3D] font-medium">High confidence</div>
                </div>
              </div>
              <div className="bg-[#FFFFFF] border border-[#C8B97A] rounded-[6px] p-2.5 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#B8893A] shrink-0" />
                <div>
                  <div className="text-[#B8893A]">65% – 84%</div>
                  <div className="text-[#3D3D3D] font-medium">Moderate match</div>
                </div>
              </div>
              <div className="bg-[#FFFFFF] border border-[#C8B97A] rounded-[6px] p-2.5 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#C0392B] shrink-0" />
                <div>
                  <div className="text-[#C0392B]">&lt; 65%</div>
                  <div className="text-[#3D3D3D] font-medium">Low / review needed</div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#EEE8D8] border border-[#C8B97A] rounded-[6px] p-4">
            <h3 className="font-bold text-[#1E3A2A] mb-1" style={serifStyle}>
              5. How to suggest a correction
            </h3>
            <p className="text-[#3D3D3D] leading-relaxed">
              Use <strong>Approve</strong> or <strong>Reject</strong> directly on any result card, or open <strong>View Details →</strong> and click <strong>Suggest a Correction</strong> to submit an expert-verified mapping to the Gold Set.
            </p>
          </div>
        </div>

        {/* Pinned Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-[#C8B97A] bg-[#F2EDDF] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="bg-[#1E3A2A] hover:bg-[#2A5040] text-[#F2EDDF] text-xs font-semibold px-5 py-2.5 rounded-[4px] transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
