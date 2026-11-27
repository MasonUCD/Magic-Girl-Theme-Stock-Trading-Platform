import { useEffect, useRef, useState } from "react";
import { cx, fmtMoney } from "../utils/format";

export default function LivePrice({ value, className = "" }) {
  const previous = useRef(value);
  const [flash, setFlash] = useState(null);

  useEffect(() => {
    const previousValue = previous.current;
    previous.current = value;

    if (value === previousValue) return undefined;

    setFlash(value > previousValue ? "up" : "down");
    const timer = window.setTimeout(() => setFlash(null), 850);
    return () => window.clearTimeout(timer);
  }, [value]);

  return (
    <span className={cx("live-price", flash && `is-${flash}`, className)}>
      {fmtMoney(value)}
    </span>
  );
}
