import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

function LotusIcon({ className = "w-8 h-7" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 40 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M20 4C17.2 9.5 16.5 15.8 20 23C23.5 15.8 22.8 9.5 20 4Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M19.5 23C14.2 19.2 11.2 13.8 11.5 7.5C15.5 9.8 18.2 15.2 19.5 23Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M20.5 23C25.8 19.2 28.8 13.8 28.5 7.5C24.5 9.8 21.8 15.2 20.5 23Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M18.8 23.5C12.2 22.8 6.8 19.2 4.5 13.5C10.2 13.8 15.2 17.5 18.8 23.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M21.2 23.5C27.8 22.8 33.2 19.2 35.5 13.5C29.8 13.8 24.8 17.5 21.2 23.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M9 26.5C14 25 26 25 31 26.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const serifStyle = { fontFamily: '"Playfair Display", Georgia, serif' };
  const sansStyle = { fontFamily: '"Inter", system-ui, -apple-system, sans-serif' };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isLogin) {
        // Authenticate through Node.js backend
        const response = await fetch(
          "http://localhost:5002/api/auth/login",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email: email.trim().toLowerCase(),
              password,
            }),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Login failed");
        }

        // Store authenticated session
        localStorage.setItem("ayulink_token", data.token);
        localStorage.setItem("ayulink_active_role", data.admin.role);
        localStorage.setItem("ayulink_active_name", data.admin.name);

        navigate("/dashboard");
      } else {
        setError("Expert registration is not connected to the backend yet.");
      }
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  const inputBaseClass = `w-full h-[44px] rounded-[4px] bg-[#FDFAF4] px-[14px] text-[14px] text-[#1E3A2A] placeholder:text-[#8A7A5A]/70 border transition-colors focus:outline-none ${
    error
      ? "border-[#C0392B] focus:border-[#C0392B]"
      : "border-[#C8B97A] focus:border-[#1E3A2A]"
  }`;

  return (
    <div
      className="min-h-screen bg-[#F2EDDF] flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden"
      style={sansStyle}
    >
      {/* Subtle Botanical Watermark in Bottom-Right Corner */}
      <svg
        className="pointer-events-none select-none fixed bottom-0 right-0 w-72 h-72 text-[#1E3A2A] opacity-[0.06] translate-x-10 translate-y-10"
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M170 185C145 140 120 100 75 55"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M125 110C90 108 62 92 48 64C78 65 106 82 125 110Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M138 128C144 92 165 68 190 54C184 85 166 112 138 128Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M95 76C68 70 48 52 40 28C65 34 84 52 95 76Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M152 152C116 154 88 140 70 116C102 114 132 128 152 152Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>

      {/* Logo Above Card */}
      <Link
        to="/"
        className="flex items-center justify-center gap-2.5 text-[#1E3A2A] mb-[24px]"
      >
        <LotusIcon className="w-8 h-7 text-[#1E3A2A]" />
        <span
          className="text-[28px] font-semibold tracking-tight leading-none"
          style={serifStyle}
        >
          AyuLink
        </span>
      </Link>

      {/* Centered Card */}
      <div className="w-full max-w-[480px] bg-[#FFFFFF] border border-[#C8B97A] rounded-[8px] p-8 sm:p-[48px] relative z-10">
        <h2
          className="text-[28px] font-bold text-[#1E3A2A] text-center leading-tight"
          style={serifStyle}
        >
          {isLogin ? "Welcome Back" : "Create Account"}
        </h2>

        <p className="mt-2 text-[13px] text-[#6B6B6B] text-center mb-[32px]">
          {isLogin
            ? "Sign in to continue your research"
            : "Register as a new domain expert"}
        </p>

        {/* Thin Gold Divider */}
        <div className="w-full h-[1px] bg-[#C8B97A] mb-7" />

        <form className="space-y-5" onSubmit={handleSubmit}>
          {!isLogin && (
            <div>
              <label className="block text-[12px] uppercase tracking-[1.5px] text-[#1E3A2A] font-semibold mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required={!isLogin}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputBaseClass}
              />
            </div>
          )}

          <div>
            <label className="block text-[12px] uppercase tracking-[1.5px] text-[#1E3A2A] font-semibold mb-1.5">
              Email address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputBaseClass}
            />
          </div>

          <div>
            <label className="block text-[12px] uppercase tracking-[1.5px] text-[#1E3A2A] font-semibold mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputBaseClass}
            />
          </div>

          {error && (
            <p className="text-[12px] text-[#C0392B] font-medium pt-0.5">
              {error}
            </p>
          )}

          <div className="flex items-center pt-0.5">
            <input
              id="remember-me"
              type="checkbox"
              className="h-4 w-4 accent-[#1E3A2A] border-[#C8B97A] rounded-[2px]"
            />
            <label
              htmlFor="remember-me"
              className="ml-2 text-[13px] text-[#3D3D3D]"
            >
              Remember me
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-[48px] rounded-[4px] bg-[#1E3A2A] hover:bg-[#2A5040] text-[#F2EDDF] text-[15px] tracking-[0.5px] font-medium transition-colors duration-200 disabled:opacity-50 cursor-pointer"
          >
            {loading
              ? "Please wait..."
              : isLogin
                ? "Sign In →"
                : "Registration unavailable"}
          </button>
        </form>

        <p className="mt-6 text-[13px] text-[#3D3D3D] text-center">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError("");
            }}
            className="text-[#B8893A] hover:underline font-medium cursor-pointer"
          >
            {isLogin ? "Register" : "Sign in"}
          </button>
        </p>

        {/* Bottom Gold Divider + Italic Tagline */}
        <div className="mt-7 pt-5 border-t border-[#C8B97A] text-center">
          <p
            className="text-[12px] italic text-[#8A7A5A]"
            style={serifStyle}
          >
            Ancient Wisdom. Modern Insight.
          </p>
        </div>
      </div>
    </div>
  );
}
