import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function LeaderboardPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const serifStyle = { fontFamily: '"Playfair Display", Georgia, serif' };
  const sansStyle = { fontFamily: '"Inter", system-ui, -apple-system, sans-serif' };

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
        return "bg-[#E8E0CC] text-[#1E3A2A] border-[#C8B97A]";
      case "siddha":
        return "bg-[#EEE8D8] text-[#2D5A3D] border-[#C8B97A]";
      case "unani":
        return "bg-[#F7F3E8] text-[#B8893A] border-[#C8B97A]";
      default:
        return "bg-[#E8E0CC] text-[#1E3A2A] border-[#C8B97A]";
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
    <div className="min-h-screen bg-[#F2EDDF] text-[#1E3A2A] p-4 md:p-8" style={sansStyle}>
      <div className="max-w-5xl mx-auto space-y-6 mt-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-block text-[11px] font-semibold uppercase tracking-[1.5px] text-[#1E3A2A] bg-[#E8E0CC] border border-[#C8B97A] px-3 py-0.5 rounded-[20px] mb-2">
              Community Curation Priority
            </span>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-[#1E3A2A]" style={serifStyle}>
              Unmapped Terms Leaderboard
            </h1>
            <p className="text-[15px] text-[#3D3D3D] mt-1">
              Top 20 most-searched NAMASTE clinical terms awaiting expert Gold Set verification.
            </p>
          </div>

          <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[6px] px-4 py-2.5 text-xs font-semibold text-[#3D3D3D]">
            Showing Top <span className="text-[#1E3A2A] font-bold">{items.length}</span>{" "}
            Unverified Terms
          </div>
        </div>

        {/* Leaderboard Table */}
        <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[8px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#2D5A3D] border-b border-[#C8B97A] text-[11px] font-semibold uppercase tracking-[1.2px] text-[#F2EDDF]">
                  <th className="py-3.5 px-4 w-16">Rank</th>
                  <th className="py-3.5 px-4">NAMASTE Term</th>
                  <th className="py-3.5 px-4">Tradition</th>
                  <th className="py-3.5 px-4">Times Searched</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Contribution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9D0B8] text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center text-[#5A7A62] font-semibold"
                    >
                      Loading community priority leaderboard...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center text-[#3D3D3D] font-semibold"
                    >
                      All searched terms have been mapped and verified! 🎉
                    </td>
                  </tr>
                ) : (
                  items.map((item) => {
                    const rankBadge =
                      item.rank === 1
                        ? "bg-[#B8893A] text-[#F2EDDF] border-[#B8893A]"
                        : item.rank === 2
                        ? "bg-[#2D5A3D] text-[#F2EDDF] border-[#2D5A3D]"
                        : item.rank === 3
                        ? "bg-[#1E3A2A] text-[#F2EDDF] border-[#1E3A2A]"
                        : "bg-[#E8E0CC] text-[#1E3A2A] border-[#C8B97A]";

                    return (
                      <tr
                        key={`${item.rank}_${item.term}`}
                        className="hover:bg-[#EEE8D8]/70 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center justify-center w-7 h-7 rounded-full border text-xs font-bold ${rankBadge}`}
                          >
                            #{item.rank}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-bold text-[#1E3A2A] capitalize">
                            {item.term}
                          </div>
                          {item.suggested_code && (
                            <div className="text-[11px] text-[#6B6B6B] font-mono">
                              Top candidate: {item.suggested_code} (
                              {(item.avg_confidence * 100).toFixed(0)}%)
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`text-xs font-semibold px-2.5 py-0.5 rounded-[20px] border ${getTraditionBadge(
                              item.tradition
                            )}`}
                          >
                            {item.tradition}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-mono text-sm font-bold text-[#2D5A3D]">
                            {item.times_searched}×
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A2A] bg-[#E8E0CC] border border-[#C8B97A] px-2.5 py-1 rounded-[20px]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#B8893A]" />
                            {item.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleHelpMap(item)}
                            className="text-xs font-medium text-[#F2EDDF] bg-[#1E3A2A] hover:bg-[#2A5040] px-3.5 py-2 rounded-[4px] transition-colors cursor-pointer"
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
