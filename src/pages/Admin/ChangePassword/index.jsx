import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Eye, EyeOff, Lock } from "lucide-react";
import Seo from "../../../components/shared/Seo";
import logo from "../../../assets/admin/zeedara_logo_vertical.png";
import { changeAdminPassword } from "../../../api/admin/account";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";

// Mirrors the backend password policy (and Account settings → Password).
const RULES = [
  ["At least 8 characters", (value) => value.length >= 8],
  ["At least one letter", (value) => /[A-Za-z]/.test(value)],
  ["At least one number", (value) => /\d/.test(value)],
];

const fieldBox =
  "flex h-[52.2px] items-center gap-[7.2px] border border-[#dadde2] px-[15.3px] focus-within:border-(--primary-color)";
const inputCls =
  "min-w-0 flex-1 bg-transparent text-[12.6px] text-black placeholder:text-[#9fa5b2] focus:outline-none";

function PasswordField({ id, label, value, onChange, autoComplete }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="flex flex-col gap-[7.2px]">
      <label htmlFor={id} className="text-[12.6px] font-medium text-[#575f71]">
        {label}
      </label>
      <div className={fieldBox}>
        <Lock className="size-[15.3px] shrink-0 text-[#9fa5b2]" strokeWidth={2} />
        <input
          id={id}
          type={visible ? "text" : "password"}
          required
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={inputCls}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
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

// Shown (by RequireAdminAuth) to staff still on a password someone else chose,
// such as the temporary one emailed before invites became set-password links.
// The API refuses everything else until this succeeds.
function AdminChangePassword() {
  const navigate = useNavigate();
  const { accessToken, admin, updateAdmin, signOut } = useAdminAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const differs = Boolean(next) && next !== current;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!current) return setError("Enter the password you signed in with.");
    if (!RULES.every(([, test]) => test(next))) {
      return setError("Your new password doesn't meet the rules below.");
    }
    if (next !== confirm) return setError("The new passwords don't match.");
    if (next === current) return setError("Choose a password different from your current one.");

    setIsSubmitting(true);
    try {
      await changeAdminPassword({ current_password: current, new_password: next }, accessToken);
      updateAdmin({ must_change_password: false, password_changed_at: new Date().toISOString() });
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err?.message || "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#faf4eb] p-4">
      <Seo title="Choose a new password" description="Zeedara admin access." noindex />

      {/* Same card as Admin Login (Figma × 0.9). */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex w-full max-w-[459px] flex-col items-center gap-[28.8px] bg-white p-[21.6px] sm:p-[36px]"
      >
        <div className="flex flex-col items-center gap-[10.8px]">
          <img src={logo} alt="Zeedara" width="112" height="60" className="h-[60.2px] w-[111.6px]" />
          <h1 className="text-center font-['Anton'] text-[32.4px] leading-[1.4] tracking-[-0.648px] text-black">
            Choose a new password
          </h1>
          <p className="text-center text-[12.6px] leading-[1.5] text-[#575f71]">
            {admin?.first_name ? `Welcome, ${admin.first_name}. ` : ""}
            Your account still uses a password that was set for you. Choose your own
            to continue to the console.
          </p>
        </div>

        <div className="flex w-full flex-col gap-[18px]">
          <PasswordField
            id="current-password"
            label="Current password"
            value={current}
            onChange={setCurrent}
            autoComplete="current-password"
          />
          <PasswordField
            id="new-password"
            label="New password"
            value={next}
            onChange={setNext}
            autoComplete="new-password"
          />
          <PasswordField
            id="confirm-password"
            label="Confirm new password"
            value={confirm}
            onChange={setConfirm}
            autoComplete="new-password"
          />

          <ul className="flex flex-col gap-[5.4px]" aria-label="Password rules">
            {RULES.map(([label, test]) => {
              const met = test(next);
              return (
                <li
                  key={label}
                  className={`flex items-center gap-[7.2px] text-[12.6px] ${met ? "text-[#0f9959]" : "text-[#575f71]"}`}
                >
                  <Check
                    className={`size-[13.5px] shrink-0 ${met ? "opacity-100" : "opacity-30"}`}
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                  <span>
                    {label}
                    <span className="sr-only">{met ? " (met)" : " (not met yet)"}</span>
                  </span>
                </li>
              );
            })}
            <li
              className={`flex items-center gap-[7.2px] text-[12.6px] ${differs ? "text-[#0f9959]" : "text-[#575f71]"}`}
            >
              <Check
                className={`size-[13.5px] shrink-0 ${differs ? "opacity-100" : "opacity-30"}`}
                strokeWidth={2.5}
                aria-hidden="true"
              />
              <span>
                Different from your current password
                <span className="sr-only">{differs ? " (met)" : " (not met yet)"}</span>
              </span>
            </li>
          </ul>
        </div>

        {error && (
          <p role="alert" className="w-full text-[12.6px] text-red-600">
            {error}
          </p>
        )}

        <div className="flex w-full flex-col gap-[10.8px]">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full cursor-pointer bg-(--primary-color) px-[21.6px] py-[14.4px] text-center text-[14.4px] font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Saving…" : "Save and continue"}
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="cursor-pointer text-center text-[12.6px] text-[#575f71] underline-offset-2 hover:underline"
          >
            Sign out
          </button>
        </div>
      </form>
    </div>
  );
}

export default AdminChangePassword;
