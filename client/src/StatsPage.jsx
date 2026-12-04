import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

function LotusIcon({ className = "w-7 h-6" }) {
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

export default function StatsPage() {
  const [stats, setStats] = useState({
    total_namaste_terms: 7352,
    confirmed_mappings: 0,
    coverage_pct: "0.0",
    total_queries: 0,
  });
  const [goldSetCount, setGoldSetCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const serifStyle = { fontFamily: '"Playfair Display", Georgia, serif' };
  const sansStyle = { fontFamily: '"Inter", system-ui, -apple-system, sans-serif' };

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [statsRes, revRes] = await Promise.all([
          fetch("http://localhost:5002/api/audit/stats").catch(() => null),
          fetch("http://127.0.0.1:8000/api/reviews").catch(() => null),
        ]);

        if (statsRes && statsRes.ok) {
          const statsData = await statsRes.json();
          if (statsData && !statsData.error) {
            setStats(statsData);
          }
        }

        if (revRes && revRes.ok) {
          const revData = await revRes.json();
          const approved = (revData.reviews || []).filter(
            (r) => r.status === "APPROVED"
          ).length;
          setGoldSetCount(approved);
        }
      } catch (err) {
        console.error("Failed to fetch stats:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const effectiveConfirmed = Math.max(stats.confirmed_mappings, goldSetCount);
  const effectiveCoverage =
    stats.total_namaste_terms > 0
      ? ((effectiveConfirmed / stats.total_namaste_terms) * 100).toFixed(2)
      : "0.00";

  const activeName = localStorage.getItem("ayulink_active_name") || "Guest";

  const dataSources = [
    {
      code: "N",
      name: "NAMASTE DB",
      desc: "National AYUSH Morbidity & Standardized Terminologies Electronic portal.",
    },
    {
      code: "NHP",
      name: "NHP India",
      desc: "National Health Portal clinical reference & morbidity standards.",
    },
    {
      code: "WHO",
      name: "WHO ICD-11",
      desc: "Chapter 26 Traditional Medicine Conditions (Module 2) taxonomy.",
    },
    {
      code: "AY",
      name: "AYUSH Ministry",
      desc: "Official terminology governance across Ayurveda, Siddha & Unani.",
    },
    {
      code: "CC",
      name: "CCRAS",
      desc: "Central Council for Research in Ayurvedic Sciences clinical datasets.",
    },
    {
      code: "NC",
      name: "NCISM",
      desc: "National Commission for Indian System of Medicine standards.",
    },
  ];

  const teamMembers = [
    {
      name: "Sahil Rajput",
      role: "Lead Systems & ML Architect",
      linkedin: "https://linkedin.com",
    },
    {
      name: "Dr. Ananya Sharma",
      role: "Ayurvedic Clinical Advisor",
      linkedin: "https://linkedin.com",
    },
    {
      name: "AyuLink Research Group",
      role: "Terminology & FHIR Interoperability",
      linkedin: "https://linkedin.com",
    },
  ];

  return (
    <div
      className="min-h-screen bg-[#F2EDDF] text-[#1E3A2A] flex flex-col"
      style={sansStyle}
    >
      {/* Global Linen Navbar */}
      <header className="w-full bg-[#F2EDDF] border-b border-[#D9D0B8]">
        <nav className="max-w-[1140px] mx-auto px-6 md:px-10 h-20 flex items-center justify-between gap-6">
          <Link to="/" className="flex items-center gap-2.5 text-[#1E3A2A] shrink-0">
            <LotusIcon className="w-8 h-7 text-[#1E3A2A]" />
            <span
              className="text-[24px] font-bold tracking-tight leading-none"
              style={serifStyle}
            >
              AyuLink
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-7 text-[14px] text-[#1E3A2A]">
            <Link
              to="/dashboard"
              className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors"
            >
              Research
            </Link>
            <Link
              to="/stats"
              className="pb-1 border-b-2 border-[#B8893A] font-semibold"
            >
              Knowledge Base
            </Link>
            <Link
              to="/review"
              className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors"
            >
              Expert Review
            </Link>
            <Link
              to="/batch"
              className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors"
            >
              Batch CSV
            </Link>
            <Link
              to="/leaderboard"
              className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors"
            >
              Leaderboard
            </Link>
          </div>

          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#C8B97A] bg-[#F7F3E8] text-[13px] font-medium text-[#1E3A2A] hover:bg-[#EEE8D8] transition-colors"
          >
            <span>{activeName}</span>
          </Link>
        </nav>
      </header>

      {/* Main Single-Column Content */}
      <main className="flex-1 w-full max-w-[860px] mx-auto px-6 py-12 md:py-16 space-y-14">
        {/* Hero Section */}
        <header className="text-center space-y-4">
          <h1
            className="text-[38px] md:text-[48px] font-bold text-[#1E3A2A] leading-tight"
            style={serifStyle}
          >
            Bridging Two Medical Worlds
          </h1>
          <p
            className="text-[18px] md:text-[20px] italic text-[#5A7A62]"
            style={serifStyle}
          >
            Harmonizing classical Indian clinical wisdom with global WHO ICD-11 standards
          </p>
          <div className="pt-4">
            <div className="w-full h-[1px] bg-[#C8B97A]" />
          </div>
        </header>

        {/* Live Corpus Metrics Strip (Preserving all existing API data bindings) */}
        <section className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[8px] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-5 text-center sm:text-left">
            <div>
              <div className="text-[11px] uppercase tracking-[1.5px] text-[#5A7A62] font-semibold">
                NAMASTE Terms
              </div>
              <div
                className="text-[28px] font-bold text-[#1E3A2A] mt-1"
                style={serifStyle}
              >
                {stats.total_namaste_terms.toLocaleString()}
              </div>
              <div className="text-[12px] text-[#3D3D3D] mt-0.5">
                Ayurveda · Siddha · Unani
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-[1.5px] text-[#5A7A62] font-semibold">
                ICD-11 TM2 Codes
              </div>
              <div
                className="text-[28px] font-bold text-[#B8893A] mt-1"
                style={serifStyle}
              >
                648
              </div>
              <div className="text-[12px] text-[#3D3D3D] mt-0.5">
                Chapter 26 + ICD-10
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-[1.5px] text-[#5A7A62] font-semibold">
                Confirmed Mappings
              </div>
              <div
                className="text-[28px] font-bold text-[#1E3A2A] mt-1"
                style={serifStyle}
              >
                {loading ? "..." : effectiveConfirmed}
              </div>
              <div className="text-[12px] text-[#2D5A3D] font-medium mt-0.5">
                {effectiveCoverage}% Coverage
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-[1.5px] text-[#5A7A62] font-semibold">
                Gold Set & Queries
              </div>
              <div
                className="text-[28px] font-bold text-[#1E3A2A] mt-1"
                style={serifStyle}
              >
                {loading ? "..." : `${goldSetCount}`}
              </div>
              <div className="text-[12px] text-[#3D3D3D] mt-0.5">
                {stats.total_queries} clinical searches
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#D9D0B8] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2 text-[12px]">
              <span className="px-3 py-1 rounded-[20px] bg-[#E8E0CC] text-[#1E3A2A] font-medium">
                Ayurveda: 2,910
              </span>
              <span className="px-3 py-1 rounded-[20px] bg-[#E8E0CC] text-[#1E3A2A] font-medium">
                Siddha: 1,922
              </span>
              <span className="px-3 py-1 rounded-[20px] bg-[#E8E0CC] text-[#1E3A2A] font-medium">
                Unani: 2,520
              </span>
            </div>
            <Link
              to="/dashboard"
              className="px-5 py-2 rounded-[4px] bg-[#1E3A2A] hover:bg-[#2A5040] text-[#F2EDDF] text-[13px] font-medium transition-colors duration-200"
            >
              Launch Mapping Engine →
            </Link>
          </div>
        </section>

        {/* Methodology Section */}
        <section className="space-y-6">
          <h2
            className="text-[32px] font-bold text-[#1E3A2A] leading-tight"
            style={serifStyle}
          >
            Our Methodology
          </h2>
          <p className="text-[15px] text-[#3D3D3D] leading-[1.75]">
            AyuLink uses multilingual vector embeddings (
            <code className="font-mono text-[13px] bg-[#E8E0CC] px-1.5 py-0.5 rounded text-[#1E3A2A]">
              paraphrase-multilingual-MiniLM-L12-v2
            </code>
            ) stored in PostgreSQL{" "}
            <code className="font-mono text-[13px] bg-[#E8E0CC] px-1.5 py-0.5 rounded text-[#1E3A2A]">
              pgvector
            </code>
            , combined with a multi-signal scoring formula (semantic similarity,
            tradition alignment, morphology, and clinical frequency) and an
            active clinician review loop.
          </p>

          {/* 3-Step Process Row */}
          <div className="relative pt-4">
            {/* Connecting gold horizontal line on desktop */}
            <div className="hidden md:block absolute top-[38px] left-[16%] right-[16%] h-[1px] bg-[#C8B97A]" />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10">
              <div className="text-center space-y-2.5">
                <div
                  className="w-11 h-11 rounded-full bg-[#B8893A] text-[#F2EDDF] mx-auto flex items-center justify-center text-[18px] font-bold"
                  style={serifStyle}
                >
                  1
                </div>
                <h3
                  className="text-[16px] font-bold text-[#1E3A2A]"
                  style={serifStyle}
                >
                  Collect &amp; Curate
                </h3>
                <p className="text-[14px] text-[#3D3D3D] leading-relaxed">
                  Index standardized NAMASTE morbidity codes and classical
                  descriptions across Ayurveda, Siddha, and Unani.
                </p>
              </div>

              <div className="text-center space-y-2.5">
                <div
                  className="w-11 h-11 rounded-full bg-[#B8893A] text-[#F2EDDF] mx-auto flex items-center justify-center text-[18px] font-bold"
                  style={serifStyle}
                >
                  2
                </div>
                <h3
                  className="text-[16px] font-bold text-[#1E3A2A]"
                  style={serifStyle}
                >
                  Validate &amp; Cross-Map
                </h3>
                <p className="text-[14px] text-[#3D3D3D] leading-relaxed">
                  Align terms to WHO ICD-11 TM2 entities with domain-expert
                  verification and legacy ICD-10 crosswalks.
                </p>
              </div>

              <div className="text-center space-y-2.5">
                <div
                  className="w-11 h-11 rounded-full bg-[#B8893A] text-[#F2EDDF] mx-auto flex items-center justify-center text-[18px] font-bold"
                  style={serifStyle}
                >
                  3
                </div>
                <h3
                  className="text-[16px] font-bold text-[#1E3A2A]"
                  style={serifStyle}
                >
                  Analyze &amp; Advance
                </h3>
                <p className="text-[14px] text-[#3D3D3D] leading-relaxed">
                  Continuously refine Gold Set accuracy and export HL7 FHIR R4
                  resources for integrative healthcare research.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Data Sources Section */}
        <section className="space-y-5">
          <div>
            <h2
              className="text-[32px] font-bold text-[#1E3A2A] leading-tight"
              style={serifStyle}
            >
              Data Sources
            </h2>
            <p className="text-[15px] text-[#3D3D3D] leading-[1.75] mt-2">
              Authoritative national and international clinical terminology
              registries powering the AyuLink crosswalk engine.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {dataSources.map((src) => (
              <div
                key={src.name}
                className="bg-[#FFFFFF] border border-[#C8B97A] rounded-[8px] p-4 flex items-start gap-3.5"
              >
                <div className="w-12 h-12 rounded-full bg-[#EEE8D8] border border-[#C8B97A] text-[#1E3A2A] font-mono text-[12px] font-bold flex items-center justify-center shrink-0">
                  {src.code}
                </div>
                <div className="space-y-1">
                  <h3 className="text-[14px] font-bold text-[#1E3A2A]">
                    {src.name}
                  </h3>
                  <p className="text-[12px] text-[#3D3D3D] leading-snug">
                    {src.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Research Insights Section */}
        <section className="space-y-4">
          <h2
            className="text-[32px] font-bold text-[#1E3A2A] leading-tight"
            style={serifStyle}
          >
            Research Insights
          </h2>
          <blockquote
            className="border-l-4 border-[#B8893A] pl-6 py-1 italic text-[20px] text-[#1E3A2A] leading-relaxed"
            style={serifStyle}
          >
            &ldquo;True interoperability in integrative medicine requires more
            than keyword translation—it demands semantic fidelity to classical
            pathology alongside rigorous alignment with global diagnostic
            standards.&rdquo;
          </blockquote>
        </section>

        {/* Our Team Section */}
        <section className="space-y-5">
          <div>
            <h2
              className="text-[32px] font-bold text-[#1E3A2A] leading-tight"
              style={serifStyle}
            >
              Our Team
            </h2>
            <p className="text-[15px] text-[#3D3D3D] leading-[1.75] mt-2">
              Built by engineers and traditional medicine researchers dedicated
              to evidence-based clinical standardization.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#C8B97A] pt-2">
            {teamMembers.map((member) => (
              <div
                key={member.name}
                className="py-6 md:py-2 md:px-6 text-center flex flex-col items-center space-y-2.5"
              >
                <div className="w-[60px] h-[60px] rounded-full bg-[#D4CBAA] text-[#1E3A2A] flex items-center justify-center">
                  <svg
                    className="w-7 h-7"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                    />
                  </svg>
                </div>
                <div className="font-bold text-[15px] text-[#1E3A2A]">
                  {member.name}
                </div>
                <div
                  className="italic text-[13px] text-[#5A7A62]"
                  style={serifStyle}
                >
                  {member.role}
                </div>
                <a
                  href={member.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${member.name} LinkedIn`}
                  className="text-[#1E3A2A] hover:text-[#B8893A] transition-colors pt-1"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                  </svg>
                </a>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full bg-[#F2EDDF] border-t border-[#D9D0B8]">
        <div className="max-w-[1140px] mx-auto px-6 md:px-10 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#1E3A2A]">
          <div className="flex items-center gap-2.5">
            <LotusIcon className="w-6 h-5 text-[#1E3A2A]" />
            <span className="font-bold" style={serifStyle}>
              AyuLink
            </span>
            <span className="text-[#C8B97A]">|</span>
            <span className="text-[#3D3D3D]">
              Bridging Ayurveda and Modern Medicine
            </span>
          </div>

          <div className="flex items-center gap-4 text-[#3D3D3D]">
            <Link to="/stats" className="hover:text-[#1E3A2A]">
              Privacy Policy
            </Link>
            <span className="text-[#C8B97A]">|</span>
            <Link to="/stats" className="hover:text-[#1E3A2A]">
              Terms of Use
            </Link>
            <span className="text-[#C8B97A]">|</span>
            <Link to="/login" className="hover:text-[#1E3A2A]">
              Contact Us
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
