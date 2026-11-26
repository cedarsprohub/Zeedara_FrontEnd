import { Link, Route, Routes, useLocation } from "react-router-dom";
import WigRequests from "./WigRequests";
import WigRequestPanel from "./WigRequestPanel";
import QuoteRequests from "./QuoteRequests";
import EnquiryPanel from "./EnquiryPanel";
import { LIST_ROUTE, QUOTES_ROUTE } from "./data";
import MoneyNote from "../../../components/admin/MoneyNote";

// Customer Hair: the custom wig request queue (/admin/custom-hair, table or
// board, with the request panel at /admin/custom-hair/:requestId) and the
// wholesale / partnership quote enquiries (/admin/custom-hair/quotes, panel at
// /admin/custom-hair/quotes/:enquiryId).
function SectionNav() {
  const { pathname } = useLocation();
  const onQuotes = pathname.startsWith(QUOTES_ROUTE);
  const linkCls = (isActive) =>
    `-mb-px border-b-2 px-1 pb-2.5 text-[14px] font-semibold transition-colors ${
      isActive ? "border-(--primary-color) text-(--primary-color)" : "border-transparent text-[#667085] hover:text-black"
    }`;
  return (
    <nav aria-label="Customer Hair sections" className="flex gap-6 border-b border-[#f0f1f3]">
      <Link to={LIST_ROUTE} aria-current={!onQuotes ? "page" : undefined} className={linkCls(!onQuotes)}>
        Wig requests
      </Link>
      <Link to={QUOTES_ROUTE} aria-current={onQuotes ? "page" : undefined} className={linkCls(onQuotes)}>
        Quote requests
      </Link>
    </nav>
  );
}

function AdminCustomHair() {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <SectionNav />
      <MoneyNote className="-mt-3" />
      <Routes>
        <Route path="quotes" element={<QuoteRequests />}>
          <Route path=":enquiryId" element={<EnquiryPanel />} />
        </Route>
        <Route element={<WigRequests />}>
          <Route index element={null} />
          <Route path=":requestId" element={<WigRequestPanel />} />
        </Route>
      </Routes>
    </div>
  );
}

export default AdminCustomHair;
