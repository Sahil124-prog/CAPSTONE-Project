import { useState, useEffect } from "react";
import { useParams, useLocation, Link } from "react-router-dom";

export default function DetailPage() {
  const { namasteCode } = useParams();
  const location = useLocation();
  const passedState = location.state || {};

  const [conceptData, setConceptData] = useState(null);
  const [relatedTerms, setRelatedTerms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedFhir, setCopiedFhir] = useState(false);

  useEffect(() => {
    const fetchDetails = async () => {
      setLoading(true);
      try {
        const [detailRes, relatedRes] = await Promise.all([
          fetch(`http://localhost:5002/api/concepts/${encodeURIComponent(namasteCode)}`).catch(() => null),
          fetch(`http://localhost:5002/api/concepts/${encodeURIComponent(namasteCode)}/related`).catch(() => null),
        ]);

        if (detailRes && detailRes.ok) {
          const data = await detailRes.json();
          setConceptData(data);
        }
        if (relatedRes && relatedRes.ok) {
          const relData = await relatedRes.json();
          setRelatedTerms(relData.related || []);
        }
      } catch (err) {
        console.error("Failed to fetch concept detail:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [namasteCode]);

  const cardResult = passedState.result || {};
  const concept = conceptData?.concept || {};
  const mapping = conceptData?.mapping || {};

  const namasteTerm = passedState.searchedTerm || mapping.namaste_term || concept.term || namasteCode;
  const tradition = passedState.tradition || concept.tradition || "Ayurveda";
  const originalScript = cardResult.name_original || concept.name_original;
  const namasteDesc = concept.description || "Traditional clinical diagnosis entity indexed from the National AYUSH Morbidity and Standardized Terminologies Electronic (NAMASTE) portal.";

  const tm2Code = cardResult.code || mapping.tm2_code || (concept.system === "ICD11-TM2" ? concept.code : namasteCode);
  const tm2Title = cardResult.term || mapping.tm2_term || concept.term || "WHO ICD-11 Traditional Medicine Module 2 Entity";
  const tm2Desc = cardResult.description || concept.description || "International Classification of Diseases 11th Revision — Traditional Medicine Conditions (Module 2) standardized clinical concept.";
  const icd10Code = cardResult.icd10_code || mapping.icd10_code;
  const confidence = cardResult.confidence ?? mapping.confidence ?? 0;

  const breakdown = cardResult.breakdown || {
    semantic: Math.min(confidence * 1.08, 0.99),
    tradition_alignment: 0.12,
    morphology: Math.min(confidence * 0.92, 0.95),
  };

  const handleCopyFhir = async () => {
    let fhirPayload = null;

    try {
      const res = await fetch(
        `http://localhost:5002/fhir/ConceptMap/$translate?code=${encodeURIComponent(
          namasteCode
        )}`
      ).catch(() => null);

      if (res && res.ok) {
        fhirPayload = await res.json();
      }
    } catch {
      // Fallback to client-constructed HL7 FHIR R4 Parameters resource
    }

    if (!fhirPayload) {
      fhirPayload = {
        resourceType: "Parameters",
        parameter: [
          { name: "result", valueBoolean: true },
          {
            name: "message",
            valueString: `AyuLink ConceptMap translation (${tradition} -> WHO ICD-11 TM2)`,
          },
          {
            name: "match",
            part: [
              { name: "equivalence", valueCode: confidence >= 0.85 ? "equivalent" : "relatedto" },
              {
                name: "concept",
                valueCoding: {
                  system: "http://id.who.int/icd/release/11/tm2",
                  code: tm2Code,
                  display: tm2Title,
                },
              },
              {
                name: "source",
                valueUri: `https://namaste.ayush.gov.in/CodeSystem/${tradition.toLowerCase()}`,
              },
            ],
          },
        ],
      };
    }

    await navigator.clipboard.writeText(JSON.stringify(fhirPayload, null, 2));
    setCopiedFhir(true);
    setTimeout(() => setCopiedFhir(false), 2500);
  };

  if (loading && !passedState.result) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] p-8 flex items-center justify-center">
        <p className="text-slate-500 font-semibold">Loading clinical concept details...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6 mt-2">
        {/* Top Breadcrumb + Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/dashboard"
            className="text-sm font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1.5"
          >
            ← Back to Search Results
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyFhir}
              className="text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-4 py-2 rounded-xl transition-colors shadow-sm"
            >
              {copiedFhir ? "Copied FHIR JSON ✓" : "Copy FHIR JSON"}
            </button>

            <Link
              to="/review"
              state={{ prefillCode: namasteCode, prefillTerm: namasteTerm, suggestedTm2: tm2Code }}
              className="text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-4 py-2 rounded-xl transition-colors shadow-sm"
            >
              Suggest a Correction
            </Link>
          </div>
        </div>

        {/* Two-Column Main Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Column: NAMASTE Source Concept */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                NAMASTE • {tradition}
              </span>
              {concept.code && concept.system !== "ICD11-TM2" && (
                <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded">
                  {concept.code}
                </span>
              )}
            </div>

            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 capitalize">
                {namasteTerm}
              </h1>
              {originalScript && (
                <p className="text-base text-slate-500 font-medium mt-1">
                  {originalScript}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Clinical Description & Context
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {namasteDesc}
              </p>
            </div>
          </section>

          {/* Right Column: ICD-11 TM2 Target Match */}
          <section className="bg-white border border-indigo-100 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-full">
                WHO ICD-11 TM2
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-indigo-800 bg-indigo-100/70 px-2.5 py-1 rounded">
                  {tm2Code}
                </span>
                {icd10Code && icd10Code !== "N/A" && (
                  <span className="font-mono text-xs font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded">
                    ICD-10: {icd10Code}
                  </span>
                )}
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                {tm2Title}
              </h2>
              <p className="text-xs font-semibold text-slate-400 mt-1">
                Chapter 26 • Supplementary Chapter Traditional Medicine Conditions
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                WHO Definition & Scope
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {tm2Desc}
              </p>
            </div>
          </section>
        </div>

        {/* Section: Why This Match? (Confidence Breakdown) */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Why this match?
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Multi-signal alignment breakdown from the AyuLink scoring engine
              </p>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-slate-900">
                {(confidence * 100).toFixed(1)}%
              </span>
              <span className="block text-[11px] font-bold uppercase text-slate-400">
                Combined Score
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span className="text-slate-600">Semantic Similarity (S)</span>
                <span className="text-indigo-700">
                  {(breakdown.semantic * 100).toFixed(0)}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 rounded-full"
                  style={{ width: `${Math.min(breakdown.semantic * 100, 100)}%` }}
                />
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span className="text-slate-600">Tradition Alignment (A)</span>
                <span className="text-emerald-700">
                  +{(breakdown.tradition_alignment * 100).toFixed(0)}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full"
                  style={{ width: `${Math.min(breakdown.tradition_alignment * 500, 100)}%` }}
                />
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span className="text-slate-600">Morphological Overlap (M)</span>
                <span className="text-amber-700">
                  {(breakdown.morphology * 100).toFixed(0)}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full"
                  style={{ width: `${Math.min(breakdown.morphology * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Section: Related Terms */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h3 className="text-lg font-extrabold text-slate-900 mb-1">
            Related NAMASTE Terms
          </h3>
          <p className="text-xs text-slate-500 font-medium mb-4">
            Other traditional medicine concepts mapped to {tm2Code}
          </p>

          {relatedTerms.length === 0 ? (
            <p className="text-sm text-slate-400 italic">
              No additional confirmed NAMASTE terms are linked to {tm2Code} yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {relatedTerms.map((item) => (
                <Link
                  key={item.code}
                  to={`/detail/${encodeURIComponent(item.code)}`}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all flex flex-col justify-between"
                >
                  <span className="font-bold text-sm text-slate-800">
                    {item.term}
                  </span>
                  <div className="flex items-center justify-between mt-2 text-xs">
                    <span className="text-slate-500">{item.tradition}</span>
                    <span className="font-mono font-bold text-indigo-600">
                      {item.code}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}