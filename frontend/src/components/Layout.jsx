import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeftRight,
  History,
  LayoutDashboard,
  LineChart,
  LogOut,
  Sparkles,
  Wallet,
} from "lucide-react";
import { NavLink, useLocation, useNavigate, useOutlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { cx, fmtClock, fmtDay, fmtMoney, initials } from "../utils/format";
import MagicCircle from "./MagicCircle";

const NAV = [
  { to: "/", label: "Dashboard", en: "OVERVIEW", icon: LayoutDashboard, end: true },
  { to: "/market", label: "Market", en: "STOCKS", icon: LineChart },
  { to: "/trade", label: "Trade", en: "BUY & SELL", icon: ArrowLeftRight },
  { to: "/portfolio", label: "Portfolio", en: "HOLDINGS", icon: Wallet },
  { to: "/transactions", label: "History", en: "TRANSACTIONS", icon: History },
];

const PAGE_META = {
  "/": { title: "Dashboard", en: "OVERVIEW" },
  "/market": { title: "Stock Market", en: "MARKET" },
  "/trade": { title: "Magic Trade", en: "TRADE" },
  "/portfolio": { title: "My Portfolio", en: "PORTFOLIO" },
  "/transactions": { title: "Transaction History", en: "HISTORY" },
};

export default function Layout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const outlet = useOutlet();
  const [now, setNow] = useState(new Date());

  const meta = PAGE_META[location.pathname] || PAGE_META["/"];

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleLogout = () => {
    logout();
    toast.info("Signed out", "Your magic seal has been closed.");
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-glow" />

        <button
          type="button"
          className="brand"
          onClick={() => navigate("/")}
          aria-label="Back to dashboard"
        >
          <span className="brand-sigil">
            <MagicCircle size={46} spinning={false} showRunes={false} />
            <Sparkles size={14} className="brand-star" />
          </span>
          <span className="brand-copy">
            <strong>SAKURA</strong>
            <small>EXCHANGE</small>
          </span>
        </button>

        <div className="sidebar-divider">
          <span />
          <em>NAVIGATION</em>
          <span />
        </div>

        <nav className="sidebar-nav">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => cx("nav-item", isActive && "is-active")}
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      <motion.span
                        layoutId="nav-active-glow"
                        className="nav-active-glow"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    ) : null}
                    <span className="nav-icon">
                      <Icon size={18} />
                    </span>
                    <span className="nav-copy">
                      <strong>{item.label}</strong>
                      <small>{item.en}</small>
                    </span>
                    <span className="nav-dot" />
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-spacer" />

        <div className="sidebar-user">
          <div className="sidebar-user-head">
            <span className="avatar avatar--sm">{initials(user?.username)}</span>
            <span className="sidebar-user-copy">
              <strong>{user?.username || "magician"}</strong>
              <small>{user?.email || "sakura@exchange.io"}</small>
            </span>
            <button
              type="button"
              className="icon-btn icon-btn--danger"
              onClick={handleLogout}
              title="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
          <div className="sidebar-balance">
            <span>Available Credits</span>
            <strong>{fmtMoney(user?.balance)}</strong>
          </div>
        </div>

        <div className="sidebar-footer">
          <span>CLOW SYSTEM</span>
          <span>v1.0</span>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            <div className="topbar-title">
              <span>{meta.en}</span>
              <h2>{meta.title}</h2>
            </div>
          </div>

          <div className="topbar-center">
            <span className="live-flag">
              <i />
              MARKET LIVE
            </span>
            <span className="topbar-date">{fmtDay(now)}</span>
          </div>

          <div className="topbar-right">
            <div className="topbar-clock">
              <span>LOCAL</span>
              <strong>{fmtClock(now)}</strong>
            </div>
            <button
              type="button"
              className="balance-chip"
              onClick={() => navigate("/portfolio")}
              title="View portfolio"
            >
              <span>Available</span>
              <strong>{fmtMoney(user?.balance)}</strong>
            </button>
            <span className="avatar">{initials(user?.username)}</span>
          </div>
        </header>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            className="route-view"
            initial={{ opacity: 0, y: 18, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -14, filter: "blur(7px)" }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            {outlet}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
