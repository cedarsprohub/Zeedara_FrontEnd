import { useEffect, useRef, useState } from "react";
import { Download, FileSpreadsheet, Loader2, RotateCcw, Upload } from "lucide-react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import {
  downloadAdminBackup,
  exportAdminProductsCsv,
  getAdminDataSummary,
  resetAdminSettings,
  restoreAdminBackup,
} from "../../../api/admin/settings";
import { exportAdminOrders } from "../../../api/admin/orders";
import { exportAdminCustomers } from "../../../api/admin/customers";
import { SettingsCard } from "./ui";

const COUNTS = [
  ["products", "Products"],
  ["variants", "Variants"],
  ["categories", "Categories"],
  ["orders", "Orders"],
  ["customers", "Customers"],
  ["bookings", "Skincare bookings"],
  ["custom_wig_requests", "Custom wig requests"],
  ["reviews", "Reviews"],
  ["coupons", "Coupons"],
  ["activity_entries", "Activity entries"],
];

const EXPORTS = [
  { key: "products", label: "Products", fetch: (token) => exportAdminProductsCsv(token) },
  { key: "orders", label: "Orders", fetch: (token) => exportAdminOrders({}, token) },
  { key: "customers", label: "Customers", fetch: (token) => exportAdminCustomers({}, token) },
];

function saveFile(text, filename, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const today = () => new Date().toISOString().slice(0, 10);

const btnCls =
  "flex h-10 cursor-pointer items-center gap-2 rounded-[2px] px-3 text-[14px] font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-50";
const secondaryCls = `${btnCls} border border-[#dadde2] bg-white text-[#48505e] enabled:hover:border-[#9fa5b2]`;

function Status({ state }) {
  if (!state?.text) return null;
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={`px-[18px] pb-4 text-[12px] font-medium leading-[1.4] ${state.error ? "text-[#cf251f]" : "text-[#027a48]"}`}
    >
      {state.text}
    </p>
  );
}

function DataBackupTab({ onReplace }) {
  const { accessToken } = useAdminAuth();
  const [summary, setSummary] = useState(null);
  const [summaryError, setSummaryError] = useState("");
  const [busy, setBusy] = useState("");
  const [backupState, setBackupState] = useState(null);
  const [exportState, setExportState] = useState(null);
  const [resetState, setResetState] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    getAdminDataSummary(accessToken)
      .then((data) => active && setSummary(data))
      .catch((err) => active && setSummaryError(err.message || "Couldn't load your data summary."));
    return () => {
      active = false;
    };
  }, [accessToken]);

  const run = async (key, setState, task) => {
    setBusy(key);
    setState(null);
    try {
      const text = await task();
      setState({ text });
    } catch (err) {
      setState({ error: true, text: err.status === 403 ? "You don't have permission to do this." : err.message });
    } finally {
      setBusy("");
    }
  };

  const downloadBackup = () =>
    run("backup", setBackupState, async () => {
      const snapshot = await downloadAdminBackup(accessToken);
      saveFile(JSON.stringify(snapshot, null, 2), `zeedara-backup-${today()}.json`, "application/json");
      return "Backup downloaded.";
    });

  const restore = (file) =>
    run("restore", setBackupState, async () => {
      let backup;
      try {
        backup = JSON.parse(await file.text());
      } catch {
        throw new Error("That file isn't a Zeedara backup (it isn't valid JSON).");
      }
      const settings = await restoreAdminBackup(backup, accessToken);
      onReplace(settings);
      return "Settings restored from the backup.";
    });

  const exportCsv = (item) =>
    run(item.key, setExportState, async () => {
      const csv = await item.fetch(accessToken);
      saveFile(csv, `zeedara-${item.key}-${today()}.csv`, "text/csv;charset=utf-8");
      return `${item.label} exported.`;
    });

  const reset = () =>
    run("reset", setResetState, async () => {
      const settings = await resetAdminSettings(accessToken);
      setConfirmReset(false);
      onReplace(settings);
      return "Every setting is back to its default.";
    });

  return (
    <div className="flex flex-col gap-4">
      <SettingsCard title="Your data" description="What's stored for your store right now.">
        <div className="px-[18px] py-2">
          {summaryError && <p role="alert" className="py-3 text-[12px] font-medium text-[#cf251f]">{summaryError}</p>}
          {!summary && !summaryError && (
            <div className="flex justify-center py-6">
              <Loader2 className="size-5 animate-spin text-[#9fa5b2]" strokeWidth={1.75} aria-label="Loading" />
            </div>
          )}
          {summary && (
            <dl>
              {COUNTS.map(([key, label]) => (
                <div key={key} className="grid grid-cols-[minmax(0,180px)_1fr] border-b border-[#eaecf0] py-2.5 text-[12px] leading-[1.4] last:border-b-0">
                  <dt className="font-medium text-[#667085]">{label}</dt>
                  <dd className="font-semibold text-[#262626]">{(summary[key] ?? 0).toLocaleString()}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </SettingsCard>

      <SettingsCard
        title="Back up & restore"
        description="Download a full JSON snapshot of your settings, catalogue, orders, customers and reviews. Restoring a snapshot brings back its settings; records are never overwritten."
      >
        <div className="flex flex-wrap gap-3 p-[18px]">
          <button type="button" onClick={downloadBackup} disabled={Boolean(busy)} className={`${btnCls} bg-(--primary-color) text-white enabled:hover:opacity-90`}>
            {busy === "backup" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" strokeWidth={2} />}
            Download backup
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} disabled={Boolean(busy)} className={secondaryCls}>
            {busy === "restore" ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" strokeWidth={2} />}
            Restore from backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) restore(file);
            }}
          />
        </div>
        <Status state={backupState} />
      </SettingsCard>

      <SettingsCard title="Export as CSV" description="Spreadsheet-friendly exports of every record, for accounting or a move.">
        <div className="flex flex-wrap gap-3 p-[18px]">
          {EXPORTS.map((item) => (
            <button key={item.key} type="button" onClick={() => exportCsv(item)} disabled={Boolean(busy)} className={secondaryCls}>
              {busy === item.key ? <Loader2 className="size-4 animate-spin" /> : <FileSpreadsheet className="size-4" strokeWidth={2} />}
              {item.label}
            </button>
          ))}
        </div>
        <Status state={exportState} />
      </SettingsCard>

      <SettingsCard
        title="Reset settings"
        description="Put every setting on these tabs back to its default. Products, orders and customers are not touched."
      >
        <div className="flex flex-wrap items-center gap-3 p-[18px]">
          {!confirmReset ? (
            <button type="button" onClick={() => setConfirmReset(true)} disabled={Boolean(busy)} className={`${btnCls} bg-[#cf251f] text-white enabled:hover:opacity-90`}>
              <RotateCcw className="size-4" strokeWidth={2} />
              Reset all settings
            </button>
          ) : (
            <>
              <p className="text-[12px] font-semibold text-[#262626]">Reset every setting to its default?</p>
              <button type="button" onClick={reset} disabled={Boolean(busy)} className={`${btnCls} bg-[#cf251f] text-white enabled:hover:opacity-90`}>
                {busy === "reset" ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" strokeWidth={2} />}
                Yes, reset
              </button>
              <button type="button" onClick={() => setConfirmReset(false)} disabled={Boolean(busy)} className={secondaryCls}>
                Cancel
              </button>
            </>
          )}
        </div>
        <Status state={resetState} />
      </SettingsCard>
    </div>
  );
}

export default DataBackupTab;
