import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowDownRight,
  ArrowUpRight,
  LineChart,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import api, { errorMessage } from "../api";
import EmptyState from "../components/EmptyState";
import LivePrice from "../components/LivePrice";
import Loader from "../components/Loader";
import { useToast } from "../context/ToastContext";
import { cx, fmtMoney, fmtPercent, fmtShares } from "../utils/format";

const SIGILS = ["#ff7eb6", "#ffd479", "#74f0ff", "#a78bfa", "#5ef2c0"];

export default function Market() {
  const navigate = useNavigate();
  const toast = useToast();
  const [stocks, setStocks] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const keywordRef = useRef("");
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const load = async (query = "", silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const { data } = await api.get("/stocks", { params: { q: query } });
      setStocks(data.stocks || []);
      setError("");
    } catch (err) {
      const message = errorMessage(err);
      setError(message);
      if (silent) toastRef.current.error("Market refresh failed", message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      keywordRef.current = keyword;
      load(keyword);
    }, keyword ? 280 : 0);
    return () => window.clearTimeout(timer);
  }, [keyword]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        load(keywordRef.current, true);
      }
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);

  const upCount = stocks.filter((stock) => stock.change_pct >= 0).length;

  return (
    <div className="market-page">
      <section className="page-intro">
        <div>
          <span className="eyebrow">
            <Sparkles size={13} />
            STAR MARKET · NASDAQ
          </span>
          <h1>Star Stock Market</h1>
          <p>
            {stocks.length} stocks watched over by the magic circle. Prices refresh
            every 6 seconds.
            <span className="inline-live">
              <i />
              LIVE
            </span>
          </p>
        </div>
        <div className="intro-quick">
          <span className="mini-stat">
            <small>GAINERS</small>
            <strong className="is-up">{upCount}</strong>
          </span>
          <span className="mini-stat">
            <small>LOSERS</small>
            <strong className="is-down">{stocks.length - upCount}</strong>
          </span>
          <button
            type="button"
            className={cx("icon-btn", refreshing && "is-spinning")}
            onClick={() => load(keyword, true)}
            title="Refresh prices"
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </section>

      <div className="market-toolbar panel">
        <div className="search-box">
          <Search size={17} />
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Search by symbol or company, e.g. AAPL / Apple"
            aria-label="Search stocks"
          />
          {keyword ? (
            <button
              type="button"
              className="search-clear"
              onClick={() => setKeyword("")}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          ) : null}
        </div>
        <div className="market-toolbar-note">
          <LineChart size={15} />
          Simulated live market · refreshes every 6s
        </div>
      </div>

      {loading ? (
        <div className="panel page-loading">
          <Loader label="Scanning the star market" />
        </div>
      ) : error && !stocks.length ? (
        <div className="panel page-loading">
          <EmptyState
            title="Market data unavailable"
            description={error}
            action={
              <button className="btn btn-primary" onClick={() => load(keyword)}>
                Reconnect
              </button>
            }
          />
        </div>
      ) : (
        <section className="panel market-table">
          <div className="market-row market-row--head">
            <span>Stock</span>
            <span>Market</span>
            <span>Price</span>
            <span>Change</span>
            <span>Owned</span>
            <span className="align-right">Actions</span>
          </div>

          {stocks.length ? (
            stocks.map((stock, index) => {
              const up = stock.change_pct >= 0;
              return (
                <motion.div
                  className="market-row"
                  key={stock.stock_id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.045, 0.3), duration: 0.35 }}
                >
                  <div className="stock-cell">
                    <span
                      className="stock-sigil"
                      style={{ "--sigil": SIGILS[index % SIGILS.length] }}
                    >
                      {stock.symbol.slice(0, 1)}
                    </span>
                    <span className="stock-copy">
                      <strong>{stock.symbol}</strong>
                      <small>{stock.stock_name}</small>
                    </span>
                  </div>
                  <span className="market-chip">{stock.market || "NASDAQ"}</span>
                  <LivePrice value={stock.current_price} className="stock-price" />
                  <span className={cx("change-chip", up ? "is-up" : "is-down")}>
                    {up ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                    {fmtPercent(stock.change_pct)}
                  </span>
                  <span className="owned-chip">
                    {stock.owned > 0 ? fmtShares(stock.owned) : "—"}
                  </span>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn btn-tiny btn-buy"
                      onClick={() => navigate(`/trade?stock=${stock.stock_id}&side=BUY`)}
                    >
                      Buy
                    </button>
                    <button
                      type="button"
                      className="btn btn-tiny btn-sell"
                      onClick={() => navigate(`/trade?stock=${stock.stock_id}&side=SELL`)}
                    >
                      Sell
                    </button>
                  </div>
                </motion.div>
              );
            })
          ) : (
            <EmptyState
              title="No matching star cards"
              description={`No stocks found for "${keyword}". Try another keyword.`}
              action={
                <button className="btn btn-ghost" onClick={() => setKeyword("")}>
                  Clear Search
                </button>
              }
            />
          )}
        </section>
      )}

      <div className="market-footer">
        <span>Source: simulated market engine · Course project demo only</span>
        <span>
          {stocks.length} stocks · Aggregate price{" "}
          {fmtMoney(stocks.reduce((sum, stock) => sum + stock.current_price, 0))}
        </span>
      </div>
    </div>
  );
}
