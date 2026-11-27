import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  Star,
  User,
} from "lucide-react";
import { errorMessage } from "../api";
import MagicCircle from "../components/MagicCircle";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { cx } from "../utils/format";

const DEMO_USERS = ["alice", "bob", "charlie"];

const CLOW_CARDS = [
  { title: "THE WINDY", label: "WIND", symbol: "✦", index: "I" },
  { title: "THE SWORD", label: "SWORD", symbol: "☽", index: "II" },
  { title: "THE FLY", label: "FLY", symbol: "✧", index: "III" },
];

export default function Login() {
  const { login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const expiredNotified = useRef(false);

  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (searchParams.get("expired") === "1" && !expiredNotified.current) {
      expiredNotified.current = true;
      toast.info("Session expired", "Please release your seal again.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    if (error) setError("");
  };

  const switchMode = (next) => {
    setMode(next);
    setError("");
    setShowPassword(false);
  };

  const fillDemo = (name) => {
    setMode("login");
    setForm({ username: name, email: "", password: "sakura123", confirm: "" });
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError("");

    if (!form.username.trim()) {
      setError("Please enter your username.");
      return;
    }
    if (!form.password) {
      setError("Please enter your password.");
      return;
    }

    if (mode === "register") {
      if (form.password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
      if (form.password !== form.confirm) {
        setError("Passwords do not match.");
        return;
      }
      if (!form.email.trim()) {
        setError("Please enter your email address.");
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        const data = await login(form.username.trim(), form.password);
        toast.success("Welcome back, magician", data.message);
      } else {
        const data = await register({
          username: form.username.trim(),
          email: form.email.trim(),
          password: form.password,
        });
        toast.success("Seal released", data.message);
      }
      navigate("/", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-visual">
        <div className="auth-brand">
          <span className="brand-sigil brand-sigil--auth">
            <MagicCircle size={52} spinning={false} showRunes={false} />
            <Sparkles size={15} className="brand-star" />
          </span>
          <span className="brand-copy">
            <strong>SAKURA</strong>
            <small>EXCHANGE</small>
          </span>
        </div>

        <div className="auth-magic">
          <MagicCircle size={560} />
        </div>

        <div className="clow-cards">
          {CLOW_CARDS.map((card, index) => (
            <motion.div
              key={card.title}
              className={`clow-card clow-card--${index + 1}`}
              initial={{ opacity: 0, y: 30, rotate: index % 2 === 0 ? -14 : 12 }}
              animate={{ opacity: 1, y: [0, -10, 0], rotate: index % 2 === 0 ? -9 : 8 }}
              transition={{
                opacity: { duration: 0.7, delay: 0.3 + index * 0.12 },
                y: { duration: 5 + index, repeat: Infinity, ease: "easeInOut" },
                rotate: { duration: 0.7, delay: 0.3 + index * 0.12 },
              }}
            >
              <span className="clow-index">{card.index}</span>
              <span className="clow-symbol">{card.symbol}</span>
              <strong>{card.title}</strong>
              <em>{card.label}</em>
            </motion.div>
          ))}
        </div>

        <div className="auth-headline">
          <span className="eyebrow">
            <Star size={13} />
            CARDCAPTOR TRADING SYSTEM
          </span>
          <h1>
            Make every
            <br />
            <em>trade</em> shine
            <br />
            like magic
          </h1>
          <p>
            Seal the Clow Cards. Collect star stocks.
            <br />
            Begin your investment adventure inside the sakura circle.
          </p>
        </div>

        <div className="auth-stats">
          <div>
            <strong>03</strong>
            <span>MAGICIANS</span>
          </div>
          <div>
            <strong>05</strong>
            <span>STAR STOCKS</span>
          </div>
          <div>
            <strong>24/7</strong>
            <span>MAGIC MARKET</span>
          </div>
        </div>

        <p className="auth-visual-foot">A COURSE DESIGN PROJECT · 2026</p>
      </section>

      <section className="auth-form-side">
        <motion.div
          className="auth-card panel"
          initial={{ opacity: 0, y: 28, filter: "blur(12px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="auth-card-head">
            <span className="eyebrow">
              <Sparkles size={12} />
              {mode === "login" ? "WELCOME BACK" : "NEW MAGICIAN"}
            </span>
            <h2>{mode === "login" ? "Welcome back, magician" : "Become a new magician"}</h2>
            <p>
              {mode === "login"
                ? "Enter your magic credentials to continue guarding the star ledger."
                : "Create an account and receive $10,000 in starting credits."}
            </p>
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={cx("auth-tab", mode === "login" && "is-active")}
              onClick={() => switchMode("login")}
            >
              {mode === "login" ? (
                <motion.span
                  layoutId="auth-tab-pill"
                  className="auth-tab-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              ) : null}
              <span>Sign In</span>
            </button>
            <button
              type="button"
              className={cx("auth-tab", mode === "register" && "is-active")}
              onClick={() => switchMode("register")}
            >
              {mode === "register" ? (
                <motion.span
                  layoutId="auth-tab-pill"
                  className="auth-tab-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              ) : null}
              <span>Sign Up</span>
            </button>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.form
              key={mode}
              className="auth-form"
              onSubmit={handleSubmit}
              initial={{ opacity: 0, x: mode === "login" ? -16 : 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: mode === "login" ? 16 : -16 }}
              transition={{ duration: 0.25 }}
            >
              <label className="field">
                <span className="field-label">Magician Name</span>
                <span className="field-input">
                  <User size={16} />
                  <input
                    value={form.username}
                    onChange={update("username")}
                    placeholder={mode === "login" ? "Username or email" : "3-20 letters or numbers"}
                    autoComplete="username"
                    autoFocus
                  />
                </span>
              </label>

              {mode === "register" ? (
                <label className="field">
                  <span className="field-label">Email</span>
                  <span className="field-input">
                    <Mail size={16} />
                    <input
                      value={form.email}
                      onChange={update("email")}
                      placeholder="magician@example.com"
                      autoComplete="email"
                      type="email"
                    />
                  </span>
                </label>
              ) : null}

              <label className="field">
                <span className="field-label">Magic Password</span>
                <span className="field-input">
                  <Lock size={16} />
                  <input
                    value={form.password}
                    onChange={update("password")}
                    placeholder="At least 6 characters"
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    type={showPassword ? "text" : "password"}
                  />
                  <button
                    type="button"
                    className="field-eye"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </span>
              </label>

              {mode === "register" ? (
                <label className="field">
                  <span className="field-label">Confirm Password</span>
                  <span className="field-input">
                    <Lock size={16} />
                    <input
                      value={form.confirm}
                      onChange={update("confirm")}
                      placeholder="Re-enter your password"
                      autoComplete="new-password"
                      type={showPassword ? "text" : "password"}
                    />
                  </span>
                </label>
              ) : null}

              <AnimatePresence>
                {error ? (
                  <motion.div
                    className="form-error"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <AlertCircle size={15} />
                    {error}
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <button
                type="submit"
                className="btn btn-primary auth-submit"
                disabled={submitting}
              >
                {submitting ? (
                  <Loader2 size={17} className="spin" />
                ) : (
                  <Sparkles size={16} />
                )}
                {submitting
                  ? "Casting spell..."
                  : mode === "login"
                    ? "Release Seal · Sign In"
                    : "Form Contract · Sign Up"}
                {!submitting ? <ArrowRight size={16} /> : null}
              </button>

              {mode === "login" ? (
                <div className="demo-box">
                  <span className="demo-label">Demo account · password sakura123</span>
                  <div className="demo-chips">
                    {DEMO_USERS.map((name) => (
                      <button
                        type="button"
                        key={name}
                        className="demo-chip"
                        onClick={() => fillDemo(name)}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </motion.form>
          </AnimatePresence>

          <p className="auth-switch">
            {mode === "login" ? "New to the exchange?" : "Already have a magic pass?"}
            <button
              type="button"
              onClick={() => switchMode(mode === "login" ? "register" : "login")}
            >
              {mode === "login" ? "Create account" : "Back to sign in"}
            </button>
          </p>
        </motion.div>

        <p className="auth-footnote">
          SAKURA EXCHANGE · REACT + FLASK + MYSQL COURSE PROJECT
        </p>
      </section>
    </div>
  );
}
