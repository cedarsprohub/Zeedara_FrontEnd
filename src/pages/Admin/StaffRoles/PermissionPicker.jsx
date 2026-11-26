// The grouped permission checklist shared by the invite wizard, the member
// access panel and the role editor. `isChecked(code)` / `isLocked(code)`
// decide each row; a locked row shows as granted-by-role and can't be
// toggled (effective access is role permissions plus extra grants, so a
// role's own permissions can't be removed per member).

function PermissionRow({ permission, checked, locked, disabled, onToggle }) {
  const inert = disabled || locked;
  return (
    <label
      className={`flex items-center gap-3 border-b border-[#e5e7eb] px-4 py-2.5 last:border-0 ${
        inert ? "" : "cursor-pointer hover:bg-[#fcfcfc]"
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={inert}
        onChange={onToggle}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={`flex size-4 shrink-0 items-center justify-center rounded border ${
          checked
            ? `border-(--primary-color) bg-(--primary-color) ${locked ? "opacity-60" : ""}`
            : "border-[#e5e7eb] bg-white"
        }`}
      >
        {checked && (
          <svg viewBox="0 0 10 8" className="h-2 w-2.5">
            <path
              d="M1 4l2.5 2.5L9 1"
              stroke="white"
              strokeWidth="1.6"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-px">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[12px] font-medium text-[#101828]">{permission.label}</span>
          {permission.needs2fa && (
            <span className="border border-[#e3caa1] bg-[#faf4eb] px-1.5 py-px text-[9px] font-semibold text-(--primary-color)">
              Needs 2FA
            </span>
          )}
          {locked && (
            <span className="border border-[#eaecf0] bg-[#f9fafb] px-1.5 py-px text-[9px] font-semibold text-[#667085]">
              From role
            </span>
          )}
        </div>
        <span className="text-[10px] text-[#667085]">{permission.code}</span>
      </div>
    </label>
  );
}

export function PermissionPicker({ groups, isChecked, isLocked = () => false, disabled, onToggle }) {
  return (
    <div className="border border-[#e5e7eb] bg-white">
      {groups.map((group) => {
        const grantedCount = group.permissions.filter((p) => isChecked(p.code)).length;
        return (
          <div key={group.key}>
            <div className="border-b border-[#e5e7eb] bg-[#f9fafb] px-4 py-2.5">
              <p className="text-[11px] font-semibold tracking-wide text-[#575f71] uppercase">
                {group.label} · {grantedCount} of {group.permissions.length} granted
              </p>
            </div>
            {group.permissions.map((permission) => (
              <PermissionRow
                key={permission.code}
                permission={permission}
                checked={isChecked(permission.code)}
                locked={isLocked(permission.code)}
                disabled={disabled}
                onToggle={() => onToggle(permission.code)}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}
