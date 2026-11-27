import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Coins,
  CreditCard,
  LineChart,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import api, { errorMessage } from "../api";
import EmptyState from "../components/EmptyState";
import Loader from "../components/Loader";
import MagicCircle from "../components/MagicCircle";
import MarketTicker from "../components/MarketTicker";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
import { cx, fmtDate, fmtMoney, fmtShares } from "../utils/format";

const COLORS = ["#ff7eb6", "#ffd479", "#74f0ff", "#a78bfa", "#5ef2c0", "#ff9f68"];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return "Hello";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all([api.get("/dashboard"), api.get("/stocks")])
      .then(([dashboard, market]) => {
        if (!alive) return;
        setData(dashboard.data);
        setStocks(market.data.stocks || []);
        setError("");
      })
      .catch((err) => {
        if (alive) setError(errorMessage(err));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="panel page-loading">
        <Loader label="Reading the star ledger" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel page-loading">
        <EmptyState
          title="Unable to read the ledger"
          description={error}
          action={
            <button className="btn btn-primary" onClick={() => window.location.reload()}>
              Reconnect
            </button>
          }
        />
      </div>
    );
  }

  const positive = (data?.total_profit || 0) >= 0;
  const hotStocks = [...stocks].sort((a, b) => b.change_pct - a.change_pct).slice(0, 3);

  return (
    <div className="dashboard-page">
      <section className="hero-panel panel">
        <span className="hero-rings" />
        <div className="hero-copy">
          <span className="eyebrow">
            <Sparkles size={13} />
            WELCOME BACK, MAGICIAN
          </span>
          <h1>
            {greeting()}, <em>{user?.username || "magician"}</em>
          </h1>
          <p>The sakura circle is ready. New opportunities are glowing in today's market.</p>
          <div className="hero-actions">
            <button className="btn btn-primary" onClick={() => navigate("/trade")}>
              Start Trading
              <ArrowRight size={16} />
            </button>
            <button className="btn btn-ghost" onClick={() => navigate("/market")}>
              <LineChart size={16} />
              Explore Market
            </button>
          </div>
        </div>

        <div className="hero-orbit">
          <MagicCircle size={310} />
          <div className="hero-asset">
            <span>TOTAL ASSETS</span>
            <strong>{fmtMoney(data?.total_assets)}</strong>
            <em className={positive ? "is-up" : "is-down"}>
              {positive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {fmtMoney(data?.total_profit)} unrealised P/L
            </em>
          </div>
        </div>

        <div className="hero-quick">
          {hotStocks.map((stock) => (
            <button
              key={stock.stock_id}
              type="button"
              className="hot-chip"
              onClick={() => navigate(`/trade?stock=${stock.stock_id}&side=BUY`)}
            >
              <span>{stock.symbol}</span>
              <b>{fmtMoney(stock.current_price)}</b>
              <i className={stock.change_pct >= 0 ? "is-up" : "is-down"}>
                {stock.change_pct >= 0 ? "▲" : "▼"} {Math.abs(stock.change_pct).toFixed(2)}%
              </i>
            </button>
          ))}
        </div>
      </section>

      <section className="stat-grid">
        <StatCard
          label="Cash Balance"
          en="CASH BALANCE"
          value={data?.balance}
          icon={Wallet}
          accent="cyan"
          sub="Available to invest"
          delay={0.05}
        />
        <StatCard
          label="Holdings Value"
          en="HOLDINGS VALUE"
          value={data?.holdings_value}
          icon={Coins}
          accent="pink"
          sub={`${data?.holdings_count || 0} active positions`}
          delay={0.1}
        />
        <StatCard
          label="Total Assets"
          en="TOTAL ASSETS"
          value={data?.total_assets}
          icon={CreditCard}
          accent="gold"
          sub="Cash + market value"
          delay={0.15}
        />
        <StatCard
          label="Unrealised P/L"
          en="UNREALISED P/L"
          value={data?.total_profit}
          icon={positive ? TrendingUp : TrendingDown}
          accent={positive ? "green" : "rose"}
          sub={`${positive ? "+" : ""}${Number(data?.total_profit_pct || 0).toFixed(2)}% return`}
          delay={0.2}
        />
      </section>

      <section className="dashboard-grid">
        <motion.article
          className="panel allocation-panel"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.22, duration: 0.5 }}
        >
          <header className="panel-head">
            <div>
              <span className="eyebrow">ALLOCATION</span>
              <h3>Asset Allocation</h3>
            </div>
            <button className="text-link" onClick={() => navigate("/portfolio")}>
              Holdings <ArrowRight size={14} />
            </button>
          </header>

          {data?.allocation?.length ? (
            <div className="allocation-body">
              <div className="donut-wrap">
                <ResponsiveContainer width="100%" height={230}>
                  <PieChart>
                    <Pie
                      data={data.allocation}
                      dataKey="market_value"
                      nameKey="symbol"
                      innerRadius={64}
                      outerRadius={92}
                      paddingAngle={5}
                      stroke="none"
                    >
                      {data.allocation.map((entry, index) => (
                        <Cell key={entry.symbol} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [fmtMoney(value), "Market Value"]}
                      contentStyle={{
                        background: "rgba(8, 6, 20, 0.98)",
                        border: "1px solid rgba(255, 126, 182, 0.38)",
                        borderRadius: 12,
                        boxShadow: "0 18px 44px -18px rgba(0, 0, 0, 0.95)",
                        color: "#f5efff",
                        padding: "12px 16px",
                        fontFamily: "Rajdhani, sans-serif",
                      }}
                      itemStyle={{
                        color: "#ffd479",
                        fontFamily: "Rajdhani, sans-serif",
                        fontSize: 15,
                        fontWeight: 700,
                      }}
                      labelStyle={{
                        color: "#ffb3d1",
                        fontFamily: "Orbitron, sans-serif",
                        fontSize: 9,
                        letterSpacing: "0.12em",
                      }}
                      wrapperStyle={{ zIndex: 20 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center">
                  <span>HOLDINGS</span>
                  <strong>{fmtMoney(data.holdings_value)}</strong>
                </div>
              </div>

              <div className="allocation-legend">
                {data.allocation.map((item, index) => (
                  <div className="legend-row" key={item.symbol}>
                    <span
                      className="legend-dot"
                      style={{ background: COLORS[index % COLORS.length] }}
                    />
                    <span className="legend-symbol">{item.symbol}</span>
                    <span className="legend-name">{item.stock_name}</span>
                    <b>{item.weight.toFixed(1)}%</b>
                    <span className="legend-value">{fmtMoney(item.market_value)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              title="No cards collected yet"
              description="Pick your first stock from the market."
              action={
                <button className="btn btn-ghost" onClick={() => navigate("/market")}>
                  Go to Market
                </button>
              }
            />
          )}
        </motion.article>

        <motion.article
          className="panel recent-panel"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28, duration: 0.5 }}
        >
          <header className="panel-head">
            <div>
              <span className="eyebrow">RECENT ACTIVITY</span>
              <h3>Recent Trades</h3>
            </div>
            <button className="text-link" onClick={() => navigate("/transactions")}>
              View all <ArrowRight size={14} />
            </button>
          </header>

          <div className="txn-list">
            {data?.recent_transactions?.length ? (
              data.recent_transactions.map((txn) => {
                const buy = txn.type === "BUY";
                return (
                  <motion.div
                    className="txn-row"
                    key={txn.transaction_id}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.35 }}
                  >
                    <span className={cx("txn-icon", buy ? "is-buy" : "is-sell")}>
                      {buy ? <ArrowDownRight size={16} /> : <ArrowUpRight size={16} />}
                    </span>
                    <div className="txn-main">
                      <strong>{txn.symbol}</strong>
                      <span>
                        {buy ? "Buy" : "Sell"} {fmtShares(txn.quantity)} · {fmtMoney(txn.price)}
                      </span>
                    </div>
                    <div className="txn-amount">
                      <strong className={buy ? "is-buy" : "is-sell"}>
                        {buy ? "-" : "+"}
                        {fmtMoney(txn.amount)}
                      </strong>
                      <span>{fmtDate(txn.date)}</span>
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <EmptyState
                title="No trades yet"
                description="Your first trade will be written here automatically."
              />
            )}
          </div>
        </motion.article>
      </section>

      <MarketTicker stocks={stocks} />
    </div>
  );
}
