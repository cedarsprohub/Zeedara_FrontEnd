import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Seo from "../../../../components/shared/Seo";
import { useAdminAuth } from "../../../../context/AdminAuthContext.js";
import { inviteAdminStaff } from "../../../../api/admin/staff";
import { useRolesData } from "../useStaffRolesData";
import { fullName, groupPermissions } from "../data";
import Stepper from "./Stepper";
import StepDetails from "./StepDetails";
import StepPermissions from "./StepPermissions";
import StepReview from "./StepReview";

const HEADERS = {
  1: { title: "Add a user", subtitle: "They receive an email invitation" },
  2: {
    title: "Invite a team member",
    subtitle: "They receive an email invitation to set their own password.",
  },
  3: {
    title: "Invite a team member",
    subtitle: "Confirm the access this invitation grants, then send it.",
  },
};

function InviteUser() {
  const navigate = useNavigate();
  const { accessToken } = useAdminAuth();
  const { items: roles, permissions: catalogue, isLoading, error: loadError, reload } = useRolesData();
  const [step, setStep] = useState(1);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [roleName, setRoleName] = useState(null);
  // Extra grants on top of the role's own permissions.
  const [extra, setExtra] = useState(() => new Set());
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  // Until the admin picks one, default to the first customisable role.
  const role =
    roles.find((option) => option.name === roleName) ??
    roles.find((option) => !option.is_locked) ??
    roles[0] ??
    null;
  const groups = useMemo(() => groupPermissions(catalogue), [catalogue]);
  const fromRole = useMemo(() => new Set(role?.permissions ?? []), [role]);
  const granted = (code) => fromRole.has(code) || (!role?.is_locked && extra.has(code));

  const selectRole = (name) => {
    setRoleName(name);
    setExtra(new Set());
  };

  const togglePermission = (code) => {
    if (!role || role.is_locked || fromRole.has(code)) return;
    setExtra((previous) => {
      const next = new Set(previous);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const validateDetails = () => {
    const nextErrors = {};
    if (!firstName.trim()) nextErrors.firstName = "First name is required.";
    if (!lastName.trim()) nextErrors.lastName = "Last name is required.";
    if (!email.trim()) nextErrors.email = "Email address is required.";
    else if (!/^\S+@\S+\.\S+$/.test(email.trim()))
      nextErrors.email = "Enter a valid email address.";
    if (!role) nextErrors.role = "Choose a role.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const goToPermissions = () => {
    if (validateDetails()) setStep(2);
  };

  const sendInvitation = async () => {
    setSending(true);
    setSendError("");
    try {
      const { member, email_sent: emailSent } = await inviteAdminStaff(
        {
          email: email.trim(),
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          role: role.name,
          permissions: role.is_locked ? [] : [...extra],
        },
        accessToken,
      );
      navigate("/admin/staff-roles", {
        state: {
          notice: emailSent
            ? `Invitation sent to ${member.email}.`
            : `${fullName(member)} was added, but the invitation email couldn't be sent. Use "Resend invite" on their row to try again.`,
        },
      });
    } catch (err) {
      setSendError(err.message || "Couldn't send the invitation. Please try again.");
      setSending(false);
    }
  };

  const header = HEADERS[step];

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Seo title="Add a user" description="Invite a new Zeedara admin staff member." noindex />

      <div>
        <h1 className="text-[24px] font-bold text-[#262626]">{header.title}</h1>
        <p className="text-[12px] font-medium text-[#667085]">{header.subtitle}</p>
      </div>

      <Stepper current={step} />

      {(sendError || loadError) && (
        <p role="alert" className="bg-[#fae9e9] px-4 py-3 text-[13px] font-medium text-[#cf251f]">
          {sendError || loadError}{" "}
          {loadError && (
            <button type="button" onClick={reload} className="cursor-pointer font-semibold underline">
              Try again
            </button>
          )}
        </p>
      )}

      {step === 1 && (
        <StepDetails
          firstName={firstName}
          lastName={lastName}
          email={email}
          errors={errors}
          onFirstNameChange={setFirstName}
          onLastNameChange={setLastName}
          onEmailChange={setEmail}
          roles={roles}
          rolesLoading={isLoading}
          totalPermissions={catalogue.length}
          selectedRole={role}
          onSelectRole={selectRole}
        />
      )}

      {step === 2 && role && (
        <StepPermissions
          firstName={firstName}
          lastName={lastName}
          email={email}
          role={role}
          groups={groups}
          isChecked={granted}
          isLocked={(code) => fromRole.has(code)}
          onTogglePermission={togglePermission}
        />
      )}

      {step === 3 && role && (
        <StepReview
          firstName={firstName}
          lastName={lastName}
          email={email}
          role={role}
          groups={groups}
          isChecked={granted}
        />
      )}

      <div className="flex items-center justify-end gap-3 border-t border-[#f0f1f3] pt-5">
        <button
          type="button"
          disabled={sending}
          onClick={step === 1 ? () => navigate("/admin/staff-roles") : () => setStep(step - 1)}
          className="flex h-10 cursor-pointer items-center justify-center border border-[#dadde2] bg-white px-4 text-[14px] font-semibold text-[#48505e] transition-colors hover:border-(--primary-color) hover:text-black disabled:cursor-not-allowed disabled:opacity-60"
        >
          {step === 1 ? "Cancel" : "Back"}
        </button>
        <button
          type="button"
          disabled={sending || (step === 1 && isLoading)}
          onClick={
            step === 1 ? goToPermissions : step === 2 ? () => setStep(3) : sendInvitation
          }
          className="flex h-10 cursor-pointer items-center justify-center bg-(--primary-color) px-4 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {step === 1
            ? "Proceed to permissions"
            : step === 2
              ? "Continue to Review"
              : sending
                ? "Sending…"
                : "Send invitation"}
        </button>
      </div>
    </div>
  );
}

export default InviteUser;
