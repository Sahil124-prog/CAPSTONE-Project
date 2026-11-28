import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

export function TraditionExplorer() {
  const [selectedTradition, setSelectedTradition] = useState("Ayurveda");
  const [page, setPage] = useState(1);
  const [filterText, setFilterText] = useState("");
  const [debouncedFilter, setDebouncedFilter] = useState("");
  const [data, setData] = useState({
    concepts: [],
    total: 0,
    total_pages: 1,
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Debounce quick filter
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setDebouncedFilter(filterText);
    }, 250);
    return () => clearTimeout(t);
  }, [filterText]);

  useEffect(() => {
    let active = true;
    const fetchConcepts = async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `http://localhost:8000/api/concepts?tradition=${encodeURIComponent(
            selectedTradition
          )}&page=${page}&limit=25&filter_text=${encodeURIComponent(
            debouncedFilter
          )}`
        );
        if (res.ok && active) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error("Failed to fetch tradition concepts:", err);
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchConcepts();
    return () => {
      active = false;
    };
  }, [selectedTradition, page, debouncedFilter]);

  const handleTraditionChange = (trad) => {
    setSelectedTradition(trad);
    setPage(1);
  };

  const openDetail = (item) => {
    const slug = encodeURIComponent(item.namaste_code || item.code);
    navigate(`/detail/${slug}`, {
      state: {
        result: {
          code: item.code,
          term: item.term,
          confidence: item.confidence,
          namaste_code: item.namaste_code,
          namaste_term: item.namaste_term,
        },
        searchedTerm: item.namaste_term,
        tradition: item.tradition,
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Tradition Selector + Quick Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200">
          {["Ayurveda", "Siddha", "Unani"].map((trad) => (
            <button
              key={trad}
              type="button"
              onClick={() => handleTraditionChange(trad)}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                selectedTradition === trad
                  ? "bg-white text-emerald-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {trad}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 flex-1 md:max-w-sm">
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder={`Filter ${selectedTradition} terms or codes...`}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="text-xs font-bold text-slate-500">
          {data.total.toLocaleString()} indexed concepts
        </div>
      </div>

      {/* Paginated Explorer Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">NAMASTE Term</th>
                <th className="py-3 px-4">ICD-11 TM2 Match</th>
                <th className="py-3 px-4">Confidence</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-slate-400 font-semibold"
                  >
                    Loading {selectedTradition} terminology index...
                  </td>
                </tr>
              ) : data.concepts.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-slate-400 font-semibold"
                  >
                    No concepts matched your filter.
                  </td>
                </tr>
              ) : (
                data.concepts.map((item) => {
                  const pct = (item.confidence * 100).toFixed(1);
                  const badgeStyle =
                    item.confidence >= 0.85
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : item.confidence >= 0.65
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-slate-100 text-slate-600 border-slate-200";

                  return (
                    <tr
                      key={`${item.namaste_code}_${item.namaste_term}`}
                      onClick={() => openDetail(item)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs font-bold text-slate-600 whitespace-nowrap">
                        {item.namaste_code}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {item.namaste_term}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                            {item.code}
                          </span>
                          <span className="text-slate-700 font-medium">
                            {item.term}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${badgeStyle}`}
                        >
                          {pct}% {item.verified ? "✓ Gold" : ""}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className="text-xs font-bold text-indigo-600 hover:underline">
                          Details →
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs font-bold">
          <span className="text-slate-500">
            Page {data.page} of {data.total_pages}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 disabled:opacity-40 hover:bg-slate-100"
            >
              ← Previous
            </button>
            <button
              type="button"
              disabled={page >= data.total_pages || loading}
              onClick={() => setPage((p) => Math.min(p + 1, data.total_pages))}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 disabled:opacity-40 hover:bg-slate-100"
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}