import { Info } from "lucide-react";
import { useAdminMoney } from "../../context/AdminMoneyContext.js";

// "Shown in USD at ₦1,550/USD — amounts are charged in NGN". Renders nothing
// while the console is showing plain NGN.
function MoneyNote({ className = "" }) {
  const { converted, note } = useAdminMoney();
  if (!converted) return null;
  return (
    <p className={`flex items-center gap-1.5 text-[12px] font-medium text-[#828a9b] ${className}`}>
      <Info className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{note}</span>
    </p>
  );
}

export default MoneyNote;
