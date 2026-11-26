import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { Field, Notice, SaveBar, SelectInput, SettingsCard, ToggleRow } from "./ui";
import { useSectionForm } from "./useStoreSettings";

// Mirror the choices the API accepts (SESSION_TIMEOUT_CHOICES /
// LOCKOUT_ATTEMPT_CHOICES in store_settings/schemas.py).
const TIMEOUTS = [
  { value: "5", label: "5 minutes" },
  { value: "15", label: "15 minutes" },
  { value: "30", label: "30 minutes" },
  { value: "60", label: "1 hour" },
  { value: "240", label: "4 hours" },
  { value: "0", label: "Never" },
];
const LOCKOUTS = [
  { value: "3", label: "3 failed attempts" },
  { value: "5", label: "5 failed attempts" },
  { value: "10", label: "10 failed attempts" },
  { value: "0", label: "Never lock" },
];

function SecurityTab({ settings, onSaved, savedMessage }) {
  const form = useSectionForm("security", settings.security, onSaved);
  const { values, errors } = form;
  const twoFactor = settings.two_factor;
  const missing = twoFactor.members_without_app;

  return (
    <div className="flex flex-col gap-4">
      {/* Every console sign-in is confirmed with an emailed one-time code —
          the API has no way to skip it — so two-factor is always active. */}
      <div className="flex items-center gap-4 rounded-[12px] border border-[#eaecf0] bg-white p-4 shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[6px] bg-[#ecfdf3] text-[#12b76a]">
          <ShieldCheck className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold leading-[1.4] text-black">Two-factor authentication</p>
          <p className="text-[12px] font-medium leading-[1.4] text-[#828a9b]">
            Every team sign-in needs a one-time code sent to the member's email, for all{" "}
            {twoFactor.active_members} active member{twoFactor.active_members === 1 ? "" : "s"}.
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1.5 rounded-[4px] bg-[#ecfdf3] px-3 py-2 text-[14px] font-semibold text-[#12b76a]">
          <ShieldCheck className="size-4" strokeWidth={2} aria-hidden="true" />
          Active
        </span>
      </div>

      <SettingsCard
        title="Security policy"
        description="Sign-in rules that apply to every team member."
        footer={
          <SaveBar
            dirty={form.dirty}
            saving={form.saving}
            onDiscard={form.discard}
            onSave={() => form.save()}
            error={form.error}
            message={form.dirty ? "" : savedMessage}
          />
        }
      >
        <div className="flex flex-col gap-3 p-4">
          {missing.length > 0 && (
            <Notice
              title={`${missing.length} active member${missing.length === 1 ? " hasn't" : "s haven't"} added an authenticator app`}
            >
              {missing.join(", ")}. They still sign in with an emailed code; an app adds a second check on top.{" "}
              <Link to="/admin/staff-roles" className="underline underline-offset-2">
                Review the team
              </Link>
            </Notice>
          )}
          <ToggleRow
            title="New sign-in alerts"
            description="Email a member when their account signs in from a new device or browser."
            checked={values.new_sign_in_alerts}
            onChange={(value) => form.set("new_sign_in_alerts", value)}
            divider={false}
          />
          <div className="grid grid-cols-1 gap-4 border-t border-[#eaecf0] pt-4 sm:grid-cols-2">
            <Field
              label="Sign out after inactivity"
              htmlFor="security-timeout"
              hint="The console signs out after this long without activity."
              error={errors.session_timeout_minutes}
            >
              <SelectInput
                id="security-timeout"
                value={String(values.session_timeout_minutes)}
                onChange={(value) => form.set("session_timeout_minutes", Number(value))}
                options={TIMEOUTS}
              />
            </Field>
            <Field
              label="Lock account after"
              htmlFor="security-lockout"
              hint={`Wrong passwords in a row; the account unlocks after ${twoFactor.lockout_minutes} minutes.`}
              error={errors.lockout_attempts}
            >
              <SelectInput
                id="security-lockout"
                value={String(values.lockout_attempts)}
                onChange={(value) => form.set("lockout_attempts", Number(value))}
                options={LOCKOUTS}
              />
            </Field>
          </div>
        </div>
      </SettingsCard>
    </div>
  );
}

export default SecurityTab;
