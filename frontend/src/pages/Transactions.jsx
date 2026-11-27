import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDownRight,
  ArrowUpRight,
  History,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import api, { errorMessage } from "../api";
import EmptyState from "../components/EmptyState";
import Loader from "../components/Loader";
import { cx, fmtDate, fmtMoney, fmtShares } from "../utils/format";

const FILTERS = [
  { value: "", label: "All" },
  { value: "BUY", label: "Buy" },
  { value: "SELL", label: "Sell" },
];

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [filter, setFilter] = useState("");
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const timer = window.setTimeout(() => {
      api
        .get("/transactions", {
          params: { type: filter || undefined, q: keyword || undefined, limit: 100 },
        })
        .then(({ data }) => {
          if (!alive) return;
          setTransactions(data.transactions || []);
          setSummary(data.summary);
          setError("");
        })
        .catch((err) => {
          if (alive) setError(errorMessage(err));
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
    }, keyword ? 280 : 0);

    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [filter, keyword]);

  return (
    <div className="transactions-page">
      <section className="page-intro">
        <div>
          <span className="eyebrow">
            <Sparkles size={13} />
            MAGIC LEDGER
          </span>
          <h1>Transaction History</h1>
          <p>The star ledger records every buy and sell. Magic never lies.</p>
        </div>
        <div className="intro-quick">
          <span className="mini-stat">
            <small>TRADES</small>
            <strong>{summary?.total_count || 0}</strong>
          </span>
          <span className="mini-stat">
            <small>BOUGHT</small>
            <strong>{fmtMoney(summary?.buy_amount)}</strong>
          </span>
          <span className="mini-stat">
            <small>SOLD</small>
            <strong>{fmtMoney(summary?.sell_amount)}</strong>
          </span>
        </div>
      </section>

      <div className="ledger-toolbar panel">
        <div className="filter-tabs">
          {FILTERS.map((item) => (
            <button
              type="button"
              key={item.value || "all"}
              className={cx("filter-tab", filter === item.value && "is-active")}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="search-box search-box--compact">
          <Search size={15} />
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Search by symbol or company"
            aria-label="Search transactions"
          />
          {keyword ? (
            <button
              type="button"
              className="search-clear"
              onClick={() => setKeyword("")}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <div className="panel page-loading">
          <Loader label="Opening the star ledger" />
        </div>
      ) : error ? (
        <div className="panel page-loading">
          <EmptyState
            title="Ledger unavailable"
            description={error}
            action={
              <button className="btn btn-primary" onClick={() => window.location.reload()}>
                Reconnect
              </button>
            }
          />
        </div>
      ) : transactions.length ? (
        <section className="panel ledger-panel">
          <div className="ledger-row ledger-row--head">
            <span>Time</span>
            <span>Type</span>
            <span>Stock</span>
            <span>Qty</span>
            <span>Price</span>
            <span className="align-right">Amount</span>
          </div>
          {transactions.map((txn, index) => {
            const buy = txn.type === "BUY";
            return (
              <motion.div
                className="ledger-row"
                key={txn.transaction_id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index * 0.035, 0.35) }}
              >
                <span className="ledger-date">{fmtDate(txn.date, true)}</span>
                <span className={cx("type-badge", buy ? "is-buy" : "is-sell")}>
                  {buy ? <ArrowDownRight size={13} /> : <ArrowUpRight size={13} />}
                  {buy ? "Buy" : "Sell"}
                </span>
                <div className="stock-cell">
                  <span className={cx("txn-icon txn-icon--sm", buy ? "is-buy" : "is-sell")}>
                    <History size={14} />
                  </span>
                  <span className="stock-copy">
                    <strong>{txn.symbol}</strong>
                    <small>{txn.stock_name}</small>
                  </span>
                </div>
                <span className="num-cell">{fmtShares(txn.quantity)}</span>
                <span className="num-cell muted">{fmtMoney(txn.price)}</span>
                <span
                  className={cx(
                    "ledger-amount",
                    buy ? "is-buy" : "is-sell"
                  )}
                >
                  {buy ? "-" : "+"}
                  {fmtMoney(txn.amount)}
                </span>
              </motion.div>
            );
          })}
        </section>
      ) : (
        <section className="panel page-loading">
          <EmptyState
            title={keyword || filter ? "No matching transactions" : "No transactions yet"}
            description={
              keyword || filter
                ? "Try another filter or keyword."
                : "Your first trade will be written here automatically."
            }
            action={
              keyword || filter ? (
                <button
                  className="btn btn-ghost"
                  onClick={() => {
                    setFilter("");
                    setKeyword("");
                  }}
                >
                  Reset Filters
                </button>
              ) : null
            }
          />
        </section>
      )}

      <div className="ledger-foot">
        <span>Latest 100 records · newest first</span>
        <span>
          BUY {summary?.buy_count || 0} / SELL {summary?.sell_count || 0}
        </span>
      </div>
    </div>
  );
}
