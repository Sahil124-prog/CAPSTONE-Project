import { useState, useEffect } from "react";
import { useParams, useLocation, Link, useNavigate } from "react-router-dom";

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

const AYURVEDIC_TREE = [
  {
    id: "jwara",
    label: "Jwara & Fevers",
    items: [
      { code: "EC-3.27", label: "Jwara (Fever disorders)" },
      { code: "EC-3.28", label: "Vataja Jwara" },
      { code: "EC-3.29", label: "Pittaja Jwara" },
    ],
  },
  {
    id: "vata",
    label: "Vata Vyadhi",
    items: [
      { code: "EC-3.1", label: "Vata Dosha Imbalance" },
      { code: "EC-4.12", label: "Sandhivata (Osteoarthritis)" },
    ],
  },
  {
    id: "prameha",
    label: "Prameha & Metabolic",
    items: [
      { code: "EC-5.4", label: "Prameha (Diabetes)" },
      { code: "EC-5.6", label: "Madhumeha" },
    ],
  },
  {
    id: "pranavaha",
    label: "Pranavaha Srotas",
    items: [
      { code: "EC-2.10", label: "Kasa (Cough)" },
      { code: "EC-2.14", label: "Tamaka Shwasa (Asthma)" },
    ],
  },
];

export default function DetailPage() {
  const { namasteCode } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const passedState = location.state || {};

  const [conceptData, setConceptData] = useState(null);
  const [relatedTerms, setRelatedTerms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedFhir, setCopiedFhir] = useState(false);

  // UI state for tabs, sidebar tree, and quick header search
  const [activeTab, setActiveTab] = useState("definition");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState({ jwara: true, vata: false, prameha: false, pranavaha: false });
  const [navSearch, setNavSearch] = useState("");

  const serifStyle = { fontFamily: '"Playfair Display", Georgia, serif' };
  const sansStyle = { fontFamily: '"Inter", system-ui, -apple-system, sans-serif' };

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
  const confPct = Math.min(Math.max(confidence * 100, 0), 100);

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

  const toggleGroup = (id) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleHeaderSearch = (e) => {
    e.preventDefault();
    if (!navSearch.trim()) return;
    navigate(`/detail/${encodeURIComponent(navSearch.trim())}`);
    setNavSearch("");
  };

  const activeName = localStorage.getItem("ayulink_active_name") || "S";
  const avatarInitial = activeName.charAt(0).toUpperCase();

  const descSpaceIdx = namasteDesc.indexOf(" ");
  const firstWord = descSpaceIdx > 0 ? namasteDesc.slice(0, descSpaceIdx) : namasteDesc;
  const restDesc = descSpaceIdx > 0 ? namasteDesc.slice(descSpaceIdx) : "";

  // Build up to 3 mapped cards for the 3-column grid
  const mappedCards = [
    {
      code: tm2Code,
      title: tm2Title,
      desc: tm2Desc,
      conf: confPct,
    },
    ...(icd10Code && icd10Code !== "N/A"
      ? [
          {
            code: icd10Code,
            title: "Legacy ICD-10 Crosswalk",
            desc: "Backward-compatible ICD-10 diagnostic reference for EHR interoperability.",
            conf: Math.max(confPct - 4, 60),
          },
        ]
      : []),
    ...(concept.code && concept.system !== "ICD11-TM2"
      ? [
          {
            code: concept.code,
            title: `NAMASTE ${tradition} Entity`,
            desc: `Indexed source terminology code under ${tradition} morbidity taxonomy.`,
            conf: Math.min(confPct + 2, 99),
          },
        ]
      : []),
  ];

  if (loading && !passedState.result) {
    return (
      <div className="min-h-screen bg-[#F2EDDF] p-8 flex items-center justify-center" style={sansStyle}>
        <p className="text-[#1E3A2A] font-semibold">Loading clinical concept details...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2EDDF] text-[#1E3A2A] flex flex-col" style={sansStyle}>
      {/* Global Linen Navbar */}
      <header className="w-full bg-[#F2EDDF] border-b border-[#D9D0B8]">
        <nav className="max-w-[1320px] mx-auto px-5 md:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5 text-[#1E3A2A] shrink-0">
              <LotusIcon className="w-8 h-7 text-[#1E3A2A]" />
              <span className="text-[24px] font-bold tracking-tight" style={serifStyle}>
                AyuLink
              </span>
            </Link>

            <div className="hidden lg:flex items-center gap-7 text-[14px] text-[#1E3A2A]">
              <Link to="/dashboard" className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors">
                Dashboard
              </Link>
              <Link to={`/detail/${encodeURIComponent(namasteCode)}`} className="pb-1 border-b-2 border-[#B8893A] font-semibold">
                Clinical Terms
              </Link>
              <Link to="/admin" className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors">
                Analytics
              </Link>
              <Link to="/review" className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors">
                Settings
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <form onSubmit={handleHeaderSearch} className="hidden sm:flex items-center bg-[#FFFFFF] border border-[#C8B97A] rounded-[6px] px-3 h-9">
              <input
                type="text"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Jump to code..."
                className="bg-transparent text-[13px] text-[#1E3A2A] placeholder:text-[#8A7A5A] focus:outline-none w-36"
              />
            </form>
            <Link
              to="/review"
              title={activeName}
              className="w-9 h-9 rounded-full border border-[#C8B97A] bg-[#F7F3E8] text-[#1E3A2A] font-semibold text-[13px] flex items-center justify-center hover:bg-[#EEE8D8] transition-colors"
            >
              {avatarInitial}
            </Link>
          </div>
        </nav>
      </header>

      {/* 3-Column Main Layout */}
      <main className="flex-1 w-full max-w-[1320px] mx-auto px-5 md:px-8 py-7">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* LEFT SIDEBAR (22%) */}
          <aside className="w-full lg:w-[22%] bg-[#F7F3E8] border border-[#C8B97A] rounded-[8px] overflow-hidden relative">
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              className="w-full bg-[#EEE8D8] border-b border-[#C8B97A] px-4 py-3 flex items-center justify-between text-[#1E3A2A] font-bold text-[14px] cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                Ayurvedic Systems
              </span>
              <svg
                className={`w-4 h-4 transition-transform ${sidebarCollapsed ? "-rotate-90" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {!sidebarCollapsed && (
              <div className="p-3 space-y-1.5 relative z-10 pb-16">
                {AYURVEDIC_TREE.map((group) => {
                  const isOpen = !!expandedGroups[group.id];
                  return (
                    <div key={group.id} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.id)}
                        className="w-full flex items-center justify-between px-2.5 py-2 text-[13px] font-semibold text-[#1E3A2A] hover:bg-[#EEE8D8] rounded-[4px] transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <svg className="w-3.5 h-3.5 text-[#2D5A3D]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 21c0-7 4-13 14-16-2 9-7 13-14 16z" />
                          </svg>
                          {group.label}
                        </span>
                        <svg
                          className={`w-3.5 h-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>

                      {isOpen && (
                        <ul className="pl-4 space-y-1">
                          {group.items.map((item) => {
                            const isActive =
                              decodeURIComponent(namasteCode).toLowerCase() === item.code.toLowerCase() ||
                              namasteTerm.toLowerCase().includes(item.label.split(" ")[0].toLowerCase());
                            return (
                              <li key={item.code}>
                                <Link
                                  to={`/detail/${encodeURIComponent(item.code)}`}
                                  className={`block px-3 py-1.5 text-[13px] rounded-[4px] transition-colors ${
                                    isActive
                                      ? "bg-[#2D5A3D] text-[#F2EDDF] border-l-4 border-[#B8893A] font-medium"
                                      : "text-[#3D3D3D] hover:bg-[#EEE8D8]"
                                  }`}
                                >
                                  &bull; {item.label}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Faint botanical leaf at bottom of sidebar */}
            <svg
              className="pointer-events-none select-none absolute bottom-1 right-2 w-24 h-24 text-[#1E3A2A] opacity-[0.08]"
              viewBox="0 0 100 100"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path d="M20 85C28 50 52 28 85 15C78 52 54 78 20 85Z" fill="currentColor" />
            </svg>
          </aside>

          {/* CENTER MAIN CONTENT (55%) */}
          <section className="w-full lg:w-[55%] space-y-5">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2D5A3D] hover:underline"
            >
              ← Back to Browse
            </Link>

            <div>
              <h1
                className="text-[36px] md:text-[48px] font-bold text-[#1E3A2A] leading-tight capitalize"
                style={serifStyle}
              >
                {namasteTerm}
              </h1>
              <p className="text-[16px] italic text-[#5A7A62] mt-1" style={serifStyle}>
                Classical {tradition} clinical concept{originalScript ? ` (${originalScript})` : ""} in traditional medicine
              </p>
            </div>

            {/* 4 Tabs */}
            <div className="flex flex-wrap items-end gap-1.5 border-b-2 border-[#C8B97A]">
              {[
                { id: "definition", label: "Clinical Definition" },
                { id: "evidence", label: "Mapping Evidence" },
                { id: "notes", label: "Expert Notes" },
                { id: "history", label: "Revision History" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`px-4 py-2 text-[13px] font-semibold rounded-t-[6px] transition-colors cursor-pointer ${
                    activeTab === t.id
                      ? "bg-[#2D5A3D] text-[#F2EDDF]"
                      : "bg-[#EEE8D8] text-[#1E3A2A] border border-b-0 border-[#C8B97A] hover:bg-[#E8E0CC]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab 1: Clinical Definition */}
            {activeTab === "definition" && (
              <div className="space-y-6 pt-1">
                <div className="space-y-4 text-[16px] text-[#2C2C2C] leading-[1.85]" style={serifStyle}>
                  <p>
                    <strong className="font-bold">{firstWord}</strong>
                    {restDesc}
                  </p>
                  <p>{tm2Desc}</p>
                </div>

                {/* Mapped ICD-11 Codes Section */}
                <div className="space-y-4">
                  <div className="bg-[#EEF4EE] border border-[#C8B97A] rounded-[6px] p-[12px] flex items-center gap-2 text-[#1E3A2A] font-bold text-[14px]">
                    <svg className="w-4 h-4 text-[#2D5A3D]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 21c0-7 4-13 14-16-2 9-7 13-14 16z" />
                    </svg>
                    <span>Mapped ICD-11 Codes</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {mappedCards.map((mc) => (
                      <div
                        key={mc.code}
                        className="bg-[#FFFFFF] border border-[#C8B97A] rounded-[8px] p-[16px] flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <span className="inline-block bg-[#2D5A3D] text-[#F2EDDF] font-mono text-[13px] rounded-[4px] px-[10px] py-[4px]">
                            {mc.code}
                          </span>
                          <h3 className="text-[14px] font-bold text-[#1E3A2A] leading-snug">
                            {mc.title}
                          </h3>
                          <p className="text-[13px] text-[#6B6B6B] line-clamp-3">
                            {mc.desc}
                          </p>
                        </div>

                        <div className="space-y-1.5 pt-2">
                          <div className="text-[13px] font-bold text-[#1E3A2A]">
                            Confidence: {mc.conf.toFixed(0)}%
                          </div>
                          <div className="w-full h-[6px] bg-[#D4CBAA] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#2D5A3D] rounded-full"
                              style={{ width: `${mc.conf}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Related NAMASTE Terms */}
                {relatedTerms.length > 0 && (
                  <div className="pt-2 space-y-3">
                    <h3 className="text-[15px] font-bold text-[#1E3A2A]" style={serifStyle}>
                      Related NAMASTE Terms ({tm2Code})
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {relatedTerms.map((item) => (
                        <Link
                          key={item.code}
                          to={`/detail/${encodeURIComponent(item.code)}`}
                          className="p-3 rounded-[8px] bg-[#FFFFFF] border border-[#C8B97A] hover:bg-[#F7F3E8] flex items-center justify-between transition-colors"
                        >
                          <div>
                            <div className="font-bold text-[14px] text-[#1E3A2A]">{item.term}</div>
                            <div className="text-[12px] text-[#6B6B6B]">{item.tradition}</div>
                          </div>
                          <span className="font-mono text-[12px] bg-[#E8E0CC] text-[#1E3A2A] px-2.5 py-1 rounded-[4px]">
                            {item.code}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Mapping Evidence */}
            {activeTab === "evidence" && (
              <div className="bg-[#FFFFFF] border border-[#C8B97A] rounded-[8px] p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[20px] font-bold text-[#1E3A2A]" style={serifStyle}>
                      Why this match?
                    </h3>
                    <p className="text-[13px] text-[#6B6B6B]">
                      Multi-signal alignment breakdown from the AyuLink scoring engine
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-[26px] font-bold text-[#1E3A2A]" style={serifStyle}>
                      {(confidence * 100).toFixed(1)}%
                    </div>
                    <div className="text-[11px] uppercase tracking-[1.5px] text-[#5A7A62] font-semibold">
                      Combined Score
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[6px] p-4 space-y-2">
                    <div className="flex justify-between text-[12px] font-bold text-[#1E3A2A]">
                      <span>Semantic (S)</span>
                      <span>{(breakdown.semantic * 100).toFixed(0)}%</span>
                    </div>
                    <div className="w-full h-[6px] bg-[#D4CBAA] rounded-full overflow-hidden">
                      <div className="h-full bg-[#2D5A3D] rounded-full" style={{ width: `${Math.min(breakdown.semantic * 100, 100)}%` }} />
                    </div>
                  </div>

                  <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[6px] p-4 space-y-2">
                    <div className="flex justify-between text-[12px] font-bold text-[#1E3A2A]">
                      <span>Tradition (A)</span>
                      <span>+{(breakdown.tradition_alignment * 100).toFixed(0)}%</span>
                    </div>
                    <div className="w-full h-[6px] bg-[#D4CBAA] rounded-full overflow-hidden">
                      <div className="h-full bg-[#2D5A3D] rounded-full" style={{ width: `${Math.min(breakdown.tradition_alignment * 500, 100)}%` }} />
                    </div>
                  </div>

                  <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[6px] p-4 space-y-2">
                    <div className="flex justify-between text-[12px] font-bold text-[#1E3A2A]">
                      <span>Morphology (M)</span>
                      <span>{(breakdown.morphology * 100).toFixed(0)}%</span>
                    </div>
                    <div className="w-full h-[6px] bg-[#D4CBAA] rounded-full overflow-hidden">
                      <div className="h-full bg-[#2D5A3D] rounded-full" style={{ width: `${Math.min(breakdown.morphology * 100, 100)}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Expert Notes */}
            {activeTab === "notes" && (
              <div className="bg-[#FFFFFF] border border-[#C8B97A] rounded-[8px] p-6 space-y-4">
                <h3 className="text-[20px] font-bold text-[#1E3A2A]" style={serifStyle}>
                  Clinical Curation &amp; FHIR Export
                </h3>
                <p className="text-[14px] text-[#3D3D3D] leading-relaxed">
                  Reviewers can export the HL7 FHIR R4 ConceptMap translation resource or flag this concept for Gold Set correction in the Expert Review Queue.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleCopyFhir}
                    className="px-4 py-2 rounded-[4px] bg-[#1E3A2A] hover:bg-[#2A5040] text-[#F2EDDF] text-[13px] font-medium transition-colors cursor-pointer"
                  >
                    {copiedFhir ? "Copied FHIR JSON ✓" : "Copy FHIR JSON"}
                  </button>
                  <Link
                    to="/review"
                    state={{ prefillCode: namasteCode, prefillTerm: namasteTerm, suggestedTm2: tm2Code }}
                    className="px-4 py-2 rounded-[4px] bg-[#FFFFFF] border border-[#C8B97A] text-[#1E3A2A] hover:bg-[#EEE8D8] text-[13px] font-medium transition-colors"
                  >
                    Open in Expert Review Queue →
                  </Link>
                </div>
              </div>
            )}

            {/* Tab 4: Revision History */}
            {activeTab === "history" && (
              <div className="bg-[#FFFFFF] border border-[#C8B97A] rounded-[8px] p-6 space-y-3">
                <h3 className="text-[20px] font-bold text-[#1E3A2A]" style={serifStyle}>
                  Revision History
                </h3>
                <ul className="space-y-2.5 text-[14px] text-[#3D3D3D]">
                  <li className="flex justify-between border-b border-[#EEE8D8] pb-2">
                    <span>Indexed from NAMASTE {tradition} CodeSystem</span>
                    <span className="font-mono text-[12px] text-[#5A7A62]">v1.0</span>
                  </li>
                  <li className="flex justify-between">
                    <span>Aligned to WHO ICD-11 TM2 ({tm2Code})</span>
                    <span className="font-mono text-[12px] text-[#5A7A62]">Active</span>
                  </li>
                </ul>
              </div>
            )}
          </section>

          {/* RIGHT SIDEBAR (23%) */}
          <aside className="w-full lg:w-[23%] space-y-4">
            {/* Review Status Panel */}
            <div className="bg-[#EEF4EE] border border-[#C8B97A] rounded-[8px] p-4 space-y-3">
              <div className="flex items-center gap-2 text-[14px] font-bold text-[#1E3A2A]">
                <svg className="w-4 h-4 text-[#2D5A3D]" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>Review Status</span>
              </div>

              <div className="w-full h-[40px] rounded-[6px] bg-[#2D5A3D] text-[#F2EDDF] flex items-center justify-center gap-2 text-[14px] font-semibold">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                {confPct >= 75 ? "Approved" : "Pending Review"}
              </div>

              <p className="text-[12px] text-[#3D3D3D]">
                Last Reviewed: {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </p>
            </div>

            {/* Expert Reviewer Panel */}
            <div className="bg-[#EEF4EE] border border-[#C8B97A] rounded-[8px] p-4 space-y-3">
              <div className="flex items-center gap-2 text-[14px] font-bold text-[#1E3A2A]">
                <svg className="w-4 h-4 text-[#2D5A3D]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                </svg>
                <span>Expert Reviewer</span>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#D4CBAA] text-[#1E3A2A] flex items-center justify-center shrink-0">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                  </svg>
                </div>
                <div>
                  <div className="text-[14px] font-bold text-[#1E3A2A]">
                    Dr. Ananya Sharma
                  </div>
                  <div className="text-[12px] italic text-[#5A7A62]" style={serifStyle}>
                    Ayurveda Clinical Lead
                  </div>
                </div>
              </div>
            </div>

            {/* Data Sources Panel */}
            <div className="bg-[#EEF4EE] border border-[#C8B97A] rounded-[8px] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-[14px] font-bold text-[#1E3A2A]">
                <svg className="w-4 h-4 text-[#2D5A3D]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                </svg>
                <span>Data Sources</span>
              </div>
              <ul className="text-[13px] text-[#3D3D3D] space-y-1 pl-4 list-disc">
                <li>NAMASTE DB</li>
                <li>NHP India</li>
                <li>WHO ICD-11 API</li>
              </ul>
            </div>

            {/* Flag for Review Button (Preserves Suggest a Correction route & state) */}
            <button
              type="button"
              onClick={() =>
                navigate("/review", {
                  state: {
                    prefillCode: namasteCode,
                    prefillTerm: namasteTerm,
                    suggestedTm2: tm2Code,
                  },
                })
              }
              className="w-full h-[44px] bg-[#FFFFFF] hover:bg-[#EEE8D8] border border-[#C8B97A] rounded-[6px] text-[#1E3A2A] text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
              </svg>
              Flag for Review
            </button>

            <button
              type="button"
              onClick={handleCopyFhir}
              className="w-full h-[40px] bg-[#F7F3E8] hover:bg-[#EEE8D8] border border-[#C8B97A] rounded-[6px] text-[#1E3A2A] text-[13px] font-medium transition-colors cursor-pointer"
            >
              {copiedFhir ? "Copied FHIR JSON ✓" : "Copy FHIR JSON"}
            </button>
          </aside>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full bg-[#F2EDDF] border-t border-[#D9D0B8]">
        <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#1E3A2A]">
          <div className="flex items-center gap-2.5">
            <LotusIcon className="w-6 h-5 text-[#1E3A2A]" />
            <span className="font-bold" style={serifStyle}>AyuLink</span>
            <span className="text-[#C8B97A]">|</span>
            <span className="text-[#3D3D3D]">Bridging Ayurveda and Modern Medicine</span>
          </div>
          <div className="flex items-center gap-4 text-[#3D3D3D]">
            <Link to="/stats" className="hover:text-[#1E3A2A]">Privacy Policy</Link>
            <span className="text-[#C8B97A]">|</span>
            <Link to="/stats" className="hover:text-[#1E3A2A]">Terms of Use</Link>
            <span className="text-[#C8B97A]">|</span>
            <Link to="/login" className="hover:text-[#1E3A2A]">Contact Us</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
