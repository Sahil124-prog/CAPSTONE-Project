import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Landing from "./Landing";
import Dashboard from "./Dashboard";
import Login from "./Login";
import AdminDashboard from "./AdminDashboard";
import DetailPage from "./DetailPage";
import StatsPage from "./StatsPage";
import ReviewQueue from "./ReviewQueue";
import { Navbar } from "./components/Navbar";
import LeaderboardPage from "./LeaderboardPage";
import ComparePage from "./ComparePage";
import BatchPage from "./BatchPage";


function AppLayout() {
  const location = useLocation();
  const hideNavbar =
    ["/", "/login", "/dashboard", "/stats", "/admin", "/review"].includes(
      location.pathname
    ) || location.pathname.startsWith("/detail");

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "light";
    document.documentElement.setAttribute("data-theme", savedTheme);
  }, []);

  return (
    <>
      {!hideNavbar && <Navbar />}
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/detail/:namasteCode" element={<DetailPage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/review" element={<ReviewQueue />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/batch" element={<BatchPage />} />
        

      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}