import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { HelpModal } from "./HelpModal";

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

export function Navbar() {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("theme") || "light"
  );

  const serifStyle = { fontFamily: '"Playfair Display", Georgia, serif' };
  const sansStyle = { fontFamily: '"Inter", system-ui, -apple-system, sans-serif' };

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const navLinks = [
    { to: "/dashboard", label: "Search" },
    { to: "/batch", label: "Batch CSV" },
    { to: "/leaderboard", label: "Leaderboard" },
    { to: "/stats", label: "About" },
    { to: "/review", label: "Expert Review" },
    { to: "/admin", label: "Admin" },
  ];

  return (
    <>
      <nav
        className="sticky top-0 z-40 bg-[#F2EDDF] border-b border-[#D9D0B8] px-4 md:px-6 py-3"
        style={sansStyle}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <Link
            to="/dashboard"
            onClick={() => setMenuOpen(false)}
            className="text-[#1E3A2A] flex items-center gap-2.5 shrink-0"
          >
            <LotusIcon className="w-8 h-7 text-[#1E3A2A]" />
            <div>
              <span className="text-[22px] font-bold tracking-tight leading-none block" style={serifStyle}>
                AyuLink
              </span>
              <span className="text-[11px] italic text-[#5A7A62] hidden sm:block" style={serifStyle}>
                Bridging Ayurveda and Modern Medicine
              </span>
            </div>
          </Link>

          {/* Desktop Navigation + Quick Tour + Theme Toggle */}
          <div className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`text-[14px] pb-1 border-b-2 transition-colors ${
                    isActive
                      ? "border-[#B8893A] font-semibold text-[#1E3A2A]"
                      : "border-transparent text-[#3D3D3D] hover:text-[#1E3A2A] hover:border-[#B8893A]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}

            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-[20px] border border-[#C8B97A] bg-[#E8E0CC] hover:bg-[#DDD3B8] text-[#1E3A2A] transition-colors cursor-pointer"
            >
              ✨ Quick Tour
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-[20px] border border-[#C8B97A] bg-[#F7F3E8] hover:bg-[#EEE8D8] text-[#1E3A2A] transition-colors cursor-pointer"
            >
              {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
            </button>
          </div>

          {/* Mobile Controls (Quick Tour + Theme Toggle + Hamburger) */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-[20px] border border-[#C8B97A] bg-[#E8E0CC] text-[#1E3A2A]"
            >
              ✨ Tour
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="text-xs font-semibold px-2.5 py-1.5 rounded-[20px] border border-[#C8B97A] bg-[#F7F3E8] text-[#1E3A2A]"
            >
              {theme === "dark" ? "☀️" : "🌙"}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="p-2 rounded-[4px] text-[#1E3A2A] hover:bg-[#EEE8D8] transition-colors"
            >
              {menuOpen ? (
                <svg
                  className="w-6 h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              ) : (
                <svg
                  className="w-6 h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Collapsible Drawer */}
        {menuOpen && (
          <div className="md:hidden mt-3 pt-3 border-t border-[#D9D0B8] flex flex-col gap-1">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMenuOpen(false)}
                  className={`px-3 py-2.5 rounded-[4px] text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-[#2D5A3D] text-[#F2EDDF]"
                      : "text-[#1E3A2A] hover:bg-[#EEE8D8]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
        )}
      </nav>

      <HelpModal isOpen={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
}
