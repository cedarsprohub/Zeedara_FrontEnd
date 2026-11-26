import { useCallback, useEffect, useId, useState } from "react";
import { Trash2, X } from "lucide-react";
import { SlideOver } from "../../../components/admin/SlideOver";
import { useSlideOver } from "../../../components/admin/useSlideOver";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { createAdminRole, deleteAdminRole, updateAdminRole } from "../../../api/admin/staff";
import { PermissionPicker } from "./PermissionPicker";
import { roleLabel } from "./data";

const inputCls =
  "w-full border border-[#dadde2] px-[15px] py-[11px] text-[14px] text-[#262626] placeholder:text-[#9fa5b2] focus:border-(--primary-color) focus:outline-none disabled:bg-[#f0f1f3] disabled:text-[#667085]";

// Right-hand sheet for creating a role or editing one's name, description
// and permissions. Built-in roles keep their name; super admin's permissions
// are fixed. `onDone(message)` runs after a save/delete, once the sheet has
// slid away; `onClosed()` after a plain close.
function RoleEditorPanel({ role, groups, onClosed, onDone }) {
  const titleId = useId();
  const { accessToken } = useAdminAuth();
  const [result, setResult] = useState(null);
  const finish = useCallback(() => (result ? onDone(result) : onClosed()), [result, onDone, onClosed]);
  const { isShown, close } = useSlideOver(finish);

  const isNew = !role;
  const [name, setName] = useState(role ? roleLabel(role.name) : "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [granted, setGranted] = useState(() => new Set(role?.permissions ?? []));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !busy) close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [busy, close]);

  // Close only once the result is in state, so `finish` sees it.
  useEffect(() => {
    if (result) close();
  }, [result, close]);

  const toggle = (code) =>
    setGranted((previous) => {
      const next = new Set(previous);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });

  const save = async () => {
    if (!name.trim() || name.trim().length < 2) {
      setError("Give the role a name.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (isNew) {
        const created = await createAdminRole(
          { name: name.trim(), description: description.trim() || null, permissions: [...granted] },
          accessToken,
        );
        setResult(`Created the ${roleLabel(created.name)} role.`);
      } else {
        const patch = { description: description.trim() };
        if (!role.is_built_in) patch.name = name.trim();
        if (!role.is_locked) patch.permissions = [...granted];
        const updated = await updateAdminRole(role.id, patch, accessToken);
        setResult(`Saved changes to ${roleLabel(updated.name)}.`);
      }
    } catch (err) {
      setError(err.message || "Couldn't save this role. Please try again.");
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      await deleteAdminRole(role.id, accessToken);
      setResult(`Deleted the ${roleLabel(role.name)} role.`);
    } catch (err) {
      setError(err.message || "Couldn't delete this role. Please try again.");
      setBusy(false);
    }
  };

  const canDelete = role && !role.is_built_in && role.member_count === 0;

  return (
    <SlideOver isShown={isShown} onClose={() => !busy && close()} labelledBy={titleId} maxWidth={640}>
      <div className="flex items-start justify-between gap-3 border-b border-[#f0f1f3] px-6 py-5">
        <div>
          <h2 id={titleId} className="text-[18px] font-bold text-[#262626]">
            {isNew ? "New role" : `Edit ${roleLabel(role.name)}`}
          </h2>
          <p className="text-[12px] font-medium text-[#667085]">
            {isNew
              ? "Pick the permissions everyone with this role gets."
              : `Changes apply to all ${role.member_count} member${role.member_count === 1 ? "" : "s"} with this role straight away.`}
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

        <label className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-[#48505e]">Role name</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={role?.is_built_in}
            maxLength={60}
            className={inputCls}
          />
          {role?.is_built_in && (
            <span className="text-[11px] font-medium text-[#9fa5b2]">Built-in roles can&apos;t be renamed.</span>
          )}
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-[#48505e]">Description</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={2}
            maxLength={255}
            className={`${inputCls} resize-none`}
          />
        </label>

        {role?.is_locked ? (
          <p className="border border-[#efe0c8] bg-[#fff9f0] px-4 py-3 text-[12px] font-medium text-(--primary-color)">
            Super admin always has every permission and can&apos;t be restricted.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-[12px] font-semibold text-[#48505e]">
              Permissions · {granted.size} selected
            </p>
            <PermissionPicker
              groups={groups}
              isChecked={(code) => granted.has(code)}
              disabled={busy}
              onToggle={toggle}
            />
          </div>
        )}
      </div>

      <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f1f3] bg-white px-6 py-4">
        <div>
          {canDelete && (
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="flex h-10 cursor-pointer items-center gap-2 px-2 text-[14px] font-semibold text-[#cf251f] transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Trash2 className="size-4" strokeWidth={2} />
              Delete role
            </button>
          )}
        </div>
        <div className="flex gap-3">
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
            {busy ? "Saving…" : isNew ? "Create role" : "Save changes"}
          </button>
        </div>
      </div>
    </SlideOver>
  );
}

export default RoleEditorPanel;
