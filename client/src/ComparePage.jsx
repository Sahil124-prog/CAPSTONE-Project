import { useState, useEffect } from "react";
import { useSearchParams, useLocation, Link } from "react-router-dom";

export default function ComparePage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const codeA = searchParams.get("a") || "";
  const codeB = searchParams.get("b") || "";

  const [pair, setPair] = useState(() => location.state?.pair || null);
  const [loading, setLoading] = useState(!location.state?.pair);

  useEffect(() => {
    if (!codeA || !codeB) {
      setLoading(false);
      return;
    }

    const fetchComparison = async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `http://localhost:8000/api/compare?a=${encodeURIComponent(
            codeA
          )}&b=${encodeURIComponent(codeB)}`
        );
        if (res.ok) {
          const data = await res.json();
          setPair(data);
        }
      } catch (err) {
        console.error("Comparison fetch failed:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchComparison();
  }, [codeA, codeB]);

  const itemA = pair?.a;
  const itemB = pair?.b;

  const rows = [
    {
      label: "NAMASTE Term",
      valA: itemA?.namaste_term,
      valB: itemB?.namaste_term,
      bold: true,
    },
    {
      label: "NAMASTE Code",
      valA: itemA?.namaste_code,
      valB: itemB?.namaste_code,
      mono: true,
    },
    {
      label: "Medical Tradition",
      valA: itemA?.tradition,
      valB: itemB?.tradition,
    },
    {
      label: "WHO ICD-11 TM2 Code",
      valA: itemA?.icd11_code,
      valB: itemB?.icd11_code,
      mono: true,
      highlight: true,
    },
    {
      label: "ICD-11 TM2 Disorder",
      valA: itemA?.icd11_term,
      valB: itemB?.icd11_term,
      bold: true,
    },
    {
      label: "Clinical Description",
      valA: itemA?.description,
      valB: itemB?.description,
    },
    {
      label: "Confidence Score",
      valA: itemA ? `${(itemA.confidence * 100).toFixed(1)}%` : "—",
      valB: itemB ? `${(itemB.confidence * 100).toFixed(1)}%` : "—",
      mono: true,
    },
    {
      label: "Legacy ICD-10 Crosswalk",
      valA: itemA?.icd10_code || "N/A",
      valB: itemB?.icd10_code || "N/A",
      mono: true,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6 mt-4">
        {/* Top Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            to="/dashboard"
            className="text-sm font-bold text-slate-600 hover:text-slate-900"
          >
            ← Back to Search
          </Link>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-full">
            Side-by-Side Clinical Comparison
          </span>
        </div>

        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Compare Two Terminology Mappings
          </h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            Differential crosswalk view comparing ICD-11 TM2 targets, confidence scores, and legacy ICD-10 codes.
          </p>
        </div>

        {loading && !pair ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
            <p className="text-sm font-bold text-slate-500">
              Loading side-by-side comparison...
            </p>
          </div>
        ) : !itemA || !itemB ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm space-y-3">
            <p className="text-base font-bold text-slate-800">
              Select two terms from the search results to compare them side by side.
            </p>
            <Link
              to="/dashboard"
              className="inline-block bg-slate-900 text-white text-xs font-bold px-5 py-2.5 rounded-xl"
            >
              Go to Search Dashboard
            </Link>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="py-4 px-5 text-xs font-bold uppercase tracking-wider text-slate-400 w-1/5">
                      Attribute
                    </th>
                    <th className="py-4 px-5 text-base font-extrabold text-slate-900 w-2/5 border-l border-slate-200">
                      Concept A: {itemA.namaste_term}
                    </th>
                    <th className="py-4 px-5 text-base font-extrabold text-slate-900 w-2/5 border-l border-slate-200">
                      Concept B: {itemB.namaste_term}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {rows.map((row) => (
                    <tr key={row.label} className="hover:bg-slate-50/50">
                      <td className="py-3.5 px-5 text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50/40">
                        {row.label}
                      </td>
                      <td
                        className={`py-3.5 px-5 border-l border-slate-100 ${
                          row.mono ? "font-mono text-xs" : ""
                        } ${row.bold ? "font-extrabold text-slate-900" : "text-slate-700"} ${
                          row.highlight ? "text-indigo-700 font-bold" : ""
                        }`}
                      >
                        {row.valA || "—"}
                      </td>
                      <td
                        className={`py-3.5 px-5 border-l border-slate-100 ${
                          row.mono ? "font-mono text-xs" : ""
                        } ${row.bold ? "font-extrabold text-slate-900" : "text-slate-700"} ${
                          row.highlight ? "text-indigo-700 font-bold" : ""
                        }`}
                      >
                        {row.valB || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}