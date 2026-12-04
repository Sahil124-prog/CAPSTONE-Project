import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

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

export default function AdminDashboard() {
  const [reviews, setReviews] = useState([]);
  const [priorityQueue, setPriorityQueue] = useState([]);
  const [stats, setStats] = useState({
    total_namaste_terms: 0,
    confirmed_mappings: 0,
    coverage_pct: "0.0",
    total_queries: 0,
  });
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("6m");
  const [lastUpdated] = useState(() =>
    new Date().toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  );
  const navigate = useNavigate();

  const serifStyle = { fontFamily: '"Playfair Display", Georgia, serif' };
  const sansStyle = { fontFamily: '"Inter", system-ui, -apple-system, sans-serif' };

  useEffect(() => {
    const role = localStorage.getItem("ayulink_active_role");
    if (role?.toLowerCase() !== "admin") {
      navigate("/dashboard");
      return;
    }

    const fetchData = async () => {
      try {
        const [revRes, prioRes, statsRes] = await Promise.all([
          fetch("http://127.0.0.1:8000/api/reviews").catch(() => null),
          fetch("http://127.0.0.1:8000/api/priority/unreviewed").catch(
            () => null
          ),
          fetch("http://localhost:5002/api/audit/stats").catch(() => null),
        ]);

        const revData = revRes ? await revRes.json() : { reviews: [] };
        const prioData = prioRes ? await prioRes.json() : { unreviewed: [] };
        const statsData = statsRes ? await statsRes.json() : null;

        setReviews(revData.reviews || []);
        setPriorityQueue(prioData.unreviewed || []);
        if (statsData && !statsData.error) {
          setStats(statsData);
        }
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("ayulink_active_role");
    localStorage.removeItem("ayulink_active_name");
    navigate("/");
  };

  const handleExportCSV = () => {
    const headers = [
      "NAMASTE Term",
      "Target ICD-11",
      "Tradition",
      "Model Confidence",
      "Expert Status",
    ];
    const csvData = reviews.map((r) =>
      [
        `"${r.namaste_term}"`,
        `"${r.icd11_code}"`,
        `"${r.tradition}"`,
        `${(r.confidence_score * 100).toFixed(1)}%`,
        `"${r.status}"`,
      ].join(",")
    );

    const csvContent = [headers.join(","), ...csvData].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "ayulink_gold_set.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Recharts Data Prep (preserving dynamic state bindings)
  const approvedCount = reviews.filter((r) => r.status === "APPROVED").length;
  const rejectedCount = reviews.filter((r) => r.status === "REJECTED").length;
  const highConfCount = reviews.filter((r) => (r.confidence_score || 0) >= 0.8).length;
  const medConfCount = reviews.filter(
    (r) => (r.confidence_score || 0) >= 0.6 && (r.confidence_score || 0) < 0.8
  ).length;
  const lowConfCount = reviews.filter((r) => (r.confidence_score || 0) < 0.6).length;

  const traditionCounts = ["Ayurveda", "Siddha", "Unani"].map((trad) => {
    const matching = reviews.filter(
      (r) => (r.tradition || "").toLowerCase() === trad.toLowerCase()
    );
    return {
      name: trad,
      total: matching.length,
      highConfidence: matching.filter((r) => (r.confidence_score || 0) >= 0.8).length,
    };
  });

  const barChartData =
    reviews.length > 0
      ? traditionCounts
      : [
          { name: "Ayurveda", total: stats.confirmed_mappings || 0, highConfidence: approvedCount },
          { name: "Siddha", total: 0, highConfidence: 0 },
          { name: "Unani", total: 0, highConfidence: 0 },
        ];

  const hasReviewConfidence = reviews.length > 0;
  const donutData = hasReviewConfidence
    ? [
        { name: "High", value: highConfCount || 0 },
        { name: "Medium", value: medConfCount || 0 },
        { name: "Low", value: lowConfCount || 0 },
      ]
    : [
        { name: "High", value: stats.confirmed_mappings || 0 },
        { name: "Medium", value: approvedCount || 0 },
        {
          name: "Low",
          value: Math.max(
            (stats.total_namaste_terms || 1) - (stats.confirmed_mappings || 0),
            0
          ),
        },
      ];
  const DONUT_COLORS = ["#B8893A", "#7BAF86", "#C0392B"];

  const highConfPct =
    reviews.length > 0
      ? ((highConfCount / reviews.length) * 100).toFixed(0)
      : stats.coverage_pct;

  const displayedPriority = priorityQueue.slice(0, 10);

  return (
    <div
      className="min-h-screen bg-[#1A3025] text-[#F2EDDF] flex"
      style={sansStyle}
    >
      {/* Left Dark Sidebar */}
      <aside className="hidden md:flex w-[240px] shrink-0 bg-[#152A1E] border-r border-[#2A4A35] flex-col justify-between relative overflow-hidden">
        <div className="p-5 space-y-8 relative z-10">
          {/* Logo */}
          <Link to="/" className="block space-y-1">
            <div className="flex items-center gap-2.5 text-[#F2EDDF]">
              <LotusIcon className="w-7 h-6 text-[#B8893A]" />
              <span className="text-[22px] font-bold tracking-tight" style={serifStyle}>
                Ayulink
              </span>
            </div>
            <p className="text-[11px] italic text-[#A8C5A8]" style={serifStyle}>
              Bridging Ayurveda and Modern Science
            </p>
          </Link>

          {/* Nav Items */}
          <nav className="space-y-1 text-[14px]">
            <Link
              to="/admin"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-[4px] bg-[#2D5A3D] border-l-4 border-[#B8893A] text-[#F2EDDF] font-semibold"
            >
              <svg className="w-4 h-4 text-[#B8893A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Analytics
            </Link>

            <Link
              to="/dashboard"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-[4px] text-[#A8C5A8] hover:bg-[#2D5A3D]/50 hover:text-[#F2EDDF] transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h7" />
              </svg>
              Mappings
            </Link>

            <Link
              to="/dashboard"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-[4px] text-[#A8C5A8] hover:bg-[#2D5A3D]/50 hover:text-[#F2EDDF] transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              Search
            </Link>

            <button
              type="button"
              onClick={handleExportCSV}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[4px] text-[#A8C5A8] hover:bg-[#2D5A3D]/50 hover:text-[#F2EDDF] transition-colors cursor-pointer text-left"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Reports
            </button>

            <Link
              to="/review"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-[4px] text-[#A8C5A8] hover:bg-[#2D5A3D]/50 hover:text-[#F2EDDF] transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Settings
            </Link>

            <Link
              to="/stats"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-[4px] text-[#A8C5A8] hover:bg-[#2D5A3D]/50 hover:text-[#F2EDDF] transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Help
            </Link>
          </nav>
        </div>

        {/* Bottom Botanical + Motto + Logout */}
        <div className="p-5 space-y-4 relative z-10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-[4px] border border-[#2A4A35] text-[13px] text-[#A8C5A8] hover:text-[#F2EDDF] hover:bg-[#2D5A3D]/60 transition-colors cursor-pointer text-left"
          >
            Logout →
          </button>
          <p className="text-[12px] italic text-[#F2EDDF] opacity-80" style={serifStyle}>
            Ancient Wisdom. Modern Insight.
          </p>
        </div>

        {/* Faint Gold Botanical Leaf at bottom left */}
        <svg
          className="pointer-events-none select-none absolute bottom-10 -left-4 w-36 h-36 text-[#B8893A] opacity-[0.12]"
          viewBox="0 0 120 120"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path d="M15 105C30 62 58 35 102 18C90 62 60 92 15 105Z" fill="currentColor" />
        </svg>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="px-6 md:px-8 pt-6 pb-4 flex flex-wrap items-center justify-between gap-4 border-b border-[#2A4A35]">
          <div>
            <h1 className="text-[26px] md:text-[28px] font-bold text-[#F2EDDF]" style={serifStyle}>
              Clinical Analytics Dashboard
            </h1>
            <p className="text-[14px] italic text-[#A8C5A8]" style={serifStyle}>
              Ayurvedic–ICD-11 Mapping Insights
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 text-[13px] text-[#F2EDDF]">
              <svg className="w-4 h-4 text-[#B8893A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>Last Updated: {lastUpdated}</span>
            </div>

            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="bg-[#2D5A3D] border border-[#C8B97A]/50 text-[#F2EDDF] text-[13px] font-medium px-3 py-1.5 rounded-[4px] focus:outline-none cursor-pointer"
            >
              <option value="6m">Last 6 Months</option>
              <option value="30d">Last 30 Days</option>
              <option value="all">All Time</option>
            </select>

            <button
              type="button"
              onClick={handleLogout}
              className="md:hidden px-3 py-1.5 rounded-[4px] bg-[#2D5A3D] text-[#F2EDDF] text-[13px]"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 px-6 md:px-8 py-6 space-y-6">
          {/* Stats Row (4 cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#2D5A3D] rounded-[8px] px-[24px] py-[20px] flex items-center justify-between gap-4">
              <svg className="w-8 h-8 text-[#B8893A] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
              </svg>
              <div className="text-right">
                <div className="text-[13px] text-[#A8C5A8]">Total Mappings</div>
                <div className="text-[32px] font-bold text-[#F2EDDF] leading-tight" style={serifStyle}>
                  {stats.total_queries}
                </div>
              </div>
            </div>

            <div className="bg-[#2D5A3D] rounded-[8px] px-[24px] py-[20px] flex items-center justify-between gap-4">
              <svg className="w-8 h-8 text-[#B8893A] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="text-right">
                <div className="text-[13px] text-[#A8C5A8]">Expert Reviewed</div>
                <div className="text-[32px] font-bold text-[#F2EDDF] leading-tight" style={serifStyle}>
                  {approvedCount}
                </div>
              </div>
            </div>

            <div className="bg-[#2D5A3D] rounded-[8px] px-[24px] py-[20px] flex items-center justify-between gap-4">
              <svg className="w-8 h-8 text-[#B8893A] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
              <div className="text-right">
                <div className="text-[13px] text-[#A8C5A8]">High Confidence</div>
                <div className="text-[32px] font-bold text-[#F2EDDF] leading-tight" style={serifStyle}>
                  {stats.coverage_pct}%
                </div>
              </div>
            </div>

            <div className="bg-[#2D5A3D] rounded-[8px] px-[24px] py-[20px] flex items-center justify-between gap-4">
              <svg className="w-8 h-8 text-[#B8893A] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 21c0-7 4-13 14-16-2 9-7 13-14 16z" />
              </svg>
              <div className="text-right">
                <div className="text-[13px] text-[#A8C5A8]">Traditions Covered</div>
                <div className="text-[32px] font-bold text-[#F2EDDF] leading-tight" style={serifStyle}>
                  3
                </div>
              </div>
            </div>
          </div>

          {/* Main Charts Row (65% left, 35% right) */}
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Left (65%): Horizontal Bar Chart */}
            <section className="w-full lg:w-[65%] bg-[#2D5A3D] rounded-[8px] p-[20px] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-[16px] font-bold text-[#F2EDDF]">
                  Mapping Distribution by Tradition
                </h3>
                <div className="flex items-center gap-4 text-[12px] text-[#F2EDDF]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B8893A]" />
                    Total
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#7BAF86]" />
                    High Confidence
                  </span>
                </div>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={barChartData}
                    layout="vertical"
                    margin={{ top: 10, right: 24, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#2A4A35" />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: "#A8C5A8", fontSize: 12 }} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#F2EDDF", fontWeight: 600, fontSize: 13 }}
                      width={80}
                    />
                    <Tooltip
                      cursor={{ fill: "#1A3025" }}
                      contentStyle={{
                        backgroundColor: "#152A1E",
                        border: "1px solid #C8B97A",
                        borderRadius: "6px",
                        color: "#F2EDDF",
                      }}
                    />
                    <Bar dataKey="total" name="Total" fill="#B8893A" radius={[0, 4, 4, 0]} barSize={16} />
                    <Bar dataKey="highConfidence" name="High Confidence" fill="#7BAF86" radius={[0, 4, 4, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Right (35%): Donut Chart */}
            <section className="w-full lg:w-[35%] bg-[#2D5A3D] rounded-[8px] p-[20px] space-y-4">
              <h3 className="text-[16px] font-bold text-[#F2EDDF]">
                Confidence Score Distribution
              </h3>

              <div className="flex items-center gap-4">
                <div className="h-56 flex-1 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donutData}
                        innerRadius={56}
                        outerRadius={78}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {donutData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={DONUT_COLORS[index % DONUT_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#152A1E",
                          border: "1px solid #C8B97A",
                          borderRadius: "6px",
                          color: "#F2EDDF",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[22px] font-bold text-[#F2EDDF]" style={serifStyle}>
                      {highConfPct}%
                    </span>
                    <span className="text-[11px] text-[#A8C5A8]">High Confidence</span>
                  </div>
                </div>

                <div className="space-y-2.5 text-[12px] shrink-0">
                  {donutData.map((item, idx) => (
                    <div key={item.name} className="flex items-center gap-2 text-[#F2EDDF]">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: DONUT_COLORS[idx] }}
                      />
                      <span className="text-[#A8C5A8]">{item.name}:</span>
                      <span className="font-semibold">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Bottom Table 1: Top 10 Most-Searched Terms */}
          <section className="bg-[#2D5A3D] rounded-[8px] p-[20px] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <svg className="w-5 h-5 text-[#B8893A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
                <h3 className="text-[16px] font-bold text-[#F2EDDF]">
                  Top 10 Most-Searched Terms
                </h3>
              </div>

              <button
                type="button"
                onClick={handleExportCSV}
                className="text-[12px] font-semibold bg-[#1A3025] hover:bg-[#152A1E] text-[#F2EDDF] border border-[#C8B97A]/50 px-3.5 py-1.5 rounded-[4px] transition-colors cursor-pointer"
              >
                Export to CSV ↓
              </button>
            </div>

            {loading ? (
              <div className="py-10 text-center text-[#A8C5A8] text-[14px]">
                Loading queue...
              </div>
            ) : displayedPriority.length === 0 ? (
              <div className="py-10 text-center text-[#A8C5A8] text-[14px]">
                No pending terms in the queue. All caught up!
              </div>
            ) : (
              <div className="overflow-x-auto rounded-[6px] border border-[#2A4A35]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#1A3025] text-[#A8C5A8] text-[13px] uppercase tracking-wider">
                      <th className="py-3 px-4">#</th>
                      <th className="py-3 px-4">Term</th>
                      <th className="py-3 px-4">Tradition</th>
                      <th className="py-3 px-4">ICD-11 Code</th>
                      <th className="py-3 px-4">Searches</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="text-[14px]">
                    {displayedPriority.map((item, idx) => (
                      <tr
                        key={idx}
                        className={idx % 2 === 0 ? "bg-[#2D5A3D]" : "bg-[#334F3E]"}
                      >
                        <td className="py-3 px-4 font-mono text-[#A8C5A8]">#{idx + 1}</td>
                        <td className="py-3 px-4 font-semibold text-[#F2EDDF] capitalize">{item.term}</td>
                        <td className="py-3 px-4 text-[#A8C5A8]">{item.tradition || "Ayurveda"}</td>
                        <td className="py-3 px-4 font-mono text-[#F2EDDF]">{item.suggested_code || "Pending"}</td>
                        <td className="py-3 px-4 font-mono text-[#F2EDDF]">{item.query_count}</td>
                        <td className="py-3 px-4 text-right">
                          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#F2EDDF] bg-[#B8893A]/25 border border-[#B8893A] px-2.5 py-0.5 rounded-full">
                            Pending
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Bottom Table 2: Recent Expert Feedback (Gold Set) */}
          <section className="bg-[#2D5A3D] rounded-[8px] p-[20px] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-[#F2EDDF]">
                Recent Expert Feedback ({rejectedCount} filtered · {approvedCount} approved)
              </h3>
            </div>

            {loading ? (
              <div className="py-10 text-center text-[#A8C5A8] text-[14px]">
                Loading dataset...
              </div>
            ) : reviews.length === 0 ? (
              <div className="py-10 text-center text-[#A8C5A8] text-[14px]">
                No reviews have been submitted yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-[6px] border border-[#2A4A35]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#1A3025] text-[#A8C5A8] text-[13px] uppercase tracking-wider">
                      <th className="py-3 px-4">NAMASTE Term</th>
                      <th className="py-3 px-4">Target ICD-11</th>
                      <th className="py-3 px-4">Confidence</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="text-[14px]">
                    {reviews.map((r, idx) => (
                      <tr
                        key={r.id}
                        className={idx % 2 === 0 ? "bg-[#2D5A3D]" : "bg-[#334F3E]"}
                      >
                        <td className="py-3 px-4 font-semibold text-[#F2EDDF]">{r.namaste_term}</td>
                        <td className="py-3 px-4">
                          <div className="font-mono font-bold text-[#F2EDDF]">{r.icd11_code}</div>
                          <div className="text-[12px] text-[#A8C5A8] truncate max-w-[260px]">{r.icd11_term}</div>
                        </td>
                        <td className="py-3 px-4 font-mono text-[#F2EDDF]">
                          {(r.confidence_score * 100).toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span
                            className={`inline-flex items-center gap-1 text-[12px] font-semibold px-2.5 py-0.5 rounded-full border ${
                              r.status === "APPROVED"
                                ? "bg-[#7BAF86]/20 text-[#F2EDDF] border-[#7BAF86]"
                                : "bg-[#B8893A]/20 text-[#F2EDDF] border-[#B8893A]"
                            }`}
                          >
                            {r.status === "APPROVED" ? "✓ Mapped" : r.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>

        {/* Dark Footer */}
        <footer className="bg-[#152A1E] border-t border-[#2A4A35] px-6 md:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#F2EDDF]">
          <div className="flex items-center gap-2.5">
            <LotusIcon className="w-6 h-5 text-[#B8893A]" />
            <span className="font-bold" style={serifStyle}>Ayulink</span>
            <span className="text-[#A8C5A8]">&bull; Bridging Ayurveda and Modern Medicine</span>
          </div>

          <div className="flex items-center gap-4 text-[#A8C5A8]">
            <Link to="/stats" className="hover:text-[#F2EDDF]">About</Link>
            <span>|</span>
            <Link to="/stats" className="hover:text-[#F2EDDF]">Privacy Policy</Link>
            <span>|</span>
            <Link to="/login" className="hover:text-[#F2EDDF]">Contact Us</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
