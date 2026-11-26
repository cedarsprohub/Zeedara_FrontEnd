import { adminRequest } from "./client";

// Admin-maintained exchange rates for the console's display currency:
// { base: "NGN", rates: { USD: "1550" | null, GBP, EUR }, updated_at }.
// Rates are NGN per 1 unit of the foreign currency; null = not set.
export function getAdminCurrencyRates(token) {
  return adminRequest("/api/v1/admin/currency", { token });
}

// Settings › Payments "Currency & exchange rates" (settings.write).
// rates: { USD: "1550" | null, … }. Returns the full settings envelope.
export function updateAdminCurrencyRates(rates, token) {
  return adminRequest("/api/v1/admin/settings/currency", {
    method: "PATCH",
    body: { rates },
    token,
  });
}
