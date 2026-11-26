import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { X } from "lucide-react";
import { SlideOver } from "../../../components/admin/SlideOver";
import { useSlideOver } from "../../../components/admin/useSlideOver";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { updateAdminStaffAccess } from "../../../api/admin/staff";
import { PermissionPicker } from "./PermissionPicker";
import { fullName, roleLabel } from "./data";

// Right-hand sheet for changing a member's role and any extra permissions
// granted on top of it. `onDone(message)` runs after a save once the sheet
// has slid away; `onClosed()` after a plain close.
function AccessPanel({ member, roles, groups, onClosed, onDone }) {
  const titleId = useId();
  const { accessToken } = useAdminAuth();
  const [result, setResult] = useState(null);
  const finish = useCallback(() => (result ? onDone(result) : onClosed()), [result, onDone, onClosed]);
  const { isShown, close } = useSlideOver(finish);

  // "" stands for "no role — hand-picked permissions only".
  const [roleName, setRoleName] = useState(member.role ?? "");
  const [extra, setExtra] = useState(() => new Set(member.extra_permissions));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const role = roles.find((option) => option.name === roleName) ?? null;
  const fromRole = useMemo(() => new Set(role?.permissions ?? []), [role]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !busy) close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [busy, close]);

  useEffect(() => {
    if (result) close();
  }, [result, close]);

  const toggle = (code) => {
    if (fromRole.has(code)) return;
    setExtra((previous) => {
      const next = new Set(previous);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await updateAdminStaffAccess(
        member.id,
        {
          role: roleName || null,
          permissions: role?.is_locked ? [] : [...extra].filter((code) => !fromRole.has(code)),
        },
        accessToken,
      );
      setResult(`Updated access for ${fullName(member)}.`);
    } catch (err) {
      setError(err.message || "Couldn't update access. Please try again.");
      setBusy(false);
    }
  };

  const options = [...roles.map((option) => ({ value: option.name, label: roleLabel(option.name), count: option.permissions.length })),
    { value: "", label: "No role (custom permissions)", count: null }];

  return (
    <SlideOver isShown={isShown} onClose={() => !busy && close()} labelledBy={titleId} maxWidth={640}>
      <div className="flex items-start justify-between gap-3 border-b border-[#f0f1f3] px-6 py-5">
        <div className="min-w-0">
          <h2 id={titleId} className="text-[18px] font-bold text-[#262626]">
            Manage access
          </h2>
          <p className="truncate text-[12px] font-medium text-[#667085]">
            {fullName(member)} · {member.email}
          </p>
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
      </div>

      <div className="flex flex-1 flex-col gap-5 px-6 py-5">
        {error && (
          <p role="alert" className="bg-[#fae9e9] px-4 py-3 text-[13px] font-medium text-[#cf251f]">
            {error}
          </p>
        )}

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-[12px] font-semibold text-[#48505e]">Role</legend>
          {options.map((option) => (
            <label
              key={option.value || "none"}
              className={`flex cursor-pointer items-center gap-3 border px-3.5 py-3 transition-colors ${
                roleName === option.value ? "border-(--primary-color)" : "border-[#e5e7eb] hover:border-[#dadde2]"
              }`}
            >
              <input
                type="radio"
                name="role"
                checked={roleName === option.value}
                onChange={() => setRoleName(option.value)}
                className="size-4 cursor-pointer accent-(--primary-color)"
              />
              <span className="flex-1 text-[13px] font-semibold text-[#101828]">{option.label}</span>
              {option.count !== null && (
                <span className="text-[11px] font-medium text-[#667085]">{option.count} permissions</span>
              )}
            </label>
          ))}
        </fieldset>

        {role?.is_locked ? (
          <p className="border border-[#efe0c8] bg-[#fff9f0] px-4 py-3 text-[12px] font-medium text-(--primary-color)">
            Super admin grants unrestricted access, including managing staff and roles.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-[12px] font-semibold text-[#48505e]">
              {role ? "Extra permissions" : "Permissions"}
            </p>
            <PermissionPicker
              groups={groups}
              isChecked={(code) => fromRole.has(code) || extra.has(code)}
              isLocked={(code) => fromRole.has(code)}
              disabled={busy}
              onToggle={toggle}
            />
          </div>
        )}
      </div>

      <div className="sticky bottom-0 flex justify-end gap-3 border-t border-[#f0f1f3] bg-white px-6 py-4">
        <button
          type="button"
          onClick={close}
          disabled={busy}
          className="flex h-10 cursor-pointer items-center justify-center border border-[#dadde2] bg-white px-4 text-[14px] font-semibold text-[#48505e] transition-colors hover:border-[#9fa5b2] hover:text-black disabled:cursor-not-allowed"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="flex h-10 cursor-pointer items-center justify-center bg-(--primary-color) px-4 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save access"}
        </button>
      </div>
    </SlideOver>
  );
}

export default AccessPanel;
