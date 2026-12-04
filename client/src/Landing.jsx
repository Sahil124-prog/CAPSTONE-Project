import { Link, useNavigate } from "react-router-dom";

function LotusIcon({ className = "w-7 h-7" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 40 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Center petal */}
      <path
        d="M20 4C17.2 9.5 16.5 15.8 20 23C23.5 15.8 22.8 9.5 20 4Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Inner left petal */}
      <path
        d="M19.5 23C14.2 19.2 11.2 13.8 11.5 7.5C15.5 9.8 18.2 15.2 19.5 23Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Inner right petal */}
      <path
        d="M20.5 23C25.8 19.2 28.8 13.8 28.5 7.5C24.5 9.8 21.8 15.2 20.5 23Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Outer left leaf/petal */}
      <path
        d="M18.8 23.5C12.2 22.8 6.8 19.2 4.5 13.5C10.2 13.8 15.2 17.5 18.8 23.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Outer right leaf/petal */}
      <path
        d="M21.2 23.5C27.8 22.8 33.2 19.2 35.5 13.5C29.8 13.8 24.8 17.5 21.2 23.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Subtle base arc */}
      <path
        d="M9 26.5C14 25 26 25 31 26.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const serifStyle = { fontFamily: '"Playfair Display", Georgia, serif' };
  const sansStyle = { fontFamily: '"Inter", system-ui, -apple-system, sans-serif' };

  return (
    <div
      className="min-h-screen bg-[#F2EDDF] text-[#1E3A2A] flex flex-col"
      style={sansStyle}
    >
      {/* Navigation Bar */}
      <header className="w-full bg-[#F2EDDF] border-b border-[#D9D0B8]">
        <nav className="max-w-[1140px] mx-auto px-6 md:px-10 h-20 flex items-center justify-between gap-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-[#1E3A2A] shrink-0"
          >
            <LotusIcon className="w-8 h-7 text-[#1E3A2A]" />
            <span
              className="text-[26px] font-semibold tracking-tight leading-none"
              style={serifStyle}
            >
              AyuLink
            </span>
          </Link>

          <div className="flex items-center gap-6 lg:gap-9">
            <div className="hidden md:flex items-center gap-7 lg:gap-9 text-[14px] font-normal text-[#1E3A2A]">
              <Link
                to="/dashboard"
                className="pb-1 border-b-2 border-[#B8893A] text-[#1E3A2A] transition-colors"
              >
                Research
              </Link>
              <Link
                to="/stats"
                className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors"
              >
                Knowledge Base
              </Link>
              <a
                href="#how-it-works"
                className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors"
              >
                About
              </a>
              <Link
                to="/review"
                className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors"
              >
                For Researchers
              </Link>
              <Link
                to="/login"
                className="pb-1 border-b-2 border-transparent hover:border-[#B8893A] transition-colors"
              >
                Contact
              </Link>
            </div>

            <div className="flex items-center pl-5 border-l border-[#D9D0B8] h-7">
              <Link
                to="/dashboard"
                aria-label="Search AyuLink"
                className="text-[#1E3A2A] hover:text-[#B8893A] transition-colors p-1"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.75"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                  />
                </svg>
              </Link>
            </div>
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full">
        {/* Hero Section */}
        <section className="max-w-[1140px] mx-auto px-6 md:px-10 pt-10 md:pt-14 pb-8 md:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-4">
            {/* Left 55% (7 cols on 12-col grid) */}
            <div className="lg:col-span-7 text-left space-y-6">
              <h1
                className="text-[46px] sm:text-[58px] lg:text-[66px] font-bold text-[#1E3A2A] leading-[1.06] tracking-[-0.015em]"
                style={serifStyle}
              >
                Where Ancient
                <br />
                Wisdom Meets
                <br />
                Modern Medicine
              </h1>

              <p className="text-[15px] text-[#3D3D3D] leading-[1.7] max-w-[460px]">
                Explore, research and validate the timeless knowledge of
                Ayurveda with the power of modern science.
              </p>

              <div>
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="bg-[#1E3A2A] hover:bg-[#2A5040] text-[#F2EDDF] text-[15px] tracking-[0.5px] px-[32px] py-[14px] rounded-[4px] transition-colors duration-200 cursor-pointer"
                >
                  Get Started →
                </button>
              </div>

              <div className="pt-2 space-y-5">
                <div className="w-24 h-[1.5px] bg-[#B8893A]" />
                <p className="text-[12px] font-medium uppercase tracking-[3px] text-[#1E3A2A]">
                  Tradition &bull; Evidence &bull; Better Health
                </p>
              </div>
            </div>

            {/* Right 45% (5 cols on 12-col grid) */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <img
                src="/ashwagandha-botanical.jpg"
                alt="Botanical engraving of Ashwagandha plant"
                className="w-full max-w-[440px] lg:max-w-none lg:w-[112%] h-auto object-contain mix-blend-multiply select-none pointer-events-none"
              />
            </div>
          </div>
        </section>

        {/* Stats Strip */}
        <section className="max-w-[1140px] mx-auto px-6 md:px-10 py-4">
          <div className="border border-[#C8B97A] bg-[#F2EDDF] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#C8B97A]">
            <div className="py-6 px-6 text-center">
              <div
                className="text-[32px] md:text-[36px] font-bold text-[#B8893A] leading-tight"
                style={serifStyle}
              >
                12,000+
              </div>
              <div className="text-[15px] font-medium text-[#1E3A2A] mt-1">
                Ayurvedic terms mapped
              </div>
            </div>

            <div className="py-6 px-6 text-center">
              <div
                className="text-[30px] md:text-[34px] font-bold text-[#B8893A] leading-tight"
                style={serifStyle}
              >
                WHO ICD-11
              </div>
              <div className="text-[15px] font-medium text-[#1E3A2A] mt-1">
                compliant
              </div>
            </div>

            <div className="py-6 px-6 text-center">
              <div
                className="text-[30px] md:text-[34px] font-bold text-[#B8893A] leading-tight"
                style={serifStyle}
              >
                Expert-validated
              </div>
              <div className="text-[15px] font-medium text-[#1E3A2A] mt-1">
                confidence scores
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section
          id="how-it-works"
          className="max-w-[1140px] mx-auto px-6 md:px-10 pt-14 md:pt-16 pb-16 md:pb-20"
        >
          <div className="flex items-center gap-6 mb-10">
            <h2
              className="text-[32px] md:text-[36px] font-bold text-[#1E3A2A] shrink-0 leading-none"
              style={serifStyle}
            >
              How It Works
            </h2>
            <div className="flex-1 h-[1px] bg-[#C8B97A]" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#D9D0B8]">
            {/* Step 1 */}
            <div className="pb-8 md:pb-0 md:pr-8 space-y-3.5">
              <div
                className="w-9 h-9 rounded-full bg-[#1E3A2A] text-[#F2EDDF] flex items-center justify-center text-[17px] font-semibold"
                style={serifStyle}
              >
                1
              </div>
              <h3
                className="text-[20px] font-bold text-[#1E3A2A] pt-1"
                style={serifStyle}
              >
                Search with Confidence
              </h3>
              <p className="text-[15px] text-[#3D3D3D] leading-[1.7]">
                Look up Ayurvedic terms, symptoms or treatments. Our platform
                maps traditional concepts to modern medical terminology,
                including ICD-11 codes and clinical context.
              </p>
            </div>

            {/* Step 2 */}
            <div className="py-8 md:py-0 md:px-8 space-y-3.5">
              <div
                className="w-9 h-9 rounded-full bg-[#1E3A2A] text-[#F2EDDF] flex items-center justify-center text-[17px] font-semibold"
                style={serifStyle}
              >
                2
              </div>
              <h3
                className="text-[20px] font-bold text-[#1E3A2A] pt-1"
                style={serifStyle}
              >
                Explore Evidence
              </h3>
              <p className="text-[15px] text-[#3D3D3D] leading-[1.7]">
                Get curated research, expert-validated confidence scores and
                references from trusted sources — bridging ancient knowledge
                with modern scientific evidence.
              </p>
            </div>

            {/* Step 3 */}
            <div className="pt-8 md:pt-0 md:pl-8 space-y-3.5">
              <div
                className="w-9 h-9 rounded-full bg-[#1E3A2A] text-[#F2EDDF] flex items-center justify-center text-[17px] font-semibold"
                style={serifStyle}
              >
                3
              </div>
              <h3
                className="text-[20px] font-bold text-[#1E3A2A] pt-1"
                style={serifStyle}
              >
                Advance Healthcare
              </h3>
              <p className="text-[15px] text-[#3D3D3D] leading-[1.7]">
                Use these insights to support research, improve decision-making
                and promote integrative, evidence-based care.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer
        id="contact"
        className="w-full bg-[#F2EDDF] border-t border-[#D9D0B8]"
      >
        <div className="max-w-[1140px] mx-auto px-6 md:px-10 py-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-8 border-b border-[#D9D0B8]">
            {/* Left: Logo + Italic Tagline */}
            <div className="space-y-2 md:pr-8 md:border-r md:border-[#D9D0B8]">
              <Link
                to="/"
                className="inline-flex items-center gap-2.5 text-[#1E3A2A]"
              >
                <LotusIcon className="w-7 h-6 text-[#1E3A2A]" />
                <span
                  className="text-[24px] font-semibold tracking-tight leading-none"
                  style={serifStyle}
                >
                  AyuLink
                </span>
              </Link>
              <p
                className="text-[13px] italic text-[#3D3D3D]"
                style={serifStyle}
              >
                Bridging Ayurveda and Modern Science
              </p>
            </div>

            {/* Center: Footer Nav Links */}
            <div className="flex flex-wrap items-center gap-7 text-[14px] text-[#1E3A2A]">
              <Link
                to="/dashboard"
                className="hover:text-[#B8893A] transition-colors"
              >
                Research
              </Link>
              <Link
                to="/stats"
                className="hover:text-[#B8893A] transition-colors"
              >
                Knowledge Base
              </Link>
              <a
                href="#how-it-works"
                className="hover:text-[#B8893A] transition-colors"
              >
                About
              </a>
              <Link
                to="/login"
                className="hover:text-[#B8893A] transition-colors"
              >
                Contact
              </Link>
            </div>

            {/* Right: GitHub, LinkedIn, YouTube icon links */}
            <div className="flex items-center gap-5 text-[#1E3A2A]">
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub"
                className="hover:text-[#B8893A] transition-colors"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                  />
                </svg>
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="hover:text-[#B8893A] transition-colors"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="hover:text-[#B8893A] transition-colors"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#3D3D3D]">
            <span>&copy; 2026 AyuLink. All rights reserved.</span>
            <span className="italic" style={serifStyle}>
              A healthier tomorrow, rooted in wisdom.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
