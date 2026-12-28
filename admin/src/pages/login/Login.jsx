import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import "./Login.css";

export default function Login() {
  const { login, isLoggedIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isLoggedIn) {
      navigate("/dashboard", { replace: true });
    }
  }, [isLoggedIn, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const res = await login({
        email: email.trim(),
        password,
      });

      if (res?.success) {
        navigate("/dashboard", { replace: true });
        return;
      }

      setError(res?.message || "Invalid email or password.");
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "Unable to sign in right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="ks-login">
      <div className="ks-login__shell">
        {/* LEFT: LOGIN FORM */}
        <section className="ks-login__form-col">
          <header className="ks-login__top">
            <a href="/" className="ks-login__brand">
              <img
                src="/images/logo.png"
                alt="Raees Khan Khyber Shinwari Tikka"
                className="ks-login__brand-logo"
              />
            </a>
            <span className="ks-login__tag">ADMIN</span>
          </header>

          <div className="ks-login__form-wrap">
            <p className="ks-login__eyebrow">RESTAURANT MANAGEMENT</p>
            <h1 className="ks-login__title">
              Welcome back<span>.</span>
            </h1>
            <p className="ks-login__sub">
              Sign in to manage your restaurant dashboard.
            </p>

            {error && (
              <p className="ks-login__error" role="alert">
                {error}
              </p>
            )}

            <form className="ks-login__form" onSubmit={handleSubmit}>
              <div className="ks-login__field">
                <label htmlFor="login-email">Email address</label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@shinwaritikka.com"
                  autoComplete="username"
                  disabled={loading}
                  required
                />
              </div>

              <div className="ks-login__field">
                <label htmlFor="login-password">Password</label>
                <div className="ks-login__pass">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    disabled={loading}
                    required
                  />
                  <button
                    type="button"
                    className="ks-login__eye"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    disabled={loading}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="ks-login__submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 size={17} className="ks-login__spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign in to Dashboard</span>
                )}
              </button>
            </form>

            <div className="ks-login__secure">
              <span className="ks-login__secure-dot" />
              Authorized restaurant staff only
            </div>
          </div>

          <footer className="ks-login__footer">
            © {new Date().getFullYear()} Raees Khan Khyber Shinwari Tikka
          </footer>
        </section>

        {/* RIGHT: OWNER IMAGE */}
        <section className="ks-login__visual">
          <img
            src="/restaurant-owner.png"
            alt="Raees Khan — Raees Khan Khyber Shinwari Tikka"
            className="ks-login__photo"
            draggable="false"
          />
          <div className="ks-login__visual-overlay" />
          <div className="ks-login__visual-copy">
            <p className="ks-login__quote">
              Hospitality,<br />served with pride.
            </p>
            <div className="ks-login__signature">
              <span className="ks-login__signature-mark">RK</span>
              <div>
                <p className="ks-login__signature-name">Raees Khan Khyber Shinwari Tikka</p>
                <p className="ks-login__signature-role">Restaurant Management</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}