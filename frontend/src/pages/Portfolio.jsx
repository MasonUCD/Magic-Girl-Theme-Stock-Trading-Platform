import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Coins,
  CreditCard,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import api, { errorMessage } from "../api";
import EmptyState from "../components/EmptyState";
import Loader from "../components/Loader";
import StatCard from "../components/StatCard";
import { cx, fmtMoney, fmtPercent } from "../utils/format";

const COLORS = ["#ff7eb6", "#ffd479", "#74f0ff", "#a78bfa", "#5ef2c0", "#ff9f68"];

export default function Portfolio() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    api
      .get("/portfolio")
      .then(({ data: payload }) => {
        setData(payload);
        setError("");
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="panel page-loading">
        <Loader label="Counting your card collection" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel page-loading">
        <EmptyState
          title="Unable to read your holdings"
          description={error}
          action={
            <button className="btn btn-primary" onClick={load}>
              Reconnect
            </button>
          }
        />
      </div>
    );
  }

  const positive = (data?.total_profit || 0) >= 0;
  const holdings = data?.holdings || [];

  return (
    <div className="portfolio-page">
      <section className="page-intro">
        <div>
          <span className="eyebrow">
            <Sparkles size={13} />
            MY CARD COLLECTION
          </span>
          <h1>My Portfolio</h1>
          <p>Every position is a star card sealed under your name.</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate("/market")}>
          Collect More
          <ArrowRight size={16} />
        </button>
      </section>

      <section className="stat-grid">
        <StatCard
          label="Market Value"
          en="MARKET VALUE"
          value={data?.holdings_value}
          icon={Coins}
          accent="pink"
          sub={`Cost ${fmtMoney(data?.total_cost)}`}
          delay={0.05}
        />
        <StatCard
          label="Total Cost"
          en="TOTAL COST"
          value={data?.total_cost}
          icon={CreditCard}
          accent="violet"
          sub={`${data?.holdings_count || 0} positions`}
          delay={0.1}
        />
        <StatCard
          label="Unrealised P/L"
          en="UNREALISED P/L"
          value={data?.total_profit}
          icon={positive ? TrendingUp : TrendingDown}
          accent={positive ? "green" : "rose"}
          sub={fmtPercent(data?.total_profit_pct)}
          delay={0.15}
        />
        <StatCard
          label="Available Cash"
          en="AVAILABLE CASH"
          value={data?.balance}
          icon={Wallet}
          accent="cyan"
          sub={`Total assets ${fmtMoney(data?.total_assets)}`}
          delay={0.2}
        />
      </section>

      {holdings.length ? (
        <div className="portfolio-grid">
          <section className="panel holdings-panel">
            <header className="panel-head">
              <div>
                <span className="eyebrow">HOLDINGS</span>
                <h3>Positions</h3>
              </div>
              <span className="panel-badge">{holdings.length} positions</span>
            </header>

            <div className="holding-table">
              <div className="holding-row holding-row--head">
                <span>Stock</span>
                <span>Qty</span>
                <span>Avg Price</span>
                <span>Price</span>
                <span>Value</span>
                <span>P/L</span>
                <span className="align-right">Action</span>
              </div>
              {holdings.map((holding, index) => {
                const up = holding.profit >= 0;
                return (
                  <motion.div
                    className="holding-row"
                    key={holding.stock_id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index * 0.05, 0.3) }}
                  >
                    <div className="stock-cell">
                      <span
                        className="stock-sigil stock-sigil--sm"
                        style={{ "--sigil": COLORS[index % COLORS.length] }}
                      >
                        {holding.symbol.slice(0, 1)}
                      </span>
                      <span className="stock-copy">
                        <strong>{holding.symbol}</strong>
                        <small>{holding.stock_name}</small>
                      </span>
                    </div>
                    <span className="num-cell">{holding.quantity}</span>
                    <span className="num-cell muted">{fmtMoney(holding.average_price)}</span>
                    <span className="num-cell">{fmtMoney(holding.current_price)}</span>
                    <span className="num-cell strong">{fmtMoney(holding.market_value)}</span>
                    <span className={cx("pnl-cell", up ? "is-up" : "is-down")}>
                      <strong>
                        {up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                        {up ? "+" : ""}
                        {fmtMoney(holding.profit)}
                      </strong>
                      <small>{fmtPercent(holding.profit_pct)}</small>
                    </span>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-tiny btn-sell"
                        onClick={() =>
                          navigate(`/trade?stock=${holding.stock_id}&side=SELL`)
                        }
                      >
                        Sell
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>

          <section className="panel weight-panel">
            <header className="panel-head">
              <div>
                <span className="eyebrow">WEIGHTS</span>
                <h3>Allocation</h3>
              </div>
            </header>

            <div className="weight-list">
              {holdings.map((holding, index) => (
                <div className="weight-row" key={holding.stock_id}>
                  <div className="weight-top">
                    <span className="weight-symbol">{holding.symbol}</span>
                    <span className="weight-name">{holding.stock_name}</span>
                    <b>{holding.weight.toFixed(1)}%</b>
                  </div>
                  <div className="weight-bar">
                    <motion.span
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(2, holding.weight)}%` }}
                      transition={{ duration: 0.9, delay: 0.15 + index * 0.06 }}
                      style={{ background: COLORS[index % COLORS.length] }}
                    />
                  </div>
                  <span className="weight-value">{fmtMoney(holding.market_value)}</span>
                </div>
              ))}
            </div>

            <div className="weight-summary">
              <div>
                <span>Market Value</span>
                <strong>{fmtMoney(data?.holdings_value)}</strong>
              </div>
              <div>
                <span>Unrealised P/L</span>
                <strong className={positive ? "is-up" : "is-down"}>
                  {positive ? "+" : ""}
                  {fmtMoney(data?.total_profit)}
                </strong>
              </div>
            </div>
          </section>
        </div>
      ) : (
        <section className="panel page-loading">
          <EmptyState
            title="Your card album is empty"
            description="Pick your first stock in the market and begin your magic investment journey."
            action={
              <button className="btn btn-primary" onClick={() => navigate("/market")}>
                Go to Market
                <ArrowRight size={16} />
              </button>
            }
          />
        </section>
      )}
    </div>
  );
}
