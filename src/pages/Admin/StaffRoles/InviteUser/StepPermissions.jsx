import { useState } from "react";
import { PermissionPicker } from "../PermissionPicker";
import { roleLabel } from "../data";

function InviteeSummary({ firstName, lastName, email, role }) {
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || "?";
  return (
    <div className="flex items-center gap-3 border border-[#e5e7eb] bg-white px-4 py-3.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#faf4eb] text-[12px] font-bold text-(--primary-color)">
        {initials}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate text-[14px] font-semibold text-black">
          {firstName} {lastName}
        </p>
        <p className="truncate text-[11px] font-medium text-[#667085]">{email}</p>
      </div>
      <span className="shrink-0 border border-[#e3caa1] bg-[#faf4eb] px-2.5 py-1.5 text-[12px] font-semibold text-(--primary-color)">
        Role: {roleLabel(role.name)}
      </span>
    </div>
  );
}

export function CustomiseToggle({ checked, onChange, label = "Customise permissions for this member" }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`flex w-full cursor-pointer items-center gap-3 border px-4 py-3.5 text-left transition-colors ${
        checked ? "border-[#e3caa1] bg-[#faf4eb]" : "border-[#e5e7eb] bg-[#f9fafb]"
      }`}
    >
      <span
        className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
          checked ? "bg-(--primary-color)" : "bg-[#dadde2]"
        }`}
      >
        <span
          className={`size-4 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </span>
      <span
        className={`text-[12px] font-semibold ${checked ? "text-(--primary-color)" : "text-[#667085]"}`}
      >
        {label}
      </span>
    </button>
  );
}

function StepPermissions({
  firstName,
  lastName,
  email,
  role,
  groups,
  isChecked,
  isLocked,
  onTogglePermission,
}) {
  const [customize, setCustomize] = useState(true);

  return (
    <div className="flex flex-col gap-4">
      <InviteeSummary firstName={firstName} lastName={lastName} email={email} role={role} />

      {!role.is_locked && (
        <CustomiseToggle checked={customize} onChange={() => setCustomize((v) => !v)} />
      )}

      {role.is_locked ? (
        <div className="border border-[#e5e7eb] bg-white">
          <p className="px-4 py-12 text-center text-[13px] font-medium text-[#667085]">
            Super admin grants every permission and can&apos;t be customised.
          </p>
        </div>
      ) : (
        <>
          <p className="text-[12px] font-medium text-[#667085]">
            Permissions marked &ldquo;From role&rdquo; come with {roleLabel(role.name)}; tick
            others to grant them to this member as well.
          </p>
          <PermissionPicker
            groups={groups}
            isChecked={isChecked}
            isLocked={isLocked}
            disabled={!customize}
            onToggle={onTogglePermission}
          />
        </>
      )}
    </div>
  );
}

export default StepPermissions;
