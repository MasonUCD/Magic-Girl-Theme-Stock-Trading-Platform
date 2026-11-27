import { Zap } from "lucide-react";
import { fmtMoney, fmtPercent } from "../utils/format";

export default function MarketTicker({ stocks = [] }) {
  if (!stocks.length) return null;
  const loop = [...stocks, ...stocks];

  return (
    <div className="market-ticker">
      <span className="ticker-label">
        <Zap size={12} />
        LIVE
      </span>
      <div className="ticker-window">
        <div className="ticker-track">
          {loop.map((stock, index) => {
            const up = Number(stock.change_pct) >= 0;
            return (
              <span className="ticker-item" key={`${stock.stock_id}-${index}`}>
                <b>{stock.symbol}</b>
                <em>{fmtMoney(stock.current_price)}</em>
                <i className={up ? "is-up" : "is-down"}>
                  {up ? "▲" : "▼"} {fmtPercent(stock.change_pct)}
                </i>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
