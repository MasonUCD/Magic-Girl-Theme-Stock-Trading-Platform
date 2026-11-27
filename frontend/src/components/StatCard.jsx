import { motion } from "framer-motion";
import useCountUp from "../hooks/useCountUp";
import { fmtMoney, fmtNumber } from "../utils/format";

export default function StatCard({
  label,
  en,
  value,
  type = "money",
  accent = "pink",
  icon: Icon,
  sub,
  delay = 0,
}) {
  const animated = useCountUp(value);

  let display;
  if (type === "number") {
    display = fmtNumber(animated, 0);
  } else if (type === "percent") {
    display = `${animated >= 0 ? "+" : ""}${animated.toFixed(2)}%`;
  } else {
    display = fmtMoney(animated);
  }

  return (
    <motion.article
      className={`stat-card accent-${accent}`}
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      <span className="stat-halo" />
      <div className="stat-head">
        <span className="stat-icon">{Icon ? <Icon size={16} /> : null}</span>
        <span className="stat-en">{en}</span>
      </div>
      <div className={`stat-value ${value < 0 ? "is-negative" : ""}`}>{display}</div>
      <div className="stat-foot">
        <span className="stat-sub">{sub}</span>
        <span className="stat-pulse" />
      </div>
    </motion.article>
  );
}
