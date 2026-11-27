import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  Loader2,
  Minus,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import api, { errorMessage } from "../api";
import EmptyState from "../components/EmptyState";
import LivePrice from "../components/LivePrice";
import Loader from "../components/Loader";
import MagicCircle from "../components/MagicCircle";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { cx, fmtMoney, fmtPercent, fmtShares } from "../utils/format";

const SIGILS = ["#ff7eb6", "#ffd479", "#74f0ff", "#a78bfa", "#5ef2c0"];

export default function Trade() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, patchBalance } = useAuth();

  const [stocks, setStocks] = useState([]);
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stockId, setStockId] = useState(() => {
    const value = Number(searchParams.get("stock"));
    return Number.isFinite(value) && value > 0 ? value : null;
  });
  const [side, setSide] = useState(() =>
    searchParams.get("side") === "SELL" ? "SELL" : "BUY"
  );
  const [quantity, setQuantity] = useState("");
  const [pickerQuery, setPickerQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const loadStocks = async () => {
    const { data } = await api.get("/stocks");
    setStocks(data.stocks || []);
    return data.stocks || [];
  };

  const loadPortfolio = async () => {
    const { data } = await api.get("/portfolio");
    setPortfolio(data);
    return data;
  };

  useEffect(() => {
    let alive = true;
    Promise.all([api.get("/stocks"), api.get("/portfolio")])
      .then(([market, wallet]) => {
        if (!alive) return;
        setStocks(market.data.stocks || []);
        setPortfolio(wallet.data);
      })
      .catch((err) => {
        if (alive) toast.error("Load failed", errorMessage(err));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadStocks().catch(() => {});
      }
    }, 8000);

    return () => {
      alive = false;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!stocks.length) return;
    const valid = stocks.some((stock) => stock.stock_id === stockId);
    if (!valid) {
      setStockId(stocks[0].stock_id);
      setQuantity("");
    }
  }, [stocks, stockId]);

  const ownedMap = useMemo(() => {
    const map = {};
    (portfolio?.holdings || []).forEach((holding) => {
      map[holding.stock_id] = holding.quantity;
    });
    return map;
  }, [portfolio]);

  const selected = stocks.find((stock) => stock.stock_id === stockId) || null;
  const owned = selected ? ownedMap[selected.stock_id] || 0 : 0;
  const price = Number(selected?.current_price) || 0;
  const balance = Number(user?.balance) || 0;
  const maxQty =
    side === "BUY"
      ? price > 0
        ? Math.floor(balance / price)
        : 0
      : owned;
  const qtyNum = parseInt(quantity, 10) || 0;
  const total = qtyNum * price;
  const projectedBalance = side === "BUY" ? balance - total : balance + total;
  const projectedHolding = side === "BUY" ? owned + qtyNum : owned - qtyNum;

  const filteredStocks = stocks.filter((stock) => {
    const query = pickerQuery.trim().toLowerCase();
    if (!query) return true;
    return (
      stock.symbol.toLowerCase().includes(query) ||
      stock.stock_name.toLowerCase().includes(query)
    );
  });

  const canSubmit =
    Boolean(selected) &&
    qtyNum > 0 &&
    qtyNum <= maxQty &&
    (side === "BUY" ? total <= balance : qtyNum <= owned);

  const selectStock = (id) => {
    setStockId(id);
    setQuantity("");
  };

  const switchSide = (next) => {
    setSide(next);
    setQuantity("");
  };

  const setQuick = (percent) => {
    if (maxQty <= 0) {
      setQuantity("");
      return;
    }
    const target =
      percent === 100
        ? maxQty
        : Math.max(1, Math.floor((maxQty * percent) / 100));
    setQuantity(String(Math.min(target, maxQty)));
  };

  const step = (delta) => {
    const next = Math.min(1000000, Math.max(0, qtyNum + delta));
    setQuantity(next ? String(next) : "");
  };

  const openConfirm = () => {
    if (!selected) return;
    if (qtyNum <= 0) {
      toast.error("Invalid quantity", "Enter the number of shares to trade.");
      return;
    }
    if (side === "BUY" && total > balance) {
      toast.error("Insufficient funds", "Your balance cannot cover this purchase.");
      return;
    }
    if (side === "SELL" && qtyNum > owned) {
      toast.error("Insufficient holdings", `You currently hold ${fmtShares(owned)}.`);
      return;
    }
    setResult(null);
    setModalOpen(true);
  };

  const submitOrder = async () => {
    if (!selected || !canSubmit || submitting) return;
    setSubmitting(true);
    try {
      const { data } = await api.post("/orders", {
        stock_id: selected.stock_id,
        order_type: side,
        quantity: qtyNum,
      });
      setResult(data);
      patchBalance(data.balance);
      toast.success("Trade complete", data.message);
      setQuantity("");
      loadPortfolio().catch(() => {});
    } catch (err) {
      toast.error("Trade failed", errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const closeModal = () => {
    if (submitting) return;
    setModalOpen(false);
    setResult(null);
  };

  if (loading) {
    return (
      <div className="panel page-loading">
        <Loader label="Preparing the trading desk" />
      </div>
    );
  }

  return (
    <div className="trade-page">
      <section className="page-intro">
        <div>
          <span className="eyebrow">
            <Sparkles size={13} />
            MAGIC TRADING DESK
          </span>
          <h1>Buy / Sell</h1>
          <p>Choose a stock, enter a quantity, and let the magic circle execute your order.</p>
        </div>
        <div className="intro-quick">
          <span className="mini-stat">
            <small>AVAILABLE CASH</small>
            <strong>{fmtMoney(balance)}</strong>
          </span>
          <span className="mini-stat">
            <small>POSITIONS</small>
            <strong>{portfolio?.holdings_count || 0}</strong>
          </span>
        </div>
      </section>

      <div className="trade-grid">
        <aside className="panel trade-picker">
          <header className="panel-head">
            <div>
              <span className="eyebrow">SELECT STOCK</span>
              <h3>Choose a Stock</h3>
            </div>
            <span className="panel-badge">{stocks.length} stocks</span>
          </header>

          <div className="search-box search-box--compact">
            <Search size={15} />
            <input
              value={pickerQuery}
              onChange={(event) => setPickerQuery(event.target.value)}
              placeholder="Search symbol or name"
              aria-label="Search stocks"
            />
            {pickerQuery ? (
              <button
                type="button"
                className="search-clear"
                onClick={() => setPickerQuery("")}
                aria-label="Clear"
              >
                <X size={14} />
              </button>
            ) : null}
          </div>

          <div className="picker-list">
            {filteredStocks.length ? (
              filteredStocks.map((stock, index) => {
                const isActive = stock.stock_id === stockId;
                const shares = ownedMap[stock.stock_id] || 0;
                return (
                  <button
                    type="button"
                    key={stock.stock_id}
                    className={cx("picker-item", isActive && "is-active")}
                    onClick={() => selectStock(stock.stock_id)}
                  >
                    <span
                      className="stock-sigil stock-sigil--sm"
                      style={{ "--sigil": SIGILS[index % SIGILS.length] }}
                    >
                      {stock.symbol.slice(0, 1)}
                    </span>
                    <span className="picker-copy">
                      <strong>{stock.symbol}</strong>
                      <small>{stock.stock_name}</small>
                    </span>
                    <span className="picker-price">
                      <strong>{fmtMoney(stock.current_price)}</strong>
                      <small className={stock.change_pct >= 0 ? "is-up" : "is-down"}>
                        {fmtPercent(stock.change_pct)}
                      </small>
                    </span>
                    {shares > 0 ? <span className="picker-owned">{shares}</span> : null}
                  </button>
                );
              })
            ) : (
              <div className="picker-empty">No matching stocks</div>
            )}
          </div>
        </aside>

        {selected ? (
          <section className="panel trade-ticket">
            <div className="side-tabs">
              <button
                type="button"
                className={cx("side-tab", side === "BUY" && "is-active is-buy")}
                onClick={() => switchSide("BUY")}
              >
                {side === "BUY" ? (
                  <motion.span
                    layoutId="trade-side-pill"
                    className="side-pill side-pill--buy"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                ) : null}
                <span>BUY ORDER</span>
              </button>
              <button
                type="button"
                className={cx("side-tab", side === "SELL" && "is-active is-sell")}
                onClick={() => switchSide("SELL")}
              >
                {side === "SELL" ? (
                  <motion.span
                    layoutId="trade-side-pill"
                    className="side-pill side-pill--sell"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                ) : null}
                <span>SELL ORDER</span>
              </button>
            </div>

            <div className="ticket-stock">
              <div className="ticket-stock-id">
                <span
                  className="stock-sigil"
                  style={{
                    "--sigil":
                      SIGILS[
                        Math.max(
                          0,
                          stocks.findIndex((stock) => stock.stock_id === selected.stock_id)
                        ) % SIGILS.length
                      ],
                  }}
                >
                  {selected.symbol.slice(0, 1)}
                </span>
                <span className="ticket-stock-copy">
                  <strong>{selected.symbol}</strong>
                  <small>{selected.stock_name}</small>
                  <span className="market-chip">{selected.market || "NASDAQ"}</span>
                </span>
              </div>
              <div className="ticket-price">
                <LivePrice value={selected.current_price} />
                <span className={selected.change_pct >= 0 ? "is-up" : "is-down"}>
                  {selected.change_pct >= 0 ? (
                    <ArrowUpRight size={14} />
                  ) : (
                    <ArrowDownRight size={14} />
                  )}
                  {fmtPercent(selected.change_pct)}
                </span>
              </div>
            </div>

            <div className="ticket-divider" />

            <div className="ticket-section">
              <div className="ticket-label">
                <span>QUANTITY</span>
                <span className={side === "BUY" ? "is-buy" : "is-sell"}>
                  {side === "BUY"
                    ? `Available ${fmtMoney(balance)} · Max ${fmtShares(maxQty)}`
                    : `You hold ${fmtShares(owned)}`}
                </span>
              </div>

              <div className="qty-control">
                <button type="button" onClick={() => step(-1)} aria-label="Decrease quantity">
                  <Minus size={16} />
                </button>
                <input
                  value={quantity}
                  onChange={(event) =>
                    setQuantity(event.target.value.replace(/[^\d]/g, "").slice(0, 7))
                  }
                  inputMode="numeric"
                  placeholder="0"
                  aria-label="Share quantity"
                />
                <button type="button" onClick={() => step(1)} aria-label="Increase quantity">
                  <Plus size={16} />
                </button>
              </div>

              <div className="quick-row">
                {[25, 50, 75, 100].map((percent) => (
                  <button
                    type="button"
                    key={percent}
                    className="quick-chip"
                    onClick={() => setQuick(percent)}
                    disabled={maxQty <= 0}
                  >
                    {percent === 100 ? "ALL" : `${percent}%`}
                  </button>
                ))}
              </div>
            </div>

            <div className="ticket-summary">
              <div className="summary-row">
                <span>Price per Share</span>
                <strong>{fmtMoney(price)}</strong>
              </div>
              <div className="summary-row">
                <span>Quantity</span>
                <strong>{fmtShares(qtyNum)}</strong>
              </div>
              <div className="summary-row">
                <span>Fee</span>
                <strong className="is-up">$0.00</strong>
              </div>
              <div className="summary-row summary-row--total">
                <span>{side === "BUY" ? "Estimated Cost" : "Estimated Proceeds"}</span>
                <strong className={side === "BUY" ? "is-buy" : "is-sell"}>
                  {fmtMoney(total)}
                </strong>
              </div>
              <div className="summary-row summary-row--muted">
                <span>Balance After</span>
                <span>{fmtMoney(projectedBalance)}</span>
              </div>
              <div className="summary-row summary-row--muted">
                <span>Position After</span>
                <span>{fmtShares(Math.max(0, projectedHolding))}</span>
              </div>
            </div>

            <button
              type="button"
              className={cx("btn btn-trade", side === "BUY" ? "btn-buy-solid" : "btn-sell-solid")}
              disabled={!canSubmit || submitting}
              onClick={openConfirm}
            >
              <ArrowLeftRight size={17} />
              {side === "BUY" ? "Confirm Buy" : "Confirm Sell"}
            </button>
            <p className="ticket-hint">
              Simulated trade · Price is locked when the magic circle confirms
            </p>
          </section>
        ) : (
          <section className="panel page-loading">
            <EmptyState
              title="No stocks available"
              description="There are no tradable stocks in the market yet."
            />
          </section>
        )}
      </div>

      {createPortal(
        <AnimatePresence>
          {modalOpen ? (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
          >
            <motion.div
              className="modal-card panel"
              initial={{ opacity: 0, y: 30, scale: 0.94, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: 20, scale: 0.96, filter: "blur(6px)" }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              onClick={(event) => event.stopPropagation()}
            >
              {!result ? (
                <>
                  <div className="modal-head">
                    <div>
                      <span className="eyebrow">CONFIRM ORDER</span>
                      <h3>Confirm Magic Trade</h3>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={closeModal}
                      aria-label="Close"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="modal-stock">
                    <span className="stock-sigil">{selected.symbol.slice(0, 1)}</span>
                    <div>
                      <strong>{selected.symbol}</strong>
                      <small>{selected.stock_name}</small>
                    </div>
                    <span className={cx("order-side", side === "BUY" ? "is-buy" : "is-sell")}>
                      {side === "BUY" ? "BUY" : "SELL"}
                    </span>
                  </div>

                  <div className="modal-summary">
                    <div>
                      <span>Price</span>
                      <strong>{fmtMoney(price)}</strong>
                    </div>
                    <div>
                      <span>Quantity</span>
                      <strong>{fmtShares(qtyNum)}</strong>
                    </div>
                    <div>
                      <span>{side === "BUY" ? "Total Cost" : "Total Proceeds"}</span>
                      <strong className={side === "BUY" ? "is-buy" : "is-sell"}>
                        {fmtMoney(total)}
                      </strong>
                    </div>
                  </div>

                  <p className="modal-note">
                    Confirming will execute at the current market price and write this
                    trade to the star ledger.
                  </p>

                  <div className="modal-actions">
                    <button type="button" className="btn btn-ghost" onClick={closeModal}>
                      Cancel
                    </button>
                    <button
                      type="button"
                      className={cx(
                        "btn",
                        side === "BUY" ? "btn-buy-solid" : "btn-sell-solid"
                      )}
                      onClick={submitOrder}
                      disabled={submitting}
                    >
                      {submitting ? <Loader2 size={16} className="spin" /> : <Check size={16} />}
                      {submitting ? "Casting spell..." : "Execute Trade"}
                    </button>
                  </div>
                </>
              ) : (
                <div className="trade-success">
                  <div className="success-sigil">
                    <MagicCircle size={200} />
                    <span className="success-check">
                      <Check size={30} />
                    </span>
                  </div>
                  <span className="eyebrow">TRANSACTION SEALED</span>
                  <h3>Trade Successful</h3>
                  <p>{result.message}</p>

                  <div className="success-grid">
                    <div>
                      <span>Stock</span>
                      <strong>{result.order.symbol}</strong>
                    </div>
                    <div>
                      <span>Side</span>
                      <strong>{result.order.order_type === "BUY" ? "Buy" : "Sell"}</strong>
                    </div>
                    <div>
                      <span>Quantity</span>
                      <strong>{fmtShares(result.order.quantity)}</strong>
                    </div>
                    <div>
                      <span>Amount</span>
                      <strong>{fmtMoney(result.order.total_amount)}</strong>
                    </div>
                  </div>

                  <div className="success-balance">
                    <span>Available Balance</span>
                    <strong>{fmtMoney(result.balance)}</strong>
                  </div>

                  <div className="modal-actions">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        closeModal();
                        navigate("/portfolio");
                      }}
                    >
                      View Portfolio
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        closeModal();
                        navigate("/transactions");
                      }}
                    >
                      History
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={closeModal}
                    >
                      Trade Again
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
          ) : null}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
