import { useState, useEffect } from "react";
import { useSearchParams, useLocation, Link } from "react-router-dom";

export default function ComparePage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const codeA = searchParams.get("a") || "";
  const codeB = searchParams.get("b") || "";

  const [pair, setPair] = useState(() => location.state?.pair || null);
  const [loading, setLoading] = useState(!location.state?.pair);

  const serifStyle = { fontFamily: '"Playfair Display", Georgia, serif' };
  const sansStyle = { fontFamily: '"Inter", system-ui, -apple-system, sans-serif' };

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
    <div className="min-h-screen bg-[#F2EDDF] text-[#1E3A2A] p-4 md:p-8" style={sansStyle}>
      <div className="max-w-5xl mx-auto space-y-6 mt-4">
        {/* Top Breadcrumb */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <Link
            to="/dashboard"
            className="text-sm font-semibold text-[#2D5A3D] hover:underline"
          >
            ← Back to Search
          </Link>
          <span className="text-[11px] font-semibold uppercase tracking-[1.5px] text-[#1E3A2A] bg-[#E8E0CC] border border-[#C8B97A] px-3 py-1 rounded-[20px]">
            Side-by-Side Clinical Comparison
          </span>
        </div>

        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#1E3A2A]" style={serifStyle}>
            Compare Two Terminology Mappings
          </h1>
          <p className="text-[15px] text-[#3D3D3D] mt-1">
            Differential crosswalk view comparing ICD-11 TM2 targets, confidence scores, and legacy ICD-10 codes.
          </p>
        </div>

        {loading && !pair ? (
          <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[8px] p-12 text-center">
            <p className="text-sm font-semibold text-[#5A7A62]">
              Loading side-by-side comparison...
            </p>
          </div>
        ) : !itemA || !itemB ? (
          <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[8px] p-12 text-center space-y-4">
            <p className="text-base font-bold text-[#1E3A2A]" style={serifStyle}>
              Select two terms from the search results to compare them side by side.
            </p>
            <Link
              to="/dashboard"
              className="inline-block bg-[#1E3A2A] hover:bg-[#2A5040] text-[#F2EDDF] text-xs font-medium px-5 py-2.5 rounded-[4px] transition-colors"
            >
              Go to Search Dashboard
            </Link>
          </div>
        ) : (
          <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[8px] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#2D5A3D] text-[#F2EDDF] border-b border-[#C8B97A]">
                    <th className="py-4 px-5 text-xs font-semibold uppercase tracking-[1.2px] w-1/5">
                      Attribute
                    </th>
                    <th className="py-4 px-5 text-base font-bold w-2/5 border-l border-[#C8B97A]/40" style={serifStyle}>
                      Concept A: {itemA.namaste_term}
                    </th>
                    <th className="py-4 px-5 text-base font-bold w-2/5 border-l border-[#C8B97A]/40" style={serifStyle}>
                      Concept B: {itemB.namaste_term}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9D0B8] text-sm">
                  {rows.map((row) => (
                    <tr key={row.label} className="hover:bg-[#EEE8D8]/60">
                      <td className="py-3.5 px-5 text-xs font-semibold uppercase tracking-[1px] text-[#5A7A62] bg-[#EEE8D8]/70">
                        {row.label}
                      </td>
                      <td
                        className={`py-3.5 px-5 border-l border-[#D9D0B8] ${
                          row.mono ? "font-mono text-xs" : ""
                        } ${row.bold ? "font-bold text-[#1E3A2A]" : "text-[#3D3D3D]"} ${
                          row.highlight ? "text-[#2D5A3D] font-bold" : ""
                        }`}
                      >
                        {row.valA || "—"}
                      </td>
                      <td
                        className={`py-3.5 px-5 border-l border-[#D9D0B8] ${
                          row.mono ? "font-mono text-xs" : ""
                        } ${row.bold ? "font-bold text-[#1E3A2A]" : "text-[#3D3D3D]"} ${
                          row.highlight ? "text-[#2D5A3D] font-bold" : ""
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
