import { useState } from "react";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  CircleCheck,
  CircleX,
  Download,
  Eye,
  EyeOff,
  MessageSquareText,
  MessageSquareX,
  MoreVertical,
  Package,
  Search,
  Star,
  Trash2,
  User,
} from "lucide-react";
import Seo from "../../../components/shared/Seo";
import Pagination from "../../../components/admin/Pagination";
import Dropdown, { DropdownDivider, DropdownItem } from "../../../components/admin/Dropdown";
import { CountTab, FilterButton, Pill, StatCard } from "../../../components/admin/AdminUi";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { formatDate } from "../Customers/data";
import { downloadText } from "../Orders/printDocuments";
import {
  bulkModerateAdminReviews,
  deleteAdminReview,
  exportAdminReviews,
  moderateAdminReview,
  removeAdminReviewReply,
  replyToAdminReview,
} from "../../../api/admin/reviews";
import { ConfirmDeleteDialog } from "../Shipping/ShippingDialogs";
import ReplyDialog from "./ReplyDialog";
import { Stars } from "./Stars";
import { useReviewsData } from "./useReviewsData";
import { PAGE_SIZE, RATING_FILTERS, SORTS, TABS, initials, statusPill } from "./data";

const MODERATION = {
  approve: ["Publish", CircleCheck, "published"],
  hide: ["Hide from storefront", EyeOff, "hidden"],
  reject: ["Reject", CircleX, "rejected"],
};
// Which moderation moves each status offers.
const MOVES = { pending: ["approve", "reject"], approved: ["hide"], hidden: ["approve"], rejected: ["approve"] };

function RatingDistribution({ distribution }) {
  return (
    <section className="rounded-xl border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
      <h2 className="border-b border-[#f0f1f3] px-[18px] py-4 text-[14px] font-semibold leading-[1.4] text-black">Rating distribution</h2>
      <div className="p-[18px]">
        {distribution.map((bucket) => (
          <div key={bucket.rating} className="grid grid-cols-[48px_minmax(0,1fr)_32px_40px] items-center gap-[11px] py-[7px]">
            <p className="text-[12px] font-medium leading-[1.4] text-[#575f71]">{bucket.rating} star{bucket.rating === 1 ? "" : "s"}</p>
            <div className="h-[7px] overflow-hidden rounded-full bg-[#f0f1f3]">
              <div className="h-full rounded-full bg-(--primary-color)" style={{ width: `${bucket.pct}%` }} />
            </div>
            <p className="text-right text-[14px] font-semibold leading-[1.4] text-black">{bucket.count}</p>
            <p className="text-[14px] font-medium leading-[1.4] text-[#575f71]">{bucket.pct}%</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function ReviewMenu({ review, onReply, onModerate, onRemoveReply, onDelete }) {
  const storefront = review.product_slug ? `/products/${review.product_slug}` : null;
  return (
    <Dropdown
      align="right"
      width={212}
      label={`Options for ${review.customer_name}'s review`}
      trigger={({ isOpen, toggle, ref }) => (
        <button ref={ref} type="button" onClick={toggle} aria-haspopup="menu" aria-expanded={isOpen} aria-label={`More options for ${review.customer_name}'s review`} className="flex size-[38px] cursor-pointer items-center justify-center rounded-lg text-[#48505e] transition-colors hover:bg-[#e9eaec] hover:text-black">
          <MoreVertical className="size-5" strokeWidth={2} />
        </button>
      )}
    >
      {(close) => (
        <>
          {storefront && review.status === "approved" && (
            <DropdownItem as="a" href={`${storefront}#reviews`} target="_blank" rel="noreferrer" icon={Eye} onClick={close}>View review in storefront</DropdownItem>
          )}
          <DropdownItem icon={MessageSquareText} onClick={() => { close(); onReply(review); }}>{review.reply ? "Edit reply" : "Reply"}</DropdownItem>
          {storefront && (
            <DropdownItem as="a" href={storefront} target="_blank" rel="noreferrer" icon={Package} onClick={close}>View product</DropdownItem>
          )}
          <DropdownItem as={Link} to={`/admin/customers/${review.user_id}`} icon={User} onClick={close}>View customer</DropdownItem>
          <DropdownDivider />
          {(MOVES[review.status] ?? []).map((action) => {
            const [label, Icon] = MODERATION[action];
            return (
              <DropdownItem key={action} icon={Icon} onClick={() => { close(); onModerate(review, action); }}>{label}</DropdownItem>
            );
          })}
          {review.reply && (
            <DropdownItem icon={MessageSquareX} onClick={() => { close(); onRemoveReply(review); }}>Remove reply</DropdownItem>
          )}
          <DropdownDivider />
          <DropdownItem tone="danger" icon={Trash2} onClick={() => { close(); onDelete(review); }}>Delete review</DropdownItem>
        </>
      )}
    </Dropdown>
  );
}

function ReviewCard({ review, isSelected, onSelect, ...actions }) {
  const isDraft = review.reply_status === "draft";
  return (
    <article className={`flex gap-3 px-3 py-4 sm:py-5 ${isSelected ? "bg-[#faf4eb]" : "bg-[#f5f5f5]"}`}>
      <div className="flex size-6 shrink-0 items-start justify-center pt-1">
        <input type="checkbox" aria-label={`Select ${review.customer_name}'s review`} checked={isSelected} onChange={onSelect} className="size-4 cursor-pointer accent-(--primary-color)" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <Stars rating={review.rating} />
          {review.title && <span className="text-[12px] font-medium leading-[1.4] text-[#667085]">{review.title}</span>}
          {review.status !== "approved" && <Pill {...statusPill(review.status)} />}
        </div>
        <p className="pt-1 text-[14px] font-medium leading-[1.4] break-words whitespace-pre-line text-[#475467]">{review.body}</p>
        <div className="flex flex-wrap items-center gap-x-[14px] gap-y-1.5 text-[12px] font-medium leading-[1.4] text-[#667085]">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tracking-[0.22px] text-white" style={{ backgroundImage: "linear-gradient(145deg, #cb9b4a 6%, #a66f17 94%)" }}>
              {initials(review.customer_name)}
            </span>
            <Link to={`/admin/customers/${review.user_id}`} className="truncate font-semibold text-black hover:text-(--primary-color) hover:underline">{review.customer_name}</Link>
          </span>
          <span className="max-w-[260px] truncate" title={review.product_name}>{review.product_name}</span>
          <span>{formatDate(review.created_at)}</span>
          {review.is_verified_purchase && (
            <span className="inline-flex items-center gap-1 text-[#0f9959]">
              <BadgeCheck className="size-3.5" strokeWidth={2} aria-hidden="true" />
              Verified purchase
            </span>
          )}
        </div>
        {review.reply && (
          <div className={`mt-1 rounded-r-lg border-l-[3px] bg-[#f9fafb] px-[13px] py-[11px] leading-[1.4] sm:max-w-[640px] ${isDraft ? "border-dashed border-[#9fa5b2]" : "border-(--primary-color)"}`}>
            <p className="font-['Anton'] text-[12px] text-[#a06e1c]">
              {isDraft ? "Reply draft — not published" : `Zeedara replied${review.replied_at ? ` · ${formatDate(review.replied_at)}` : ""}`}
            </p>
            <p className="text-[14px] font-medium break-words whitespace-pre-line text-[#475467]">{review.reply}</p>
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-start gap-[7px]">
        <button
          type="button"
          onClick={() => actions.onReply(review)}
          className="flex h-[34px] cursor-pointer items-center gap-[7px] rounded-[6px] border border-[#dadde2] bg-white px-3 text-[12px] font-semibold text-[#48505e] shadow-[0px_1px_1px_rgba(16,24,40,0.05)] transition-colors hover:border-[#9fa5b2] hover:text-black"
        >
          <MessageSquareText className="size-4" strokeWidth={1.75} aria-hidden="true" />
          <span className="hidden sm:inline">{review.reply ? "Edit reply" : "Reply"}</span>
        </button>
        <ReviewMenu review={review} {...actions} />
      </div>
    </article>
  );
}

function Reviews() {
  const { accessToken } = useAdminAuth();
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [rating, setRating] = useState("");
  const [sort, setSort] = useState("-created");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(() => new Set());
  const [replying, setReplying] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isBulkBusy, setIsBulkBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const filters = { q: query.trim(), tab, rating, sort };
  const { items, total, summary, tab_counts: counts, isLoading, error, reload } = useReviewsData({
    ...filters,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = (page - 1) * PAGE_SIZE;
  const [knownPageCount, setKnownPageCount] = useState(pageCount);
  if (!isLoading && pageCount !== knownPageCount) {
    setKnownPageCount(pageCount);
    if (page > pageCount) setPage(pageCount);
  }

  const resetPage = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const flash = (message, isError = false) => {
    setNotice(isError ? "" : message);
    setActionError(isError ? message : "");
  };

  const act = async (action, message) => {
    try {
      await action();
      flash(message);
      reload();
    } catch (err) {
      flash(err.message || "Something went wrong. Please try again.", true);
    }
  };

  const toggleOne = (id) =>
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allVisibleSelected = items.length > 0 && items.every((row) => selected.has(row.id));
  const toggleAll = () =>
    setSelected((previous) => {
      const next = new Set(previous);
      items.forEach((row) => (allVisibleSelected ? next.delete(row.id) : next.add(row.id)));
      return next;
    });

  const bulk = async (action) => {
    setIsBulkBusy(true);
    try {
      const { updated } = await bulkModerateAdminReviews([...selected], action, accessToken);
      flash(`${updated} review${updated === 1 ? "" : "s"} ${MODERATION[action][2]}.`);
      setSelected(new Set());
      reload();
    } catch (err) {
      flash(err.message, true);
    } finally {
      setIsBulkBusy(false);
    }
  };

  const exportCsv = async () => {
    setIsExporting(true);
    try {
      const csv = await exportAdminReviews(
        { q: filters.q || undefined, tab: tab === "all" ? undefined : tab, rating: rating || undefined, sort },
        accessToken,
      );
      downloadText(csv, "zeedara-reviews.csv");
    } catch (err) {
      flash(err.message, true);
    } finally {
      setIsExporting(false);
    }
  };

  const saveReply = async (body, publish) => {
    await replyToAdminReview(replying.id, body, publish, accessToken);
    flash(publish ? `Reply to ${replying.customer_name} published.` : `Reply to ${replying.customer_name} saved as a draft.`);
    setReplying(null);
    reload();
  };

  const confirmDelete = async () => {
    await deleteAdminReview(deleting.id, accessToken);
    flash(`${deleting.customer_name}'s review deleted.`);
    setSelected((previous) => {
      const next = new Set(previous);
      next.delete(deleting.id);
      return next;
    });
    setDeleting(null);
    reload();
  };

  const cardActions = {
    onReply: setReplying,
    onDelete: setDeleting,
    onModerate: (review, action) =>
      act(() => moderateAdminReview(review.id, action, accessToken), `${review.customer_name}'s review ${MODERATION[action][2]}.`),
    onRemoveReply: (review) => act(() => removeAdminReviewReply(review.id, accessToken), "Reply removed."),
  };

  const ratingLabel = RATING_FILTERS.find((option) => option.key === rating)?.label;
  const sortLabel = SORTS.find((option) => option.key === sort)?.label;
  const subtitle = `${summary.pending} awaiting moderation · ${summary.without_reply} published without a reply`;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Seo title="Reviews" description="Zeedara admin product reviews." noindex />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 leading-[1.4]">
          <h1 className="text-[24px] font-bold text-[#262626]">Reviews</h1>
          <p className="text-[12px] font-medium text-[#667085]">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={isExporting}
          className="flex h-10 cursor-pointer items-center justify-center gap-[7px] rounded-[2px] border border-[#dadde2] bg-white px-4 text-[14px] font-semibold text-black shadow-[0px_1px_1px_rgba(16,24,40,0.05)] transition-colors hover:border-[#9fa5b2] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Download className="size-[17px]" strokeWidth={2} />
          {isExporting ? "Exporting…" : "Export CSV"}
        </button>
      </div>

      {(notice || actionError) && (
        <p role={actionError ? "alert" : "status"} className={`px-4 py-3 text-[13px] font-medium ${actionError ? "bg-[#fae9e9] text-[#cf251f]" : "bg-[#eefeec] text-[#0f9959]"}`}>
          {actionError || notice}
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <StatCard label="Average rating" value={summary.average_rating.toFixed(2)} note={`${summary.published.toLocaleString("en-NG")} published review${summary.published === 1 ? "" : "s"}`} icon={Star} iconBg="rgba(255,105,0,0.1)" iconColor="#ff6900" />
        <StatCard label="Without a reply" value={summary.without_reply.toLocaleString("en-NG")} note="published but unanswered" icon={MessageSquareText} iconBg="#f4f3ff" iconColor="#7a5af8" />
      </div>

      <RatingDistribution distribution={summary.distribution} />

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {TABS.map((option) => (
          <CountTab key={option.key} label={option.label} count={counts[option.key]} isActive={option.key === tab} onClick={() => resetPage(setTab)(option.key)} />
        ))}
      </div>

      <div className="min-w-0 border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#f0f1f3] p-4 sm:gap-6">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 border border-[#dadde2] px-[13px] focus-within:border-(--primary-color) sm:max-w-[350px]">
            <Search className="size-5 shrink-0 text-[#9fa5b2]" strokeWidth={1.75} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search reviews"
              placeholder="Search review text, customer or product..."
              value={query}
              onChange={(event) => resetPage(setQuery)(event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-[12px] font-medium text-black placeholder:text-[#9fa5b2] focus:outline-none"
            />
          </label>
          <Dropdown
            label="Rating"
            trigger={({ isOpen, toggle, ref }) => <FilterButton label={ratingLabel} isOpen={isOpen} toggle={toggle} buttonRef={ref} className="min-w-[136px]" />}
          >
            {(close) =>
              RATING_FILTERS.map((option) => (
                <DropdownItem key={option.key || "any"} tone="strong" selected={option.key === rating} onClick={() => { resetPage(setRating)(option.key); close(); }}>
                  {option.label}
                </DropdownItem>
              ))
            }
          </Dropdown>
          <Dropdown
            label="Sort"
            trigger={({ isOpen, toggle, ref }) => <FilterButton label={`Sort: ${sortLabel}`} isOpen={isOpen} toggle={toggle} buttonRef={ref} className="min-w-[170px]" />}
          >
            {(close) =>
              SORTS.map((option) => (
                <DropdownItem key={option.key} tone="strong" selected={option.key === sort} onClick={() => { resetPage(setSort)(option.key); close(); }}>
                  {option.label}
                </DropdownItem>
              ))
            }
          </Dropdown>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 px-4 pt-4 text-[12px] font-semibold">
            <label className="flex cursor-pointer items-center gap-2 pl-3 text-[#48505e]">
              <input type="checkbox" checked={allVisibleSelected} onChange={toggleAll} className="size-4 cursor-pointer accent-(--primary-color)" />
              Select page
            </label>
            {selected.size > 0 && (
              <>
                <span className="text-[#865c18]">
                  {selected.size} selected ·{" "}
                  <button type="button" onClick={() => setSelected(new Set())} className="cursor-pointer underline">clear</button>
                </span>
                {["approve", "hide", "reject"].map((action) => {
                  const [label, Icon] = MODERATION[action];
                  return (
                    <button
                      key={action}
                      type="button"
                      onClick={() => bulk(action)}
                      disabled={isBulkBusy}
                      className="flex h-8 cursor-pointer items-center gap-1.5 rounded-[2px] border border-[#dadde2] bg-white px-2.5 text-[#48505e] transition-colors hover:border-[#9fa5b2] hover:text-black disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                      {action === "hide" ? "Hide" : label}
                    </button>
                  );
                })}
              </>
            )}
          </div>
        )}

        <div className="flex flex-col gap-5 p-4">
          {isLoading ? (
            <p className="py-16 text-center text-[14px] text-[#828a9b]">Loading reviews…</p>
          ) : error ? (
            <p className="py-16 text-center text-[14px] text-[#cf251f]">{error} <button type="button" onClick={reload} className="cursor-pointer font-semibold underline">Try again</button></p>
          ) : items.length === 0 ? (
            <p className="py-16 text-center text-[14px] text-[#828a9b]">No reviews match these filters.</p>
          ) : (
            items.map((review) => (
              <ReviewCard key={review.id} review={review} isSelected={selected.has(review.id)} onSelect={() => toggleOne(review.id)} {...cardActions} />
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#f0f1f3] px-4 py-3">
          <p className="text-[12px] font-medium text-[#828a9b]">
            Showing <span className="font-semibold text-black">{total === 0 ? 0 : start + 1}–{Math.min(start + PAGE_SIZE, total)}</span> of{" "}
            <span className="font-semibold text-black">{total}</span>
          </p>
          <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
        </div>
      </div>

      {replying && <ReplyDialog review={replying} onClose={() => setReplying(null)} onSave={saveReply} />}
      {deleting && (
        <ConfirmDeleteDialog
          title="Delete review"
          message={`Delete ${deleting.customer_name}'s ${deleting.rating}-star review of ${deleting.product_name}? It disappears from the storefront and can't be restored.`}
          confirmLabel="Delete review"
          onClose={() => setDeleting(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}

export default Reviews;
