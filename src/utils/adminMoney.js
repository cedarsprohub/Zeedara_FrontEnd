import { formatCurrency, toAmount } from "./formatCurrency";
import { formatNairaShort } from "../pages/Admin/Dashboard/formatNairaShort";

// Admin console money formatting. Every amount from the API is in NGN; an
// admin may choose to *view* the console in another currency, converted with
// the admin-maintained rates under Settings › Payments (NGN per 1 unit).

const LOCALES = { USD: "en-US", GBP: "en-GB", EUR: "en-IE" };

// A positive, finite rate or null.
export function parseRate(value) {
  if (value === null || value === undefined || value === "") return null;
  const rate = Number(value);
  return Number.isFinite(rate) && rate > 0 ? rate : null;
}

function formatNgnRate(rate) {
  return `₦${rate.toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;
}

// { currency, rate, converted, note, format, formatShort, convert }.
// Falls back to NGN when the preference is NGN or no usable rate is known.
export function createMoneyFormatter(preferred = "NGN", rates = null) {
  const rate = preferred && preferred !== "NGN" ? parseRate(rates?.[preferred]) : null;
  const converted = rate !== null;
  const currency = converted ? preferred : "NGN";
  const locale = LOCALES[currency] ?? "en-US";

  const convert = (amountNgn) => {
    const amount = toAmount(amountNgn);
    return converted ? amount / rate : amount;
  };

  // opts.decimals: fraction digits for converted amounts (default 2).
  const format = (amountNgn, opts = {}) => {
    if (!converted) return formatCurrency(toAmount(amountNgn));
    const digits = opts.decimals ?? 2;
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(convert(amountNgn));
  };

  // Compact form for KPIs, chart axes and tight cells: ₦7.5M / $4.8K.
  const formatShort = (amountNgn) => {
    if (!converted) return formatNairaShort(toAmount(amountNgn));
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(convert(amountNgn));
  };

  const note = converted
    ? `Shown in ${currency} at ${formatNgnRate(rate)}/${currency} — amounts are charged in NGN`
    : "";

  return { currency, preferred, rate, converted, note, convert, format, formatShort };
}
