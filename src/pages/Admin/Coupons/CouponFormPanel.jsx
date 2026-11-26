import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronDown, Save, Trash2, X } from "lucide-react";
import { SlideOver } from "../../../components/admin/SlideOver";
import { useSlideOver } from "../../../components/admin/useSlideOver";
import Dropdown, { DropdownDivider, DropdownItem } from "../../../components/admin/Dropdown";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { listCategories } from "../../../api/catalog";
import { createAdminCoupon, deleteAdminCoupon, getAdminCoupon, updateAdminCoupon } from "../../../api/admin/coupons";
import { formatAmount, toAmount } from "../../../utils/formatCurrency";
import { DeleteCouponDialog } from "./DeleteCouponDialog";
import { DISCOUNT_TYPES, discountTypeLabel, formatCount, generateCode, shortDate } from "./data";

const SAMPLE_BASKET = 200000;
const CODE_PATTERN = /^[A-Za-z0-9]+$/;

// <input type="date"> works in local "YYYY-MM-DD"; the API in ISO instants.
const pad = (n) => String(n).padStart(2, "0");
function toDateInput(value) {
  if (!value) return "";
  const date = new Date(value);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
const startOfDay = (day) => new Date(`${day}T00:00:00`);
const endOfDay = (day) => new Date(`${day}T23:59:59`);

const blankForm = () => ({
  code: "",
  description: "",
  discount_type: "PERCENTAGE",
  discount_value: "",
  min_order_amount: "",
  scope: "ALL_PRODUCTS",
  category_ids: [],
  max_uses: "",
  per_user_limit: "",
  starts_on: toDateInput(new Date()),
  ends_on: "",
});

function formFromCoupon(coupon) {
  return {
    code: coupon.code,
    description: coupon.description ?? "",
    discount_type: coupon.discount_type,
    discount_value: coupon.discount_type === "FREE_SHIPPING" ? "" : String(toAmount(coupon.discount_value)),
    min_order_amount: toAmount(coupon.min_order_amount) ? String(toAmount(coupon.min_order_amount)) : "",
    scope: coupon.scope,
    category_ids: coupon.category_ids ?? [],
    max_uses: coupon.max_uses ? String(coupon.max_uses) : "",
    per_user_limit: coupon.per_user_limit ? String(coupon.per_user_limit) : "",
    starts_on: toDateInput(coupon.starts_at),
    ends_on: toDateInput(coupon.ends_at),
  };
}

// Client-side checks mirroring the backend's, so most mistakes are caught
// before a round trip. Returns { field: message }.
function validate(form) {
  const errors = {};
  if (!form.code.trim()) errors.code = "Enter a code.";
  else if (!CODE_PATTERN.test(form.code.trim())) errors.code = "Letters and numbers only.";
  else if (form.code.trim().length < 3) errors.code = "At least 3 characters.";
  if (form.discount_type !== "FREE_SHIPPING") {
    const value = Number(form.discount_value);
    if (!(value > 0)) errors.discount_value = "Enter a value above 0.";
    else if (form.discount_type === "PERCENTAGE" && value > 100) errors.discount_value = "100% at most.";
  }
  if (form.scope === "CATEGORY" && !form.category_ids.length) errors.scope = "Pick a category.";
  if (!form.starts_on) errors.starts_on = "Pick a start date.";
  if (form.ends_on && form.starts_on && endOfDay(form.ends_on) <= startOfDay(form.starts_on)) {
    errors.ends_on = "Must be after the start date.";
  }
  return errors;
}

const optionalNumber = (value) => (value === "" || value === null ? null : Number(value));

function toPayload(form, isEdit) {
  const payload = {
    code: form.code.trim().toUpperCase(),
    description: form.description.trim() || null,
    discount_type: form.discount_type,
    discount_value: form.discount_type === "FREE_SHIPPING" ? "0" : String(form.discount_value),
    min_order_amount: optionalNumber(form.min_order_amount) ? String(form.min_order_amount) : null,
    scope: form.scope,
    max_uses: optionalNumber(form.max_uses),
    per_user_limit: optionalNumber(form.per_user_limit),
    starts_at: startOfDay(form.starts_on).toISOString(),
    ends_at: form.ends_on ? endOfDay(form.ends_on).toISOString() : null,
  };
  // Category ids only travel with a category scope; on edit, leaving
  // product_ids out keeps a product-scoped coupon's existing list.
  if (form.scope === "CATEGORY") payload.category_ids = form.category_ids;
  else if (!isEdit) payload.category_ids = [];
  return payload;
}

const inputCls =
  "h-[46px] w-full min-w-0 bg-transparent px-4 text-[14px] font-medium text-black placeholder:text-[#9fa5b2] focus:outline-none disabled:text-[#9fa5b2]";
const boxCls = (error) =>
  `flex items-stretch overflow-hidden rounded-[2px] border bg-white focus-within:border-(--primary-color) ${
    error ? "border-[#cf251f]" : "border-[#dadde2]"
  }`;

function Field({ label, required, hint, error, htmlFor, children }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <div className="flex flex-col gap-2">
        <label htmlFor={htmlFor} className="flex gap-2 text-[12px] font-semibold leading-[1.4] text-[#48505e]">
          {label}
          {required && <span className="text-[#cf251f]">*</span>}
        </label>
        {children}
      </div>
      {error ? (
        <p className="text-[12px] font-medium leading-[1.4] text-[#cf251f]">{error}</p>
      ) : (
        hint && <p className="text-[12px] font-medium leading-[1.4] text-[#9fa5b2]">{hint}</p>
      )}
    </div>
  );
}

function Affix({ children, side = "left" }) {
  return (
    <span
      className={`flex shrink-0 items-center bg-[#fcfcfc] px-4 text-[14px] font-bold text-[#828a9b] ${
        side === "left" ? "border-r" : "border-l"
      } border-[#dadde2]`}
    >
      {children}
    </span>
  );
}

function SelectButton({ id, label, placeholder, isOpen, toggle, buttonRef, error }) {
  return (
    <button
      id={id}
      ref={buttonRef}
      type="button"
      onClick={toggle}
      aria-haspopup="menu"
      aria-expanded={isOpen}
      className={`flex h-[48px] w-full cursor-pointer items-center justify-between gap-2 border bg-white px-[17px] text-left text-[14px] font-medium transition-colors hover:border-[#9fa5b2] ${
        error ? "border-[#cf251f]" : "border-[#dadde2]"
      } ${label ? "text-black" : "text-[#9fa5b2]"}`}
    >
      <span className="truncate">{label || placeholder}</span>
      <ChevronDown className={`size-[19px] shrink-0 text-[#667085] transition-transform ${isOpen ? "rotate-180" : ""}`} strokeWidth={1.75} />
    </button>
  );
}

function Preview({ form, categories }) {
  const code = form.code.trim().toUpperCase() || "YOURCODE";
  const value = Number(form.discount_value) || 0;
  const min = Number(form.min_order_amount) || 0;
  const reward =
    form.discount_type === "FREE_SHIPPING"
      ? "FREE SHIPPING"
      : form.discount_type === "PERCENTAGE"
        ? `${value}% OFF`
        : `${formatAmount(value)} OFF`;
  const saves =
    form.discount_type === "PERCENTAGE" ? (SAMPLE_BASKET * Math.min(value, 100)) / 100 : Math.min(value, SAMPLE_BASKET);
  const eligibleBasket = SAMPLE_BASKET >= min;

  const names = categories.filter((c) => form.category_ids.includes(c.id)).map((c) => c.name);
  const where =
    form.scope === "FIRST_ORDER"
      ? "First order only"
      : form.scope === "CATEGORY"
        ? names.join(", ") || "Selected category"
        : form.scope === "PRODUCT"
          ? "Selected products"
          : "Entire store";
  const limits = [
    form.max_uses ? `${formatCount(form.max_uses)} total redemptions` : "Unlimited redemptions",
    form.per_user_limit ? `${formatCount(form.per_user_limit)} per customer` : "no per-customer cap",
  ].join(" · ");
  const runs = form.starts_on
    ? `${shortDate(startOfDay(form.starts_on), true)} ${form.ends_on ? `to ${shortDate(endOfDay(form.ends_on), true)}` : "· no end date"}`
    : "—";

  const rows = [
    [
      `On a ${formatAmount(SAMPLE_BASKET)} basket`,
      !eligibleBasket ? (
        `Below the ${formatAmount(min)} minimum, so no discount`
      ) : form.discount_type === "FREE_SHIPPING" ? (
        <>Customer pays <span className="text-[#b54708]">no delivery fee</span></>
      ) : (
        <>
          Customer saves <span className="text-[#b54708]">{formatAmount(saves)}</span> — pays{" "}
          <span className="text-[#b54708]">{formatAmount(SAMPLE_BASKET - saves)}</span>
        </>
      ),
    ],
    ["Eligibility", `${where} · ${min > 0 ? `min ${formatAmount(min)}` : "no minimum"}`],
    ["Limits", limits],
    ["Runs", runs],
  ];

  return (
    <div className="flex flex-col bg-[#f5f5f5] p-[18px]">
      <div className="flex flex-wrap items-center gap-[11px]">
        <span className="rounded-[4px] border border-dashed border-[#dadde2] bg-white px-2 py-[3px] font-mono text-[16px] font-semibold leading-[18px] text-[#48505e]">
          {code}
        </span>
        <span className="inline-flex h-[25px] items-center rounded-lg border border-[#fedf89] bg-[#fffaeb] px-[9px] text-[12px] font-semibold text-[#b54708]">
          {reward}
        </span>
      </div>
      <dl className="pt-[13px] sm:px-[62px]">
        {rows.map(([term, description], index) => (
          <div key={term} className={`flex flex-col gap-1 py-2.5 sm:flex-row sm:gap-[14px] ${index < rows.length - 1 ? "border-b border-[#eaecf0]" : ""}`}>
            <dt className="shrink-0 text-[12px] font-medium leading-[1.4] text-[#667085] sm:w-[150px]">{term}</dt>
            <dd className="text-[12px] font-semibold leading-[1.4] text-[#48505e]">{description}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// Add / Edit coupon, opened over the list at /admin/coupons/new and
// /admin/coupons/:couponId/edit. `onSaved` reloads the list underneath.
function CouponFormPanel({ onSaved }) {
  const { couponId } = useParams();
  const isEdit = Boolean(couponId);
  const navigate = useNavigate();
  const { accessToken } = useAdminAuth();
  const titleId = useId();
  const codeRef = useRef(null);

  const [coupon, setCoupon] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState(blankForm);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState("");
  const [busy, setBusy] = useState(false);
  const [categories, setCategories] = useState([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const onClosed = useCallback(() => navigate("/admin/coupons"), [navigate]);
  const { isShown, close } = useSlideOver(onClosed);

  useEffect(() => {
    let active = true;
    listCategories()
      .then((list) => active && setCategories((list ?? []).filter((category) => category.is_active !== false)))
      .catch(() => active && setCategories([]));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isEdit || !accessToken) return undefined;
    let active = true;
    getAdminCoupon(couponId, accessToken)
      .then((data) => {
        if (!active) return;
        setCoupon(data);
        setForm(formFromCoupon(data));
        setLoadError("");
      })
      .catch((err) => active && setLoadError(err.status === 404 ? "This coupon no longer exists." : err.message || "Couldn't load this coupon."));
    return () => {
      active = false;
    };
  }, [couponId, isEdit, accessToken]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !busy && !confirmDelete) close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [busy, close, confirmDelete]);

  useEffect(() => {
    if (!isEdit) codeRef.current?.focus();
  }, [isEdit]);

  const set = (key) => (value) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  };
  const onInput = (key) => (event) => set(key)(event.target.value);
  const digitsOnly = (key) => (event) => set(key)(event.target.value.replace(/[^\d.]/g, ""));

  const submit = async (event) => {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    setSaveError("");
    try {
      const payload = toPayload(form, isEdit);
      if (isEdit) await updateAdminCoupon(couponId, payload, accessToken);
      else await createAdminCoupon(payload, accessToken);
      onSaved?.(isEdit ? `${payload.code} saved.` : `${payload.code} created.`);
      close();
    } catch (err) {
      if (err.code === "coupon_code_taken") setErrors({ code: "Another coupon already uses this code." });
      else setSaveError(err.message || "Couldn't save the coupon.");
      setBusy(false);
    }
  };

  const remove = async () => {
    await deleteAdminCoupon(couponId, accessToken);
    setConfirmDelete(false);
    onSaved?.(`${coupon.code} deleted.`);
    close();
  };

  const scopeLabel =
    form.scope === "FIRST_ORDER"
      ? "First order only"
      : form.scope === "ALL_PRODUCTS"
        ? "Entire store"
        : form.scope === "PRODUCT"
          ? `${coupon?.product_ids?.length ?? 0} selected products`
          : categories
              .filter((category) => form.category_ids.includes(category.id))
              .map((category) => `Category - ${category.name}`)
              .join(", ") || "";
  const valuePrefix = form.discount_type === "FIXED_AMOUNT" ? "₦" : "%";
  const heading = isEdit ? `Edit ${coupon?.code ?? ""}` : "Create coupon";
  const isLoading = isEdit && !coupon && !loadError;

  return (
    <>
      <SlideOver isShown={isShown} onClose={() => !busy && close()} labelledBy={titleId}>
        <form onSubmit={submit} noValidate className="flex min-h-full flex-col">
          <header className="flex items-start gap-[14px] px-6 py-5">
            <span className="flex size-[42px] shrink-0 items-center justify-center rounded-[4px] bg-[#faf4eb] text-[20px] font-semibold text-(--primary-color)">%</span>
            <div className="flex min-w-0 flex-1 flex-col">
              <h2 id={titleId} className="truncate text-[14px] font-semibold leading-[1.4] text-black">{heading}</h2>
              <p className="pt-[3px] text-[12px] font-medium leading-[1.4] text-[#828a9b]">{discountTypeLabel(form.discount_type)}</p>
            </div>
            <button
              type="button"
              onClick={close}
              disabled={busy}
              aria-label="Close"
              className="flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#48505e] transition-colors hover:bg-[#f9fafb] hover:text-black disabled:cursor-not-allowed"
            >
              <X className="size-5" strokeWidth={2} />
            </button>
          </header>

          {loadError ? (
            <p role="alert" className="mx-6 bg-[#fae9e9] px-4 py-3 text-[13px] font-medium text-[#cf251f]">{loadError}</p>
          ) : isLoading ? (
            <p className="px-6 py-16 text-center text-[14px] text-[#828a9b]">Loading coupon…</p>
          ) : (
            <div className="flex flex-col gap-8 px-6 py-5">
              {saveError && (
                <p role="alert" className="bg-[#fae9e9] px-4 py-3 text-[13px] font-medium text-[#cf251f]">{saveError}</p>
              )}

              <div className="flex flex-col gap-4 md:flex-row">
                <Field label="Discount code" required htmlFor="coupon-code" error={errors.code} hint="Customers type this at checkout — letters and numbers only">
                  <div className={boxCls(errors.code)}>
                    <input
                      id="coupon-code"
                      ref={codeRef}
                      value={form.code}
                      onChange={(event) => set("code")(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                      maxLength={40}
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="e.g. BLACKFRI40"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => set("code")(generateCode())}
                      className="shrink-0 cursor-pointer border-l border-[#dadde2] bg-[#faf4eb] px-4 text-[12px] font-semibold text-(--primary-color) transition-colors hover:bg-[#f5e8d3]"
                    >
                      Generate
                    </button>
                  </div>
                </Field>
                <Field label="Internal description" htmlFor="coupon-description">
                  <div className={boxCls(false)}>
                    <input id="coupon-description" value={form.description} onChange={onInput("description")} maxLength={255} placeholder="e.g. Black Friday 2026" className={inputCls} />
                  </div>
                </Field>
              </div>

              <div className="flex flex-col gap-4 md:flex-row">
                <Field label="Discount type" required htmlFor="coupon-type">
                  <Dropdown
                    width={212}
                    label="Discount type"
                    trigger={({ isOpen, toggle, ref }) => (
                      <SelectButton id="coupon-type" label={discountTypeLabel(form.discount_type)} isOpen={isOpen} toggle={toggle} buttonRef={ref} />
                    )}
                  >
                    {(closeMenu) =>
                      DISCOUNT_TYPES.map((option) => (
                        <DropdownItem key={option.key} tone="strong" selected={option.key === form.discount_type} onClick={() => { set("discount_type")(option.key); setErrors((previous) => ({ ...previous, discount_value: undefined })); closeMenu(); }}>
                          {option.label}
                        </DropdownItem>
                      ))
                    }
                  </Dropdown>
                </Field>
                <Field label="Value" htmlFor="coupon-value" error={errors.discount_value} hint={form.discount_type === "FREE_SHIPPING" ? "Free shipping waives the delivery fee" : ""}>
                  <div className={boxCls(errors.discount_value)}>
                    <Affix>{valuePrefix}</Affix>
                    <input
                      id="coupon-value"
                      inputMode="decimal"
                      value={form.discount_type === "FREE_SHIPPING" ? "" : form.discount_value}
                      onChange={digitsOnly("discount_value")}
                      disabled={form.discount_type === "FREE_SHIPPING"}
                      placeholder={form.discount_type === "FREE_SHIPPING" ? "Delivery fee" : "0"}
                      className={inputCls}
                    />
                  </div>
                </Field>
                <Field label="Minimum spend" htmlFor="coupon-min" hint="Leave at 0 for no minimum">
                  <div className={boxCls(false)}>
                    <Affix>₦</Affix>
                    <input id="coupon-min" inputMode="decimal" value={form.min_order_amount} onChange={digitsOnly("min_order_amount")} placeholder="0" className={inputCls} />
                  </div>
                </Field>
              </div>

              <div className="flex flex-col gap-4 md:flex-row">
                <Field label="Applies to" htmlFor="coupon-scope" error={errors.scope} hint={form.scope === "CATEGORY" ? "Discount only counts items in this category" : ""}>
                  <Dropdown
                    width={240}
                    label="Applies to"
                    trigger={({ isOpen, toggle, ref }) => (
                      <SelectButton id="coupon-scope" label={scopeLabel} placeholder="Select where it applies" isOpen={isOpen} toggle={toggle} buttonRef={ref} error={errors.scope} />
                    )}
                  >
                    {(closeMenu) => {
                      const pick = (scope, ids = []) => {
                        setForm((previous) => ({ ...previous, scope, category_ids: ids }));
                        setErrors((previous) => ({ ...previous, scope: undefined }));
                        closeMenu();
                      };
                      return (
                        <div className="flex max-h-[320px] flex-col overflow-y-auto">
                          <DropdownItem tone="strong" selected={form.scope === "ALL_PRODUCTS"} onClick={() => pick("ALL_PRODUCTS")}>Entire store</DropdownItem>
                          <DropdownItem tone="strong" selected={form.scope === "FIRST_ORDER"} onClick={() => pick("FIRST_ORDER")}>First order only</DropdownItem>
                          {coupon?.scope === "PRODUCT" && (
                            <DropdownItem tone="strong" selected={form.scope === "PRODUCT"} onClick={() => pick("PRODUCT")}>
                              {coupon.product_ids.length} selected products
                            </DropdownItem>
                          )}
                          {categories.length > 0 && <DropdownDivider />}
                          {categories.map((category) => (
                            <DropdownItem
                              key={category.id}
                              tone="strong"
                              selected={form.scope === "CATEGORY" && form.category_ids.length === 1 && form.category_ids[0] === category.id}
                              onClick={() => pick("CATEGORY", [category.id])}
                            >
                              Category - {category.name}
                            </DropdownItem>
                          ))}
                        </div>
                      );
                    }}
                  </Dropdown>
                </Field>
                <Field label="Total usage limit" htmlFor="coupon-max" hint="Leave blank for unlimited">
                  <div className={boxCls(false)}>
                    <input id="coupon-max" inputMode="numeric" value={form.max_uses} onChange={(event) => set("max_uses")(event.target.value.replace(/\D/g, ""))} placeholder="Unlimited" className={inputCls} />
                  </div>
                </Field>
                <Field label="Per customer limit" htmlFor="coupon-per-user" hint="Leave blank for no cap">
                  <div className={boxCls(false)}>
                    <input id="coupon-per-user" inputMode="numeric" value={form.per_user_limit} onChange={(event) => set("per_user_limit")(event.target.value.replace(/\D/g, ""))} placeholder="No cap" className={inputCls} />
                  </div>
                </Field>
              </div>

              <div className="flex flex-col gap-4 md:flex-row">
                <Field label="Starts on" required htmlFor="coupon-start" error={errors.starts_on}>
                  <div className={boxCls(errors.starts_on)}>
                    <input id="coupon-start" type="date" value={form.starts_on} onChange={onInput("starts_on")} className={`${inputCls} cursor-pointer`} />
                  </div>
                </Field>
                <Field label="Ends on" htmlFor="coupon-end" error={errors.ends_on} hint="Leave blank to run indefinitely">
                  <div className={boxCls(errors.ends_on)}>
                    <input id="coupon-end" type="date" value={form.ends_on} min={form.starts_on || undefined} onChange={onInput("ends_on")} className={`${inputCls} cursor-pointer`} />
                  </div>
                </Field>
              </div>

              <Preview form={form} categories={categories} />
            </div>
          )}

          <footer className="sticky bottom-0 mt-auto flex items-center justify-between gap-3 border-t-[0.667px] border-[#f0f1f3] bg-[#fcfcfc] px-[22px] py-4">
            {isEdit && coupon ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                disabled={busy}
                className="flex cursor-pointer items-center gap-2 bg-[#fae9e9] px-3 py-2 text-[12px] font-medium text-[#cf251f] transition-colors hover:bg-[#f7d4d4] disabled:cursor-not-allowed"
              >
                <Trash2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
                Delete
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={close}
                disabled={busy}
                className="flex h-10 cursor-pointer items-center justify-center rounded-[4px] border-[0.8px] border-[#dadde2] bg-white px-[9px] text-[14px] font-semibold text-[#3a404c] shadow-[0px_1px_1px_rgba(16,24,40,0.05)] transition-colors hover:border-[#9fa5b2] disabled:cursor-not-allowed sm:w-[128px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || isLoading || Boolean(loadError)}
                className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-(--primary-color) px-3 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save className="size-5" strokeWidth={1.75} aria-hidden="true" />
                {busy ? "Saving…" : isEdit ? "Save changes" : "Create coupon"}
              </button>
            </div>
          </footer>
        </form>
      </SlideOver>

      {confirmDelete && coupon && (
        <DeleteCouponDialog coupon={coupon} onClose={() => setConfirmDelete(false)} onConfirm={remove} />
      )}
    </>
  );
}

export default CouponFormPanel;
