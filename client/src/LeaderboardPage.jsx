import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function LeaderboardPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      try {
        const res = await fetch(
          "http://localhost:8000/api/priority/leaderboard?limit=20"
        );
        if (res.ok) {
          const data = await res.json();
          setItems(data.leaderboard || []);
        }
      } catch (err) {
        console.error("Failed to fetch leaderboard:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, []);

  const getTraditionBadge = (trad) => {
    switch (trad?.toLowerCase()) {
      case "ayurveda":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "siddha":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "unani":
        return "bg-orange-50 text-orange-700 border-orange-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  const handleHelpMap = (item) => {
    navigate("/review", {
      state: {
        prefillCode: "PRIORITY",
        prefillTerm: item.term,
        suggestedTm2: item.suggested_code,
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6 mt-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full mb-2">
              Community Curation Priority
            </span>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">
              Unmapped Terms Leaderboard
            </h1>
            <p className="text-sm text-slate-500 font-medium mt-1">
              Top 20 most-searched NAMASTE clinical terms awaiting expert Gold Set verification.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 shadow-sm">
            Showing Top <span className="text-slate-900">{items.length}</span>{" "}
            Unverified Terms
          </div>
        </div>

        {/* Leaderboard Table */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4 w-16">Rank</th>
                  <th className="py-3.5 px-4">NAMASTE Term</th>
                  <th className="py-3.5 px-4">Tradition</th>
                  <th className="py-3.5 px-4">Times Searched</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Contribution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center text-slate-400 font-semibold"
                    >
                      Loading community priority leaderboard...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center text-slate-500 font-semibold"
                    >
                      All searched terms have been mapped and verified! 🎉
                    </td>
                  </tr>
                ) : (
                  items.map((item) => {
                    const rankBadge =
                      item.rank === 1
                        ? "bg-amber-100 text-amber-800 border-amber-300"
                        : item.rank === 2
                        ? "bg-slate-200 text-slate-800 border-slate-300"
                        : item.rank === 3
                        ? "bg-orange-100 text-orange-800 border-orange-300"
                        : "bg-slate-50 text-slate-600 border-slate-200";

                    return (
                      <tr
                        key={`${item.rank}_${item.term}`}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center justify-center w-7 h-7 rounded-full border text-xs font-extrabold ${rankBadge}`}
                          >
                            #{item.rank}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-extrabold text-slate-900 capitalize">
                            {item.term}
                          </div>
                          {item.suggested_code && (
                            <div className="text-[11px] text-slate-400 font-mono">
                              Top candidate: {item.suggested_code} (
                              {(item.avg_confidence * 100).toFixed(0)}%)
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getTraditionBadge(
                              item.tradition
                            )}`}
                          >
                            {item.tradition}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-mono text-sm font-extrabold text-indigo-700">
                            {item.times_searched}×
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            {item.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleHelpMap(item)}
                            className="text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 px-3.5 py-2 rounded-xl transition-colors shadow-sm"
                          >
                            Help map this term →
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}