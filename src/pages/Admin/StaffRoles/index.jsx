import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ChevronDown,
  Lock,
  LockOpen,
  Mail,
  MoreVertical,
  Plus,
  Search,
  Send,
  ShieldCheck,
  ShieldOff,
  UserCog,
} from "lucide-react";
import Seo from "../../../components/shared/Seo";
import Pagination from "../../../components/admin/Pagination";
import Dropdown, { DropdownDivider, DropdownItem } from "../../../components/admin/Dropdown";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import {
  resendAdminStaffInvite,
  resetAdminStaffTwoFactor,
  setAdminStaffActive,
} from "../../../api/admin/staff";
import RolesTab from "./RolesTab";
import ActivityLogTab from "./ActivityLogTab";
import AccessPanel from "./AccessPanel";
import RoleEditorPanel from "./RoleEditorPanel";
import ConfirmDialog from "./ConfirmDialog";
import { useActivityData, useRolesData, useStaffData } from "./useStaffRolesData";
import {
  ACTIVITY_PAGE_SIZE,
  ACTIVITY_PERIODS,
  COLUMNS,
  PAGE_SIZE,
  TABS,
  formatDate,
  fullName,
  groupPermissions,
  initialsFor,
  relativeTime,
  roleLabel,
} from "./data";

// YYYY-MM-DD for `days` ago — the activity log's date_from.
function daysAgo(days) {
  if (!days) return "";
  const date = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}

// The ⋮ menu on each team row. Access changes and deactivation are
// super-admin only (the backend enforces it), and nobody can act on their
// own account from here.
function RowMenu({
  member,
  canManage,
  isSelf,
  onManage,
  onToggleActive,
  onResendInvite,
  onResetTwoFactor,
}) {
  const name = fullName(member);
  return (
    <Dropdown
      align="right"
      width={212}
      label={`Options for ${name}`}
      trigger={({ isOpen, toggle, ref }) => (
        <button
          ref={ref}
          type="button"
          onClick={toggle}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-label={`More actions for ${name}`}
          className="cursor-pointer p-1 text-[#828a9b] transition-colors hover:text-black"
        >
          <MoreVertical className="size-4" strokeWidth={2} />
        </button>
      )}
    >
      {(close) => (
        <>
          {canManage && !isSelf && (
            <>
              <DropdownItem icon={UserCog} onClick={() => { close(); onManage(member); }}>
                Change role &amp; access
              </DropdownItem>
              <DropdownDivider />
            </>
          )}
          {canManage && member.invite_pending && member.is_active && (
            <DropdownItem icon={Send} onClick={() => { close(); onResendInvite(member); }}>
              Resend invite
            </DropdownItem>
          )}
          <DropdownItem as="a" href={`mailto:${member.email}`} icon={Mail} onClick={close}>
            Send an email
          </DropdownItem>
          {canManage && !isSelf && member.two_factor_enabled && (
            <DropdownItem icon={ShieldOff} onClick={() => { close(); onResetTwoFactor(member); }}>
              Reset two-factor
            </DropdownItem>
          )}
          {canManage && !isSelf && (
            <>
              <DropdownDivider />
              {member.is_active ? (
                <DropdownItem tone="danger" icon={Lock} onClick={() => { close(); onToggleActive(member); }}>
                  Deactivate member
                </DropdownItem>
              ) : (
                <DropdownItem icon={LockOpen} onClick={() => { close(); onToggleActive(member); }}>
                  Reactivate member
                </DropdownItem>
              )}
            </>
          )}
        </>
      )}
    </Dropdown>
  );
}

function StaffRoles() {
  const navigate = useNavigate();
  const location = useLocation();
  const { admin, accessToken } = useAdminAuth();
  const isSuperAdmin = Boolean(admin?.is_super_admin);

  // ?tab=activity is how the topbar's "Activity log" link lands here.
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(() =>
    ["team", "roles", "activity"].includes(searchParams.get("tab")) ? searchParams.get("tab") : "team",
  );

  // A notice handed over by the invite wizard ("Invitation sent to …").
  const [notice, setNotice] = useState(() => location.state?.notice ?? "");
  useEffect(() => {
    if (location.state?.notice) navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [location.state, location.pathname, location.search, navigate]);
  const [noticeIsError, setNoticeIsError] = useState(false);
  const flash = useCallback((message, { error = false } = {}) => {
    setNotice(message);
    setNoticeIsError(error);
  }, []);

  // ---- team ----
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState({ key: "joined", direction: "desc" });
  const [page, setPage] = useState(1);
  const sortParam = `${sort.direction === "desc" ? "-" : ""}${sort.key}`;
  const team = useStaffData({
    q: query.trim(),
    sort: sortParam,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });
  const { items, total, summary } = team;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = (page - 1) * PAGE_SIZE;

  const applySort = (key) => {
    setSort((previous) =>
      previous.key === key
        ? { key, direction: previous.direction === "asc" ? "desc" : "asc" }
        : { key, direction: key === "name" || key === "role" ? "asc" : "desc" },
    );
    setPage(1);
  };

  // ---- roles ----
  const rolesData = useRolesData();
  const groups = useMemo(() => groupPermissions(rolesData.permissions), [rolesData.permissions]);

  // ---- activity ----
  const [activityFilters, setActivityFilters] = useState({
    q: "",
    category: "",
    actorId: "",
    period: "all",
    dateFrom: "",
  });
  const [activityPage, setActivityPage] = useState(1);
  const activityParams = {
    q: activityFilters.q.trim(),
    category: activityFilters.category,
    actorId: activityFilters.actorId,
    dateFrom: activityFilters.dateFrom,
  };
  const activity = useActivityData({
    ...activityParams,
    limit: ACTIVITY_PAGE_SIZE,
    offset: (activityPage - 1) * ACTIVITY_PAGE_SIZE,
  });
  const changeActivityFilters = (next) => {
    const period = ACTIVITY_PERIODS.find((option) => option.key === next.period);
    // The cut-off date is fixed when the period is picked, not on every render.
    setActivityFilters({
      ...next,
      dateFrom: next.period === activityFilters.period ? next.dateFrom : daysAgo(period?.days),
    });
    setActivityPage(1);
  };

  // ---- panels / dialogs ----
  const [managing, setManaging] = useState(null);
  const [editingRole, setEditingRole] = useState(undefined); // undefined = closed, null = new
  const [confirming, setConfirming] = useState(null);
  const [resettingTwoFactor, setResettingTwoFactor] = useState(null);

  const refreshAll = useCallback(() => {
    team.reload();
    rolesData.reload();
    activity.reload();
    // reload fns are stable; the objects around them aren't.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [team.reload, rolesData.reload, activity.reload]);

  const closeManaging = useCallback(() => setManaging(null), []);
  const doneManaging = useCallback(
    (message) => {
      setManaging(null);
      flash(message);
      refreshAll();
    },
    [flash, refreshAll],
  );
  const closeRoleEditor = useCallback(() => setEditingRole(undefined), []);
  const doneRoleEditor = useCallback(
    (message) => {
      setEditingRole(undefined);
      flash(message);
      refreshAll();
    },
    [flash, refreshAll],
  );

  const toggleActive = async () => {
    const member = confirming;
    await setAdminStaffActive(member.id, !member.is_active, accessToken);
    setConfirming(null);
    flash(
      member.is_active
        ? `${fullName(member)} has been deactivated and signed out.`
        : `${fullName(member)} has been reactivated.`,
    );
    refreshAll();
  };

  const resendInvite = async (member) => {
    try {
      const { email_sent: emailSent } = await resendAdminStaffInvite(member.id, accessToken);
      flash(
        emailSent
          ? `A new invitation was sent to ${member.email}. Earlier links no longer work.`
          : `A new invitation was created for ${fullName(member)}, but the email couldn't be sent. Try again shortly.`,
      );
      refreshAll();
    } catch (err) {
      flash(err.message || "Couldn't resend the invitation. Please try again.", { error: true });
    }
  };

  const resetTwoFactor = async () => {
    const member = resettingTwoFactor;
    await resetAdminStaffTwoFactor(member.id, accessToken);
    setResettingTwoFactor(null);
    flash(
      `Two-factor authentication was reset for ${fullName(member)}. They'll sign in with an emailed code until they set it up again.`,
    );
    refreshAll();
  };

  const tabCounts = {
    team: summary.members + summary.deactivated,
    roles: rolesData.items.length,
    activity: activity.total,
  };
  const withoutTwoFactor = summary.without_two_factor;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Seo title="Staff Roles" description="Zeedara admin staff and roles." noindex />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold text-[#262626]">Staff Roles</h1>
          <p className="text-[12px] font-medium text-[#667085]">
            {summary.members} active member{summary.members === 1 ? "" : "s"} · {summary.roles} role
            {summary.roles === 1 ? "" : "s"} · {summary.two_factor_enabled} with two-factor enabled
          </p>
        </div>

        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => navigate("/admin/staff-roles/invite")}
            className="flex cursor-pointer items-center gap-2 bg-(--primary-color) px-4 py-2.5 text-[14px] font-bold text-white transition-opacity hover:opacity-90"
          >
            <Plus className="size-[17px]" strokeWidth={2.5} />
            Add user
          </button>
        )}
      </div>

      {notice && (
        <p
          role={noticeIsError ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 px-4 py-3 text-[13px] font-medium ${
            noticeIsError ? "bg-[#fae9e9] text-[#cf251f]" : "bg-[#eefeec] text-[#0f9959]"
          }`}
        >
          {notice}
          <button type="button" onClick={() => setNotice("")} className="cursor-pointer font-semibold underline">
            Dismiss
          </button>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-1 border-b border-[#eaecf0]">
        {TABS.map((option) => {
          const isActive = option.key === tab;
          return (
            <button
              key={option.key}
              type="button"
              onClick={() => setTab(option.key)}
              aria-pressed={isActive}
              className={`flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-[14px] transition-colors ${
                isActive
                  ? "border-(--primary-color) font-bold text-(--primary-color)"
                  : "border-transparent font-medium text-[#575f71] hover:text-[#262626]"
              }`}
            >
              {option.label}
              <span
                className={`flex h-[18px] min-w-[18px] items-center justify-center rounded px-1 text-[12px] font-semibold ${
                  isActive ? "bg-[#fdf3e2] text-(--primary-color)" : "bg-[#f0f1f3] text-[#667085]"
                }`}
              >
                {tabCounts[option.key]}
              </span>
            </button>
          );
        })}
      </div>

      {tab === "roles" && (
        <RolesTab
          roles={rolesData.items}
          groups={groups}
          totalCount={rolesData.permissions.length}
          isLoading={rolesData.isLoading}
          error={rolesData.error}
          reload={rolesData.reload}
          onEdit={isSuperAdmin ? setEditingRole : undefined}
          onCreate={isSuperAdmin ? () => setEditingRole(null) : undefined}
        />
      )}

      {tab === "activity" && (
        <ActivityLogTab
          data={activity}
          filters={activityFilters}
          onFiltersChange={changeActivityFilters}
          page={activityPage}
          onPageChange={setActivityPage}
          exportParams={{
            q: activityParams.q || undefined,
            category: activityParams.category || undefined,
            actor_id: activityParams.actorId || undefined,
            date_from: activityParams.dateFrom || undefined,
          }}
        />
      )}

      {tab === "team" && (
        <>
          {withoutTwoFactor.length > 0 && (
            <div className="flex items-start gap-3 rounded-[4px] border border-[#efe0c8] bg-[#fff9f0] px-[15px] py-3">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-(--primary-color)" strokeWidth={1.75} />
              <p className="text-[12px] leading-[1.4]">
                <span className="font-bold text-(--primary-color)">
                  {withoutTwoFactor.length} active member
                  {withoutTwoFactor.length === 1 ? "" : "s"} without two-factor authentication
                </span>
                <br />
                <span className="font-medium text-[#667085]">
                  {withoutTwoFactor.join(", ")} — require 2FA under Settings → Security for anyone
                  who can refund or export data.
                </span>
              </p>
            </div>
          )}

          <div className="min-w-0 border border-[#f0f1f3] bg-white">
            <div className="flex items-center border-b border-[#f0f1f3] p-4">
              <div className="flex h-[39px] w-full max-w-[245px] items-center gap-2 border border-[#f0f1f3] bg-white px-3 focus-within:border-[#dadde2]">
                <Search className="size-4 shrink-0 text-[#9fa5b2]" strokeWidth={2} />
                <input
                  type="search"
                  aria-label="Search by name or email"
                  placeholder="Search by name or email"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                  className="min-w-0 flex-1 bg-transparent text-[14px] text-[#262626] placeholder:text-[#9fa5b2] focus:outline-none"
                />
              </div>
            </div>

            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#f0f1f3] bg-[#fcfcfc]">
                    {COLUMNS.map((column) => {
                      const isSorted = sort.key === column.key;
                      return (
                        <th
                          key={column.key}
                          scope="col"
                          aria-sort={isSorted ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
                          className="px-4 py-3"
                        >
                          <button
                            type="button"
                            onClick={() => applySort(column.key)}
                            className={`inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold transition-colors hover:text-[#262626] ${
                              isSorted ? "text-[#262626]" : "text-[#667085]"
                            }`}
                          >
                            {column.label}
                            <ChevronDown
                              className={`size-3.5 transition-transform ${
                                isSorted ? "text-[#262626]" : "text-[#9fa5b2]"
                              } ${isSorted && sort.direction === "asc" ? "rotate-180" : ""}`}
                              strokeWidth={2}
                            />
                          </button>
                        </th>
                      );
                    })}
                    <th scope="col" className="w-12 px-4 py-3">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {team.isLoading ? (
                    <tr>
                      <td colSpan={COLUMNS.length + 1} className="px-4 py-16 text-center text-[14px] text-[#828a9b]">
                        Loading team…
                      </td>
                    </tr>
                  ) : team.error ? (
                    <tr>
                      <td colSpan={COLUMNS.length + 1} className="px-4 py-16 text-center text-[14px] text-[#cf251f]">
                        {team.error}{" "}
                        <button type="button" onClick={team.reload} className="cursor-pointer font-semibold underline">
                          Try again
                        </button>
                      </td>
                    </tr>
                  ) : items.length === 0 ? (
                    <tr>
                      <td colSpan={COLUMNS.length + 1} className="px-4 py-16 text-center text-[14px] text-[#828a9b]">
                        No staff match this search.
                      </td>
                    </tr>
                  ) : (
                    items.map((member) => {
                      const name = fullName(member);
                      const isSelf = admin?.id === member.id;
                      return (
                        <tr
                          key={member.id}
                          className={`border-b border-[#f0f1f3] last:border-0 hover:bg-[#fcfcfc] ${
                            member.is_active ? "" : "opacity-60"
                          }`}
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-(--primary-color) text-[12px] font-bold text-white">
                                {initialsFor(name)}
                              </span>
                              <div className="min-w-0">
                                <span className="flex items-center gap-1.5">
                                  <span className="truncate text-[14px] font-semibold text-[#262626]">{name}</span>
                                  {isSelf && (
                                    <span className="shrink-0 rounded-full border border-[#efe0c8] bg-[#fff9f0] px-2 py-0.5 text-[11px] font-semibold text-(--primary-color)">
                                      You
                                    </span>
                                  )}
                                  {member.invite_pending && member.is_active && (
                                    <span
                                      title="Hasn't accepted the email invitation yet"
                                      className="shrink-0 rounded-full border border-[#efe0c8] bg-[#fff9f0] px-2 py-0.5 text-[11px] font-semibold text-[#b54708]"
                                    >
                                      Invite pending
                                    </span>
                                  )}
                                  {!member.is_active && (
                                    <span className="shrink-0 rounded-full border border-[#eaecf0] bg-[#f2f4f7] px-2 py-0.5 text-[11px] font-semibold text-[#475467]">
                                      Deactivated
                                    </span>
                                  )}
                                </span>
                                <p className="truncate text-[12px] text-[#828a9b]">{member.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[14px] font-semibold text-[#262626]">
                            {roleLabel(member.role)}
                            {member.extra_permissions.length > 0 && (
                              <span className="ml-1.5 text-[12px] font-medium text-[#828a9b]">
                                +{member.extra_permissions.length}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-[14px] text-[#667085]">
                            {relativeTime(member.last_active_at)}
                          </td>
                          <td className="px-4 py-3 text-[14px] text-[#667085]">{formatDate(member.joined_at)}</td>
                          <td className="px-4 py-3">
                            <RowMenu
                              member={member}
                              canManage={isSuperAdmin}
                              isSelf={isSelf}
                              onManage={setManaging}
                              onToggleActive={setConfirming}
                              onResendInvite={resendInvite}
                              onResetTwoFactor={setResettingTwoFactor}
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#f0f1f3] px-4 py-4">
              <p className="text-[14px] text-[#667085]">
                Showing{" "}
                <span className="font-semibold text-[#262626]">
                  {total === 0 ? 0 : start + 1}–{Math.min(start + PAGE_SIZE, total)}
                </span>{" "}
                of <span className="font-semibold text-[#262626]">{total}</span>
              </p>

              <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
            </div>
          </div>
        </>
      )}

      {managing && (
        <AccessPanel
          member={managing}
          roles={rolesData.items}
          groups={groups}
          onClosed={closeManaging}
          onDone={doneManaging}
        />
      )}

      {editingRole !== undefined && (
        <RoleEditorPanel
          role={editingRole}
          groups={groups}
          onClosed={closeRoleEditor}
          onDone={doneRoleEditor}
        />
      )}

      {confirming && (
        <ConfirmDialog
          title={confirming.is_active ? `Deactivate ${fullName(confirming)}?` : `Reactivate ${fullName(confirming)}?`}
          body={
            confirming.is_active
              ? "They'll be signed out everywhere and won't be able to sign in until reactivated."
              : "They'll be able to sign in again with their existing role and permissions."
          }
          confirmLabel={confirming.is_active ? "Deactivate" : "Reactivate"}
          tone={confirming.is_active ? "danger" : "primary"}
          onConfirm={toggleActive}
          onClose={() => setConfirming(null)}
        />
      )}

      {resettingTwoFactor && (
        <ConfirmDialog
          title={`Reset two-factor for ${fullName(resettingTwoFactor)}?`}
          body="Their authenticator app and backup codes stop working and they're signed out everywhere. Until they set it up again, sign-in uses a code emailed to them. Only do this once you've confirmed who's asking."
          confirmLabel="Reset two-factor"
          tone="danger"
          onConfirm={resetTwoFactor}
          onClose={() => setResettingTwoFactor(null)}
        />
      )}
    </div>
  );
}

export default StaffRoles;
