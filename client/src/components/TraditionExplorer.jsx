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
      <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[8px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex bg-[#EEE8D8] p-1 rounded-[6px] border border-[#C8B97A]">
          {["Ayurveda", "Siddha", "Unani"].map((trad) => (
            <button
              key={trad}
              type="button"
              onClick={() => handleTraditionChange(trad)}
              className={`px-4 py-2 rounded-[4px] text-xs font-semibold transition-all cursor-pointer ${
                selectedTradition === trad
                  ? "bg-[#2D5A3D] text-[#F2EDDF]"
                  : "text-[#1E3A2A] hover:bg-[#E8E0CC]"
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
            className="w-full px-3.5 py-2 rounded-[6px] border border-[#C8B97A] bg-[#FFFFFF] text-sm font-medium text-[#1E3A2A] placeholder:text-[#9A9080] focus:outline-none focus:border-[#1E3A2A]"
          />
        </div>

        <div className="text-xs font-semibold text-[#5A7A62]">
          {data.total.toLocaleString()} indexed concepts
        </div>
      </div>

      {/* Paginated Explorer Table */}
      <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[8px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#2D5A3D] border-b border-[#C8B97A] text-[11px] font-semibold uppercase tracking-[1.2px] text-[#F2EDDF]">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">NAMASTE Term</th>
                <th className="py-3 px-4">ICD-11 TM2 Match</th>
                <th className="py-3 px-4">Confidence</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9D0B8] text-sm">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-[#5A7A62] font-semibold"
                  >
                    Loading {selectedTradition} terminology index...
                  </td>
                </tr>
              ) : data.concepts.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-[#5A7A62] font-semibold"
                  >
                    No concepts matched your filter.
                  </td>
                </tr>
              ) : (
                data.concepts.map((item) => {
                  const pct = (item.confidence * 100).toFixed(1);
                  const badgeStyle =
                    item.confidence >= 0.85
                      ? "bg-[#2D5A3D] text-[#F2EDDF] border-[#2D5A3D]"
                      : item.confidence >= 0.65
                      ? "bg-[#E8E0CC] text-[#1E3A2A] border-[#C8B97A]"
                      : "bg-[#EEE8D8] text-[#3D3D3D] border-[#C8B97A]";

                  return (
                    <tr
                      key={`${item.namaste_code}_${item.namaste_term}`}
                      onClick={() => openDetail(item)}
                      className="hover:bg-[#EEE8D8]/70 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs font-bold text-[#3D3D3D] whitespace-nowrap">
                        {item.namaste_code}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#1E3A2A]">
                        {item.namaste_term}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-semibold text-[#F2EDDF] bg-[#2D5A3D] px-2 py-0.5 rounded-[4px]">
                            {item.code}
                          </span>
                          <span className="text-[#2C2C2C] font-medium">
                            {item.term}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-[20px] border ${badgeStyle}`}
                        >
                          {pct}% {item.verified ? "✓ Gold" : ""}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className="text-xs font-semibold text-[#2D5A3D] hover:underline">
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
        <div className="px-4 py-3 bg-[#EEE8D8] border-t border-[#C8B97A] flex items-center justify-between text-xs font-semibold">
          <span className="text-[#3D3D3D]">
            Page {data.page} of {data.total_pages}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              className="px-3 py-1.5 rounded-[4px] bg-[#FFFFFF] border border-[#C8B97A] text-[#1E3A2A] disabled:opacity-40 hover:bg-[#E8E0CC] cursor-pointer"
            >
              ← Previous
            </button>
            <button
              type="button"
              disabled={page >= data.total_pages || loading}
              onClick={() => setPage((p) => Math.min(p + 1, data.total_pages))}
              className="px-3 py-1.5 rounded-[4px] bg-[#FFFFFF] border border-[#C8B97A] text-[#1E3A2A] disabled:opacity-40 hover:bg-[#E8E0CC] cursor-pointer"
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
