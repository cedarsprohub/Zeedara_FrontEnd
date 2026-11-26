import { Pencil, Plus, ShieldCheck } from "lucide-react";
import { fullName, initialsFor, roleLabel } from "./data";

function RoleCard({ role, groups, totalCount, onEdit }) {
  const granted = new Set(role.permissions);
  const grantedCount = role.permissions.length;
  const percent = totalCount ? Math.round((grantedCount / totalCount) * 100) : 0;
  const categories = groups.map((group) => ({
    label: group.label,
    granted: group.permissions.filter((p) => granted.has(p.code)).length,
    total: group.permissions.length,
  }));

  return (
    <div className="flex flex-col gap-4 rounded-xl border-[0.8px] border-[#f0f1f3] bg-white p-4 shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-[38px] shrink-0 items-center justify-center rounded-full border border-[#efe0c8] bg-[#faf4eb]">
            <ShieldCheck className="size-5 text-(--primary-color)" strokeWidth={1.75} />
          </span>
          <div className="flex flex-col gap-0.5 pt-1.5">
            <p className="text-[14px] font-semibold text-black">{roleLabel(role.name)}</p>
            {role.description && (
              <p className="text-[12px] font-medium text-[#828a9b]">{role.description}</p>
            )}
          </div>
        </div>
        {onEdit && (
          <button
            type="button"
            onClick={() => onEdit(role)}
            aria-label={role.is_built_in ? `Edit ${roleLabel(role.name)} description` : `Rename ${roleLabel(role.name)}`}
            className="flex size-[38px] shrink-0 cursor-pointer items-center justify-center text-[#828a9b] transition-colors hover:text-black"
          >
            <Pencil className="size-4" strokeWidth={1.75} />
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3 border-t border-[#f0f1f3] pt-4">
        <div className="flex items-start justify-between gap-3">
          <p className="pt-0.5 text-[12px] font-medium text-[#828a9b]">
            Members{role.member_count > 0 ? ` (${role.member_count})` : ""}
          </p>
          <div className="flex flex-1 flex-wrap justify-end gap-2">
            {role.members.length === 0 ? (
              <span className="text-[12px] font-medium text-[#9fa5b2]">No members yet</span>
            ) : (
              role.members.map((member) => (
                <span
                  key={member.id}
                  className="flex items-center gap-1.5 text-[14px] font-semibold text-[#262626]"
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-(--primary-color) text-[10px] font-bold text-white">
                    {initialsFor(fullName(member))}
                  </span>
                  {fullName(member)}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[12px] font-medium text-[#828a9b]">Permissions</p>
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-semibold text-black">
                {grantedCount} of {totalCount}
              </span>
              {role.is_locked && (
                <span className="rounded-[4px] border border-[#efe0c8] bg-[#faf4eb] px-2 py-0.5 text-[12px] font-semibold text-(--primary-color)">
                  Full access
                </span>
              )}
            </div>
          </div>
          <div className="h-[5px] w-full rounded-full bg-[#f0f1f3]">
            <div
              className="h-full rounded-full bg-(--primary-color)"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>

      {role.is_locked ? (
        <span className="w-fit rounded-[4px] border border-[#efe0c8] bg-[#faf4eb] px-2.5 py-1 text-[12px] font-semibold text-(--primary-color)">
          All Permissions
        </span>
      ) : (
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <span
              key={category.label}
              className="rounded-md border border-[#f0f1f3] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#48505e]"
            >
              {category.label} {category.granted}/{category.total}
            </span>
          ))}
        </div>
      )}

      {onEdit && !role.is_locked && (
        <button
          type="button"
          onClick={() => onEdit(role)}
          className="mt-auto cursor-pointer border border-[#f0f1f3] bg-white py-2.5 text-[14px] font-semibold text-[#48505e] transition-colors hover:border-[#dadde2] hover:text-black"
        >
          Edit permissions
        </button>
      )}
    </div>
  );
}

// `onEdit`/`onCreate` are only passed for super admins — the only accounts
// the backend lets change roles.
function RolesTab({ roles, groups, totalCount, isLoading, error, reload, onEdit, onCreate }) {
  if (isLoading && roles.length === 0) {
    return (
      <div className="border border-[#f0f1f3] bg-white px-4 py-16 text-center text-[14px] text-[#828a9b]">
        Loading roles…
      </div>
    );
  }
  if (error) {
    return (
      <div className="border border-[#f0f1f3] bg-white px-4 py-16 text-center text-[14px] text-[#cf251f]">
        {error}{" "}
        <button type="button" onClick={reload} className="cursor-pointer font-semibold underline">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {onCreate && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onCreate}
            className="flex h-10 cursor-pointer items-center gap-2 border border-[#dadde2] bg-white px-4 text-[14px] font-semibold text-[#48505e] transition-colors hover:border-[#9fa5b2] hover:text-black"
          >
            <Plus className="size-4" strokeWidth={2.5} />
            New role
          </button>
        </div>
      )}
      {roles.length === 0 ? (
        <div className="border border-[#f0f1f3] bg-white px-4 py-16 text-center text-[14px] text-[#828a9b]">
          No roles yet.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {roles.map((role) => (
            <RoleCard
              key={role.id}
              role={role}
              groups={groups}
              totalCount={totalCount}
              onEdit={onEdit}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default RolesTab;
