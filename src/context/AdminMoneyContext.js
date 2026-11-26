import { createContext, useContext } from "react";
import { createMoneyFormatter } from "../utils/adminMoney";

export const AdminMoneyContext = createContext(null);

// Outside the provider (or before it has loaded) everything is plain NGN.
const NGN_ONLY = {
  ...createMoneyFormatter("NGN"),
  rates: null,
  ratesUpdatedAt: null,
  missingRate: false,
  setRates: () => {},
  setDisplayCurrency: () => {},
};

// The one admin money formatter: format(amountNgn, opts) / formatShort(amountNgn)
// in the signed-in admin's display currency, plus `note` for the hint shown
// next to converted figures. Inputs and CSV exports stay in NGN.
export function useAdminMoney() {
  return useContext(AdminMoneyContext) ?? NGN_ONLY;
}
