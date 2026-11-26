import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminMoneyContext } from "./AdminMoneyContext.js";
import { useAdminAuth } from "./AdminAuthContext.js";
import { getAdminPreferences } from "../api/admin/account";
import { getAdminCurrencyRates } from "../api/admin/currency";
import { createMoneyFormatter, parseRate } from "../utils/adminMoney";

// Loads the signed-in admin's display currency and the store's exchange rates
// once per session. The preference lives on the AdminAuth `admin` object once
// Account › Preferences saves it (updateAdmin), so a change re-renders the
// whole console straight away; until then the fetched preference is used.
export function AdminMoneyProvider({ children }) {
  const { admin, accessToken, updateAdmin } = useAdminAuth();
  const adminId = admin?.id ?? null;
  const [loaded, setLoaded] = useState({ adminId: null, currency: null, rates: null, updatedAt: null });

  useEffect(() => {
    if (!adminId || !accessToken) return undefined;
    let active = true;
    Promise.allSettled([getAdminPreferences(accessToken), getAdminCurrencyRates(accessToken)]).then(
      ([prefs, rates]) => {
        if (!active) return;
        const currency = prefs.status === "fulfilled" ? prefs.value?.display_currency ?? null : null;
        setLoaded({
          adminId,
          currency,
          rates: rates.status === "fulfilled" ? rates.value?.rates ?? null : null,
          updatedAt: rates.status === "fulfilled" ? rates.value?.updated_at ?? null : null,
        });
        if (currency) {
          updateAdmin({ display_currency: currency });
        }
      },
    );
    return () => {
      active = false;
    };
    // Once per signed-in admin; a refreshed access token is the same session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminId]);

  // Settings › Payments saves new rates through here.
  const setRates = useCallback(
    (rates, updatedAt) => setLoaded((current) => ({ ...current, rates, updatedAt: updatedAt ?? null })),
    [],
  );

  // Account › Preferences calls this alongside updateAdmin, so the choice
  // also survives a later /users/me refresh replacing the `admin` object.
  const setDisplayCurrency = useCallback(
    (currency) => setLoaded((current) => ({ ...current, currency })),
    [],
  );

  const stale = loaded.adminId !== adminId;
  const preferred = admin?.display_currency ?? (stale ? null : loaded.currency) ?? "NGN";
  const rates = stale ? null : loaded.rates;
  const ratesUpdatedAt = stale ? null : loaded.updatedAt;

  const value = useMemo(() => {
    const formatter = createMoneyFormatter(preferred, rates);
    return {
      ...formatter,
      rates,
      ratesUpdatedAt,
      // Chose a foreign currency, rates have loaded, but none is set for it.
      missingRate: preferred !== "NGN" && rates !== null && parseRate(rates[preferred]) === null,
      setRates,
      setDisplayCurrency,
    };
  }, [preferred, rates, ratesUpdatedAt, setRates, setDisplayCurrency]);

  return <AdminMoneyContext.Provider value={value}>{children}</AdminMoneyContext.Provider>;
}
