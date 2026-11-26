import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Check, Eye, EyeOff, Lock, X } from "lucide-react";
import Seo from "../../../components/shared/Seo";
import logo from "../../../assets/admin/zeedara_logo_vertical.png";
import { acceptStaffInvite, getStaffInvite } from "../../../api/admin/auth";
import { ApiError } from "../../../api/client";

// The same rules the backend enforces (auth/schemas.py _validate_password).
const RULES = [
  { label: "At least 8 characters", test: (value) => value.length >= 8 },
  { label: "An uppercase letter", test: (value) => /[A-Z]/.test(value) },
  { label: "A lowercase letter", test: (value) => /[a-z]/.test(value) },
  { label: "A number", test: (value) => /\d/.test(value) },
];

// What to say when the link itself is the problem (vs. a bad password).
const LINK_ERRORS = {
  invite_used: "This invitation has already been used.",
  invite_expired: "This invitation has expired.",
  invite_replaced: "A newer invitation was sent.",
  invite_invalid: "This invitation link isn't valid.",
};

function PasswordField({ id, label, value, onChange, autoComplete }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="flex flex-col gap-[7.2px]">
      <label htmlFor={id} className="text-[12.6px] font-medium text-[#575f71]">
        {label}
      </label>
      <div className="flex h-[52.2px] items-center gap-[7.2px] border border-[#dadde2] px-[15.3px] focus-within:border-(--primary-color)">
        <Lock className="size-[15.3px] shrink-0 text-[#9fa5b2]" strokeWidth={2} />
        <input
          id={id}
          type={visible ? "text" : "password"}
          required
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-[12.6px] text-black placeholder:text-[#9fa5b2] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="shrink-0 cursor-pointer text-[#9fa5b2]"
        >
          {visible ? (
            <Eye className="size-[17.1px]" strokeWidth={2} />
          ) : (
            <EyeOff className="size-[17.1px]" strokeWidth={2} />
          )}
        </button>
      </div>
    </div>
  );
}

// Public page an invited staff member lands on from the invitation email.
// Styled like the admin Login card (Figma values × 0.9).
function AcceptInvite() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [invite, setInvite] = useState(null);
  // { code, message } when the link can't be used at all.
  const [linkError, setLinkError] = useState(
    token ? null : { code: "invite_invalid", message: "This link is missing its invitation code." },
  );
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    getStaffInvite(token)
      .then((details) => {
        if (active) setInvite(details);
      })
      .catch((err) => {
        if (!active) return;
        setLinkError({
          code: err instanceof ApiError ? err.code : "",
          message:
            err instanceof ApiError
              ? err.message
              : "We couldn't check this invitation. Please try again.",
        });
      });
    return () => {
      active = false;
    };
  }, [token]);

  const unmet = RULES.filter((rule) => !rule.test(password));
  const mismatch = confirm.length > 0 && confirm !== password;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (unmet.length > 0) {
      setError("Your password doesn't meet every rule yet.");
      return;
    }
    if (password !== confirm) {
      setError("The passwords don't match.");
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await acceptStaffInvite(token, password);
      navigate("/admin/login", {
        replace: true,
        state: {
          email: result?.email || invite?.email,
          notice: "Your account is ready. Sign in with your new password.",
        },
      });
    } catch (err) {
      if (err instanceof ApiError && LINK_ERRORS[err.code]) {
        setLinkError({ code: err.code, message: err.message });
      } else {
        setError(err instanceof ApiError ? err.message : "Something went wrong.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const name = invite
    ? [invite.first_name, invite.last_name].filter(Boolean).join(" ") || invite.email
    : "";

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#faf4eb] p-4">
      <Seo title="Accept invitation" description="Zeedara admin access." noindex />

      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-[459px] flex-col items-center gap-[28.8px] bg-white p-[21.6px] sm:p-[36px]"
      >
        <div className="flex flex-col items-center gap-[10.8px]">
          <img
            src={logo}
            alt="Zeedara"
            width="112"
            height="60"
            className="h-[60.2px] w-[111.6px]"
          />
          <h1 className="text-center font-['Anton'] text-[32.4px] leading-[1.4] tracking-[-0.648px] text-black">
            {linkError ? LINK_ERRORS[linkError.code] || "Invitation unavailable" : "Join the team"}
          </h1>
        </div>

        {linkError ? (
          <div className="flex w-full flex-col gap-[18px]">
            <p className="text-center text-[12.6px] text-[#575f71]">{linkError.message}</p>
            {linkError.code === "invite_used" ? (
              <Link
                to="/admin/login"
                className="w-full bg-(--primary-color) px-[21.6px] py-[14.4px] text-center text-[14.4px] font-bold text-white transition-opacity hover:opacity-90"
              >
                Go to sign in
              </Link>
            ) : (
              <p className="text-center text-[12.6px] text-[#575f71]">
                Ask a super admin to resend your invitation from Staff Roles.
              </p>
            )}
          </div>
        ) : !invite ? (
          <p className="text-[12.6px] text-[#575f71]" role="status">
            Checking your invitation…
          </p>
        ) : (
          <>
            <div className="w-full border border-[#dadde2] bg-[#fcfcfc] px-[15.3px] py-[12.6px] text-[12.6px] text-black">
              <p className="font-semibold">{name}</p>
              <p className="text-[#575f71]">{invite.email}</p>
              <p className="mt-[5.4px] text-[#575f71]">
                Role: <span className="font-medium text-black">{invite.role_label}</span>
              </p>
            </div>

            <div className="flex w-full flex-col gap-[18px]">
              <PasswordField
                id="invite-password"
                label="Create password"
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
              />
              <ul className="grid grid-cols-1 gap-[5.4px] sm:grid-cols-2" aria-label="Password rules">
                {RULES.map((rule) => {
                  const met = rule.test(password);
                  const Icon = met ? Check : X;
                  return (
                    <li
                      key={rule.label}
                      className={`flex items-center gap-[5.4px] text-[12px] ${
                        met ? "text-[#0f9959]" : "text-[#667085]"
                      }`}
                    >
                      <Icon className="size-[13px] shrink-0" strokeWidth={2.5} aria-hidden="true" />
                      {rule.label}
                      <span className="sr-only">{met ? "(met)" : "(not met)"}</span>
                    </li>
                  );
                })}
              </ul>
              <PasswordField
                id="invite-confirm"
                label="Confirm password"
                value={confirm}
                onChange={setConfirm}
                autoComplete="new-password"
              />
              {mismatch && (
                <p className="-mt-[9px] text-[12px] text-[#cf251f]">The passwords don&apos;t match.</p>
              )}
            </div>

            {error && <p className="w-full text-[12.6px] text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full cursor-pointer bg-(--primary-color) px-[21.6px] py-[14.4px] text-center text-[14.4px] font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Activating…" : "Activate account"}
            </button>
          </>
        )}
      </form>
    </div>
  );
}

export default AcceptInvite;
