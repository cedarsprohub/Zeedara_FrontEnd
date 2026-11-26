import { useState } from "react";
import {
  ChevronDown,
  Copy,
  Download,
  FilePlus2,
  Gift,
  Globe,
  ListChecks,
  MoreVertical,
  PencilLine,
  Plus,
  Power,
  Trash2,
  Truck,
} from "lucide-react";
import Seo from "../../../components/shared/Seo";
import Dropdown, { DropdownDivider, DropdownItem } from "../../../components/admin/Dropdown";
import { StatCard } from "../../../components/admin/AdminUi";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { toAmount } from "../../../utils/formatCurrency";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import MoneyNote from "../../../components/admin/MoneyNote";
import { downloadText } from "../Orders/printDocuments";
import {
  createShippingRate,
  createShippingZone,
  deleteShippingRate,
  deleteShippingZone,
  duplicateShippingRate,
  duplicateShippingZone,
  exportAdminShipping,
  updateShippingRate,
  updateShippingZone,
} from "../../../api/admin/shipping";
import { useShippingData } from "./useShippingData";
import { ConfirmDeleteDialog, RateDialog, ZoneDialog } from "./ShippingDialogs";
import { Tag, Toggle } from "./ui";

// Rate table columns; every one sorts server-side (`rate_sort`).
const RATE_COLUMNS = [
  { key: "name", label: "Delivery option" },
  { key: "fee", label: "Fee", align: "right" },
  { key: "free_over", label: "Free over", align: "right" },
  { key: "eta", label: "Estimated time" },
];

const plural = (count, word) => `${count.toLocaleString("en-NG")} ${word}${count === 1 ? "" : "s"}`;

function KebabTrigger({ label }) {
  return function Trigger({ isOpen, toggle, ref }) {
    return (
      <button
        ref={ref}
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={label}
        className="flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#48505e] transition-colors hover:bg-[#f0f1f3] hover:text-black"
      >
        <MoreVertical className="size-5" strokeWidth={2} />
      </button>
    );
  };
}

function MostUsedMethods({ methods, rateCount }) {
  const max = Math.max(1, ...methods.map((method) => method.orders));
  return (
    <section className="rounded-xl border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
      <div className="flex items-center justify-between gap-3 border-b border-[#f0f1f3] px-[18px] py-4">
        <h2 className="text-[14px] font-semibold leading-[1.4] text-black">Most used methods</h2>
        <span className="inline-flex h-[25px] items-center gap-[5px] rounded-lg border border-[#c5e7d7] bg-[#eefeec] px-[9px] text-[12px] font-semibold text-[#0f9959]">
          <span className="size-1.5 rounded-[3px] bg-[#0f9959]" />
          {plural(rateCount, "rate")}
        </span>
      </div>
      <div className="p-[18px]">
        {methods.length === 0 ? (
          <p className="py-6 text-center text-[13px] font-medium text-[#828a9b]">No paid orders with a delivery method yet.</p>
        ) : (
          methods.map((method) => (
            <div key={method.name} className="grid grid-cols-[minmax(90px,180px)_minmax(0,1fr)_auto] items-center gap-[11px] py-[7px]">
              <p className="truncate text-[12px] font-medium leading-[1.4] text-[#575f71]" title={method.name}>{method.name}</p>
              <div className="h-[7px] overflow-hidden rounded-full bg-[#f0f1f3]">
                <div className="h-full rounded-full bg-(--primary-color)" style={{ width: `${(method.orders / max) * 100}%` }} />
              </div>
              <p className="text-right text-[14px] leading-[1.4] whitespace-nowrap">
                <span className="font-semibold text-black">{method.orders.toLocaleString("en-NG")}</span>{" "}
                <span className="font-medium text-[#667085]">order{method.orders === 1 ? "" : "s"}</span>
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function ZoneCard({ zone, sort, onSort, onToggle, onEdit, onAddRate, onDuplicate, onDelete, onEditRate, onToggleRate, onDuplicateRate, onDeleteRate }) {
  const { format: formatAmount } = useAdminMoney();
  const dim = zone.is_active ? "" : "opacity-50";
  return (
    <div className="overflow-hidden rounded-xl border border-[#eaecf0] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
      <div className="flex flex-wrap items-center gap-3 border-b border-[#eaecf0] py-4 pr-[3px] pl-4 sm:flex-nowrap sm:pl-7">
        <div className={`min-w-0 flex-1 leading-[1.4] ${dim}`}>
          <h3 className="text-[14px] font-semibold text-black">{zone.name}</h3>
          <p className="truncate pt-0.5 text-[12px] font-medium text-[#667085]" title={zone.regions.join(", ")}>
            {zone.regions.length ? zone.regions.join(", ") : "No regions listed"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Toggle checked={zone.is_active} onChange={() => onToggle(zone)} label={`${zone.is_active ? "Disable" : "Enable"} ${zone.name}`} />
          <Tag tone={zone.is_active ? "green" : "grey"}>{zone.is_active ? "Active" : "Disabled"}</Tag>
          <button
            type="button"
            onClick={() => onAddRate(zone)}
            className="flex h-10 cursor-pointer items-center gap-[7px] rounded-[2px] border border-[#dadde2] bg-white px-4 text-[12px] font-semibold text-[#48505e] shadow-[0px_1px_1px_rgba(16,24,40,0.05)] transition-colors hover:border-[#9fa5b2] hover:text-black"
          >
            <Plus className="size-5" strokeWidth={1.75} aria-hidden="true" />
            Add rate
          </button>
          <Dropdown align="right" width={212} label={`Options for ${zone.name}`} trigger={KebabTrigger({ label: `More options for ${zone.name}` })}>
            {(close) => (
              <>
                <DropdownItem icon={PencilLine} onClick={() => { close(); onEdit(zone); }}>Edit zone</DropdownItem>
                <DropdownItem icon={FilePlus2} onClick={() => { close(); onAddRate(zone); }}>Add a rate</DropdownItem>
                <DropdownDivider />
                <DropdownItem icon={Copy} onClick={() => { close(); onDuplicate(zone); }}>Duplicate zone</DropdownItem>
                <DropdownItem tone="danger" icon={Trash2} onClick={() => { close(); onDelete(zone); }}>Delete zone</DropdownItem>
              </>
            )}
          </Dropdown>
        </div>
      </div>

      {zone.rates.length === 0 ? (
        <p className={`px-4 py-8 text-center text-[13px] font-medium text-[#828a9b] ${dim}`}>
          No delivery rates yet.{" "}
          <button type="button" onClick={() => onAddRate(zone)} className="cursor-pointer font-semibold text-(--primary-color) underline">Add one</button>
        </p>
      ) : (
        <div className={`overflow-x-auto ${dim}`}>
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#eaecf0] bg-[#f9fafb]">
                {RATE_COLUMNS.map((column) => {
                  const isSorted = sort.key === column.key;
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      aria-sort={isSorted ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
                      className={`px-4 py-[11px] ${column.key === "name" ? "w-[48%]" : ""} ${column.align === "right" ? "text-right" : ""}`}
                    >
                      <button
                        type="button"
                        onClick={() => onSort(column.key)}
                        className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-[12px] font-semibold leading-[1.4] hover:text-[#262626] ${isSorted ? "text-[#262626]" : "text-[#667085]"}`}
                      >
                        {column.label}
                        <ChevronDown className={`size-4 transition-transform ${isSorted && sort.direction === "asc" ? "rotate-180" : ""}`} strokeWidth={1.75} />
                      </button>
                    </th>
                  );
                })}
                <th scope="col" className="w-10"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {zone.rates.map((rate) => {
                const isFree = toAmount(rate.fee_ngn) === 0;
                return (
                  <tr key={rate.id} className="border-b border-[#eaecf0] text-[12px] font-medium leading-[1.4] text-[#667085] last:border-b-0">
                    <td className="px-4 py-[13px]">
                      <span className="inline-flex flex-wrap items-center gap-2">
                        <span className="text-black">{rate.name}</span>
                        {!rate.is_active && <Tag tone="grey">Inactive</Tag>}
                      </span>
                    </td>
                    <td className="px-4 py-[13px] text-right whitespace-nowrap">{isFree ? <Tag>Free</Tag> : formatAmount(rate.fee_ngn)}</td>
                    <td className="px-4 py-[13px] text-right whitespace-nowrap">{rate.free_over_ngn ? formatAmount(rate.free_over_ngn) : "—"}</td>
                    <td className="px-4 py-[13px] whitespace-nowrap">{rate.estimated_delivery || "—"}</td>
                    <td className="px-1 py-[13px] text-center">
                      <Dropdown align="right" width={212} label={`Options for ${rate.name}`} trigger={KebabTrigger({ label: `More options for ${rate.name}` })}>
                        {(close) => (
                          <>
                            <DropdownItem icon={PencilLine} onClick={() => { close(); onEditRate(zone, rate); }}>Edit rate</DropdownItem>
                            <DropdownItem icon={Copy} onClick={() => { close(); onDuplicateRate(rate); }}>Duplicate rate</DropdownItem>
                            <DropdownItem icon={Power} onClick={() => { close(); onToggleRate(rate); }}>{rate.is_active ? "Deactivate rate" : "Activate rate"}</DropdownItem>
                            <DropdownDivider />
                            <DropdownItem tone="danger" icon={Trash2} onClick={() => { close(); onDeleteRate(rate); }}>Delete rate</DropdownItem>
                          </>
                        )}
                      </Dropdown>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Shipping() {
  const { accessToken } = useAdminAuth();
  const { formatShort } = useAdminMoney();
  const [sort, setSort] = useState({ key: null, direction: "asc" });
  // { type: "zone" | "rate" | "deleteZone" | "deleteRate", zone?, rate? }
  const [dialog, setDialog] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const rateSort = sort.key ? `${sort.direction === "desc" ? "-" : ""}${sort.key}` : undefined;
  const { summary, methods, zones, hasLoaded, isLoading, error, reload } = useShippingData({ rateSort });

  const flash = (message, isError = false) => {
    setNotice(isError ? "" : message);
    setActionError(isError ? message : "");
  };
  const applySort = (key) =>
    setSort((previous) =>
      previous.key === key ? { key, direction: previous.direction === "asc" ? "desc" : "asc" } : { key, direction: "asc" },
    );

  // One-shot actions from the menus/toggles: run, report, refresh.
  const act = async (action, message) => {
    try {
      await action();
      flash(message);
      reload();
    } catch (err) {
      flash(err.message || "Something went wrong. Please try again.", true);
    }
  };

  // Dialog saves: errors stay inside the dialog (it re-throws).
  const save = async (action, message) => {
    await action();
    setDialog(null);
    flash(message);
    reload();
  };

  const exportCsv = async () => {
    setIsExporting(true);
    try {
      downloadText(await exportAdminShipping(accessToken), "zeedara-shipping.csv");
    } catch (err) {
      flash(err.message, true);
    } finally {
      setIsExporting(false);
    }
  };

  const subtitle = `${plural(summary.active_zones, "active zone")} · ${plural(summary.rates, "delivery rate")} configured`;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Seo title="Shipping" description="Zeedara admin shipping zones and rates." noindex />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 leading-[1.4]">
          <h1 className="text-[24px] font-bold text-[#262626]">Shipping</h1>
          <p className="text-[12px] font-medium text-[#667085]">{hasLoaded ? subtitle : "Loading…"}</p>
          <MoneyNote className="pt-1" />
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:gap-6">
          <button
            type="button"
            onClick={exportCsv}
            disabled={isExporting}
            className="flex h-10 cursor-pointer items-center justify-center gap-[7px] rounded-[2px] border border-[#dadde2] bg-white px-4 text-[14px] font-semibold text-black shadow-[0px_1px_1px_rgba(16,24,40,0.05)] transition-colors hover:border-[#9fa5b2] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Download className="size-[17px]" strokeWidth={2} />
            {isExporting ? "Exporting…" : "Export CSV"}
          </button>
          <button
            type="button"
            onClick={() => setDialog({ type: "zone" })}
            className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-(--primary-color) px-3 text-[14px] font-semibold text-white transition-opacity hover:opacity-90"
          >
            <Plus className="size-5" strokeWidth={1.75} aria-hidden="true" />
            Add zone
          </button>
        </div>
      </div>

      {(notice || actionError) && (
        <p role={actionError ? "alert" : "status"} className={`px-4 py-3 text-[13px] font-medium ${actionError ? "bg-[#fae9e9] text-[#cf251f]" : "bg-[#eefeec] text-[#0f9959]"}`}>
          {actionError || notice}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Shipping collected" value={formatShort(summary.shipping_collected)} note={`across ${plural(summary.fulfilled_orders, "fulfilled order")}`} icon={Truck} iconBg="rgba(255,105,0,0.1)" iconColor="#ff6900" />
        <StatCard label="Active zones" value={summary.active_zones} note={`${summary.disabled_zones} disabled`} icon={Globe} iconBg="#eff8ff" iconColor="#2e90fa" />
        <StatCard label="Delivery rates" value={summary.rates} note={summary.active_rates === summary.rates ? "across all zones" : `${summary.active_rates} active across all zones`} icon={ListChecks} iconBg="#f4f3ff" iconColor="#7a5af8" />
        <StatCard label="Free-shipping orders" value={summary.free_shipping_orders.toLocaleString("en-NG")} note={`${summary.free_shipping_pct}% of orders`} icon={Gift} iconBg="#fffaeb" iconColor="#f79009" />
      </div>

      <MostUsedMethods methods={methods} rateCount={summary.rates} />

      <section className="flex flex-col gap-4 rounded-xl border border-[#eaecf0] bg-white p-4 shadow-[0px_1px_1px_rgba(16,24,40,0.05)] sm:p-5">
        <h2 className="text-[14px] font-semibold leading-[1.4] text-black">Zones &amp; rates</h2>
        {error ? (
          <p className="py-10 text-center text-[14px] text-[#cf251f]">
            {error} <button type="button" onClick={reload} className="cursor-pointer font-semibold underline">Try again</button>
          </p>
        ) : !hasLoaded && isLoading ? (
          <p className="py-10 text-center text-[14px] text-[#828a9b]">Loading zones…</p>
        ) : zones.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-[14px] font-medium text-[#828a9b]">No shipping zones yet. Add a zone, then the delivery rates shoppers can pick in it.</p>
            <button type="button" onClick={() => setDialog({ type: "zone" })} className="cursor-pointer text-[14px] font-semibold text-(--primary-color) underline">Add your first zone</button>
          </div>
        ) : (
          zones.map((zone) => (
            <ZoneCard
              key={zone.id}
              zone={zone}
              sort={sort}
              onSort={applySort}
              onToggle={(z) => act(() => updateShippingZone(z.id, { is_active: !z.is_active }, accessToken), `${z.name} ${z.is_active ? "disabled" : "enabled"}.`)}
              onEdit={(z) => setDialog({ type: "zone", zone: z })}
              onAddRate={(z) => setDialog({ type: "rate", zone: z })}
              onDuplicate={(z) => act(() => duplicateShippingZone(z.id, accessToken), `${z.name} duplicated. The copy starts disabled.`)}
              onDelete={(z) => setDialog({ type: "deleteZone", zone: z })}
              onEditRate={(z, rate) => setDialog({ type: "rate", zone: z, rate })}
              onToggleRate={(rate) => act(() => updateShippingRate(rate.id, { is_active: !rate.is_active }, accessToken), `${rate.name} ${rate.is_active ? "deactivated" : "activated"}.`)}
              onDuplicateRate={(rate) => act(() => duplicateShippingRate(rate.id, accessToken), `${rate.name} duplicated.`)}
              onDeleteRate={(rate) => setDialog({ type: "deleteRate", zone, rate })}
            />
          ))
        )}
      </section>

      {dialog?.type === "zone" && (
        <ZoneDialog
          zone={dialog.zone}
          onClose={() => setDialog(null)}
          onSave={(body) =>
            dialog.zone
              ? save(() => updateShippingZone(dialog.zone.id, body, accessToken), `${body.name} saved.`)
              : save(() => createShippingZone(body, accessToken), `${body.name} added.`)
          }
        />
      )}
      {dialog?.type === "rate" && (
        <RateDialog
          zone={dialog.zone}
          rate={dialog.rate}
          onClose={() => setDialog(null)}
          onSave={(body) =>
            dialog.rate
              ? save(() => updateShippingRate(dialog.rate.id, body, accessToken), `${body.name} saved.`)
              : save(() => createShippingRate(dialog.zone.id, body, accessToken), `${body.name} added to ${dialog.zone.name}.`)
          }
        />
      )}
      {dialog?.type === "deleteZone" && (
        <ConfirmDeleteDialog
          title="Delete shipping zone"
          message={`Delete “${dialog.zone.name}” and its ${plural(dialog.zone.rates.length, "delivery rate")}? This can't be undone. Past orders keep the delivery fee they were charged.`}
          confirmLabel="Delete zone"
          onClose={() => setDialog(null)}
          onConfirm={() => save(() => deleteShippingZone(dialog.zone.id, accessToken), `${dialog.zone.name} deleted.`)}
        />
      )}
      {dialog?.type === "deleteRate" && (
        <ConfirmDeleteDialog
          title="Delete delivery rate"
          message={`Delete “${dialog.rate.name}” from ${dialog.zone.name}? This can't be undone.`}
          confirmLabel="Delete rate"
          onClose={() => setDialog(null)}
          onConfirm={() => save(() => deleteShippingRate(dialog.rate.id, accessToken), `${dialog.rate.name} deleted.`)}
        />
      )}
    </div>
  );
}

export default Shipping;
