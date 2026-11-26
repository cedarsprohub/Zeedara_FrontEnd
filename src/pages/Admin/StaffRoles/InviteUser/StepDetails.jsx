import { roleLabel } from "../data";
import { roleDescription } from "./data";

function Field({ label, required, value, onChange, error, type = "text", placeholder }) {
  return (
    <label className="flex flex-1 flex-col gap-2">
      <span className="flex items-center gap-1 text-[12px] font-semibold text-[#48505e]">
        {label}
        {required && <span className="text-[#cf251f]">*</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={`w-full border px-[17px] py-[13px] text-[14px] text-[#262626] placeholder:text-[#9fa5b2] focus:outline-none ${
          error ? "border-[#cf251f]" : "border-[#dadde2] focus:border-(--primary-color)"
        }`}
      />
      {error && <span className="text-[11px] font-medium text-[#cf251f]">{error}</span>}
    </label>
  );
}

function RoleOption({ role, totalPermissions, isSelected, onSelect }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      onClick={() => onSelect(role.name)}
      className={`flex min-w-[220px] flex-1 cursor-pointer items-start gap-2.5 border px-3.5 py-4 text-left transition-colors ${
        isSelected ? "border-2 border-(--primary-color)" : "border-[#e5e7eb] hover:border-[#dadde2]"
      }`}
    >
      <span
        className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border ${
          isSelected ? "border-4 border-(--primary-color)" : "border-[#e5e7eb]"
        }`}
      />
      <span className="flex flex-1 flex-col gap-1">
        <span className="flex items-center gap-1.5">
          <span className="text-[13px] font-semibold text-[#101828]">{roleLabel(role.name)}</span>
          {role.is_locked && (
            <span className="rounded-[4px] border border-[#e3caa1] bg-[#faf4eb] px-1.5 py-0.5 text-[10px] font-semibold text-(--primary-color)">
              Locked
            </span>
          )}
        </span>
        <span className="text-[11px] font-medium text-[#667085]">{roleDescription(role)}</span>
        <span className="text-[11px] font-semibold text-[#575f71]">
          {role.permissions.length} of {totalPermissions} permissions
        </span>
      </span>
    </button>
  );
}

function StepDetails({
  firstName,
  lastName,
  email,
  errors,
  onFirstNameChange,
  onLastNameChange,
  onEmailChange,
  roles,
  rolesLoading,
  totalPermissions,
  selectedRole,
  onSelectRole,
}) {
  return (
    <>
      <div className="flex flex-col gap-5 border border-[#e5e7eb] bg-white p-5">
        <p className="text-[14px] font-semibold text-[#101828]">Member details</p>

        <div className="flex flex-col gap-4 sm:flex-row">
          <Field
            label="First Name"
            required
            value={firstName}
            onChange={onFirstNameChange}
            error={errors.firstName}
          />
          <Field
            label="Last Name"
            required
            value={lastName}
            onChange={onLastNameChange}
            error={errors.lastName}
          />
        </div>

        <div className="flex flex-col gap-4 sm:flex-row">
          <Field
            label="Email address"
            required
            type="email"
            value={email}
            onChange={onEmailChange}
            error={errors.email}
          />

          <div className="flex flex-1 flex-col justify-end gap-2 pb-[2px]">
            <p className="text-[12px] font-medium text-[#667085]">
              They&apos;ll get an email with a link to set their own password. The link
              works once and expires after 72 hours.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 border border-[#e5e7eb] bg-white p-5">
        <div className="flex flex-col gap-0.5">
          <p className="text-[14px] font-semibold text-black">Choose a role</p>
          <p className="text-[12px] font-medium text-[#667085]">
            The role sets a starting permission set. You can adjust it on the next step.
          </p>
        </div>

        <div role="radiogroup" aria-label="Role" className="flex flex-col flex-wrap gap-3 sm:flex-row">
          {rolesLoading && roles.length === 0 ? (
            <p className="text-[12px] font-medium text-[#667085]">Loading roles…</p>
          ) : (
            roles.map((role) => (
              <RoleOption
                key={role.id}
                role={role}
                totalPermissions={totalPermissions}
                isSelected={selectedRole?.id === role.id}
                onSelect={onSelectRole}
              />
            ))
          )}
        </div>
        {errors.role && <span className="text-[11px] font-medium text-[#cf251f]">{errors.role}</span>}

        <div className="border border-[#efe0c8] bg-[#fff9f0] px-[15px] py-3">
          <p className="text-[12px] font-medium text-(--primary-color)">
            Super admin grants unrestricted access and cannot be customised or restricted
            later. Two-factor authentication is mandatory for this role.
          </p>
        </div>
      </div>
    </>
  );
}

export default StepDetails;
