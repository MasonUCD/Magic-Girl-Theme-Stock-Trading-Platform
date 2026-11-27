const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const pad = (value) => String(value).padStart(2, "0");

export function fmtMoney(value, digits = 2) {
  const number = Number(value) || 0;
  const sign = number < 0 ? "-" : "";
  return `${sign}$${Math.abs(number).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

export function fmtNumber(value, digits = 0) {
  const number = Number(value) || 0;
  return number.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function fmtPercent(value, digits = 2) {
  const number = Number(value) || 0;
  return `${number >= 0 ? "+" : ""}${number.toFixed(digits)}%`;
}

export function fmtShares(value) {
  const number = Number(value) || 0;
  return `${fmtNumber(number)} ${number === 1 ? "share" : "shares"}`;
}

export function fmtDate(value, withYear = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const suffix = withYear ? `, ${date.getFullYear()}` : "";
  return `${MONTHS[date.getMonth()]} ${pad(date.getDate())}${suffix} · ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function fmtClock(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function fmtDay(date) {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}

export function initials(value = "") {
  return value.trim().slice(0, 1).toUpperCase() || "S";
}

export function cx(...values) {
  return values.filter(Boolean).join(" ");
}
