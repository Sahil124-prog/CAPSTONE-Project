import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

export default function StatsPage() {
  const [stats, setStats] = useState({
    total_namaste_terms: 7352,
    confirmed_mappings: 0,
    coverage_pct: "0.0",
    total_queries: 0,
  });
  const [goldSetCount, setGoldSetCount] = useState(0);
  const [loading, setLoading] = useState(true);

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

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-8 mt-4">
        {/* Header */}
        <header className="space-y-3">
          <div className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold uppercase tracking-wide">
            Terminology Index & Research Overview
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">
            About AyuLink & Indexed Corpus
          </h1>
          <p className="text-slate-600 max-w-2xl font-medium">
            Bridging Indian traditional medicine morbidity terminologies with
            international WHO ICD-11 clinical standards through multilingual AI
            and active clinician validation.
          </p>
        </header>

        {/* Indexed Corpus Metrics Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Card 1: Total NAMASTE Terms */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Total NAMASTE Terms Indexed
            </div>
            <div className="text-4xl font-black text-slate-900">
              {stats.total_namaste_terms.toLocaleString()}
            </div>
            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-xs font-bold">
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Ayurveda: 2,910
              </span>
              <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                Siddha: 1,922
              </span>
              <span className="px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 border border-orange-200">
                Unani: 2,520
              </span>
            </div>
          </div>

          {/* Card 2: ICD-11 TM2 Codes */}
          <div className="bg-white p-6 rounded-2xl border border-indigo-100 shadow-sm space-y-3">
            <div className="text-xs font-bold text-indigo-500 uppercase tracking-wider">
              WHO ICD-11 TM2 Codes Indexed
            </div>
            <div className="text-4xl font-black text-indigo-700">648</div>
            <p className="text-xs text-slate-500 font-medium pt-2 border-t border-slate-100">
              Chapter 26 Traditional Medicine Conditions (Module 2) + ICD-10
              backward-compatible crosswalks.
            </p>
          </div>

          {/* Card 3: Confirmed Mappings & Coverage */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Confirmed Mappings & Coverage
            </div>
            <div className="flex items-baseline gap-3">
              <span className="text-4xl font-black text-slate-900">
                {loading ? "..." : effectiveConfirmed}
              </span>
              <span className="text-sm font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                {effectiveCoverage}% Coverage
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium pt-2 border-t border-slate-100">
              Total clinical searches logged:{" "}
              <strong className="text-slate-700">{stats.total_queries}</strong>
            </p>
          </div>

          {/* Card 4: Expert-Verified Gold Set */}
          <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-sm space-y-3 md:col-span-2 lg:col-span-3 flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1">
                Expert-Verified Gold Set
              </div>
              <div className="text-3xl font-black">
                {loading ? "..." : `${goldSetCount} Verified Pairs`}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Clinician-approved NAMASTE ↔ ICD-11 TM2 pairs used for
                high-precision overrides and bi-encoder fine-tuning.
              </p>
            </div>
            <Link
              to="/dashboard"
              className="mt-4 md:mt-0 inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors"
            >
              Launch Mapping Engine →
            </Link>
          </div>
        </section>

        {/* About Section */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
            <h2 className="text-lg font-extrabold text-slate-900">
              What is NAMASTE?
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              The <strong>National AYUSH Morbidity and Standardized Terminologies Electronic</strong> portal developed by the Ministry of AYUSH, India. It standardizes <strong>7,352 clinical diagnosis codes</strong> across Ayurveda, Siddha, and Unani systems of medicine.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
            <h2 className="text-lg font-extrabold text-slate-900">
              What is ICD-11 TM2?
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              The <strong>World Health Organization (WHO) International Classification of Diseases, 11th Revision — Traditional Medicine Module 2</strong> (Chapter 26). It provides <strong>648 globally recognized diagnostic codes</strong> enabling traditional medicine data to integrate into modern EHRs and insurance systems.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
            <h2 className="text-lg font-extrabold text-slate-900">
              How AyuLink Works
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              AyuLink uses multilingual vector embeddings (<code>paraphrase-multilingual-MiniLM-L12-v2</code>) stored in PostgreSQL <code>pgvector</code>, combined with a multi-signal scoring formula (semantic, tradition alignment, morphology, and clinical frequency) and an active clinician review loop.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}