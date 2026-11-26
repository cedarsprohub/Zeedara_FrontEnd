import { useRef, useState } from "react";
import { Mail, Trash2, Upload } from "lucide-react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import {
  confirmAdminEmailChange,
  removeAdminAvatar,
  requestAdminEmailChange,
  updateAdminProfile,
  uploadAdminAvatar,
} from "../../../api/admin/account";
import { formatDate } from "../Customers/data";
import { Card, CardHeader, Field, FormFooter, Modal } from "./ui";
import { inputCls, outlineBtn, primaryBtn } from "./styles";
import { fullNameOf, initialsOf, roleOf, squareAvatar } from "./profileUtils";

const toForm = (profile) => ({
  full_name: fullNameOf(profile),
  job_title: profile.job_title ?? "",
  phone_number: profile.phone_number ?? "",
  bio: profile.bio ?? "",
});

// Email moves through the shared two-step flow: password → code sent to the
// new address → confirm. Confirming signs every session out (the recovery
// address changed), so the console signs out afterwards.
function EmailChangeDialog({ currentEmail, onClose }) {
  const { accessToken, signOut } = useAdminAuth();
  const [step, setStep] = useState("request");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (step === "request") {
        if (email.trim().toLowerCase() === currentEmail.toLowerCase()) throw new Error("That's already your email address.");
        await requestAdminEmailChange({ new_email: email.trim(), current_password: password }, accessToken);
        setStep("confirm");
      } else {
        await confirmAdminEmailChange({ new_email: email.trim(), code: code.trim() }, accessToken);
        await signOut();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Change email address"
      description={step === "request" ? "We'll send a code to the new address to confirm it's yours." : `Enter the code we sent to ${email.trim()}.`}
      icon={Mail}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy} className={outlineBtn}>Cancel</button>
          <button type="submit" form="email-change" disabled={busy} className={`${primaryBtn} min-w-[116px]`}>
            {busy ? "Please wait…" : step === "request" ? "Send code" : "Confirm"}
          </button>
        </>
      }
    >
      <form id="email-change" onSubmit={submit} className="flex flex-col gap-4">
        {step === "request" ? (
          <>
            <Field label="New email address" required>
              {(id) => <input id={id} type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputCls} />}
            </Field>
            <Field label="Current password" required>
              {(id) => <input id={id} type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputCls} />}
            </Field>
          </>
        ) : (
          <Field label="Verification code" required hint="Once confirmed you'll be signed out everywhere and can sign in with the new address.">
            {(id) => <input id={id} inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(event) => setCode(event.target.value)} className={inputCls} />}
          </Field>
        )}
        {error && <p role="alert" className="text-[12px] font-medium text-[#cf251f]">{error}</p>}
      </form>
    </Modal>
  );
}

function ProfileSection({ profile, onSaved }) {
  const { accessToken } = useAdminAuth();
  const [form, setForm] = useState(() => toForm(profile));
  const [baseline, setBaseline] = useState(() => toForm(profile));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [changingEmail, setChangingEmail] = useState(false);
  const fileRef = useRef(null);

  const dirty = Object.keys(form).some((key) => form[key] !== baseline[key]);
  const set = (key) => (event) => {
    setForm((previous) => ({ ...previous, [key]: event.target.value }));
    setMessage("");
  };

  const save = async (event) => {
    event.preventDefault();
    if (!form.full_name.trim()) {
      setError("Enter your full name.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const patch = Object.fromEntries(Object.keys(form).filter((key) => form[key] !== baseline[key]).map((key) => [key, form[key].trim()]));
      const saved = await updateAdminProfile(patch, accessToken);
      onSaved(saved);
      setForm(toForm(saved));
      setBaseline(toForm(saved));
      setMessage("Profile saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const pickPhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError("");
    try {
      const blob = await squareAvatar(file);
      onSaved(await uploadAdminAvatar(blob, "avatar.png", accessToken));
    } catch (err) {
      setPhotoError(err.message);
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = async () => {
    setPhotoBusy(true);
    setPhotoError("");
    try {
      onSaved(await removeAdminAvatar(accessToken));
    } catch (err) {
      setPhotoError(err.message);
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader title="Profile" description="Your name and contact details as the team sees them." />
      <form onSubmit={save} noValidate>
        <div className="flex flex-col gap-4 px-4 py-[18px]">
          <div className="flex flex-wrap items-center gap-4">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="size-[72px] shrink-0 rounded-full object-cover" />
            ) : (
              <span className="flex size-[72px] shrink-0 items-center justify-center rounded-full text-[24px] font-bold tracking-[0.48px] text-white" style={{ backgroundImage: "linear-gradient(145deg, #cb9b4a 6%, #a66f17 94%)" }} aria-hidden="true">
                {initialsOf(profile)}
              </span>
            )}
            <div className="flex min-w-[200px] flex-1 flex-col gap-2 leading-[1.4]">
              <div className="font-medium">
                <p className="text-[14px] text-black">{fullNameOf(profile) || profile.email}</p>
                <p className="text-[12px] text-[#48505e]">{roleOf(profile)} · member since {formatDate(profile.created_at)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => fileRef.current?.click()} disabled={photoBusy} className="flex h-10 cursor-pointer items-center justify-center gap-[7px] rounded-[2px] border border-[#dadde2] bg-white px-4 text-[14px] font-semibold text-black shadow-[0px_1px_1px_rgba(16,24,40,0.05)] hover:border-[#9fa5b2] disabled:cursor-not-allowed disabled:opacity-60">
                  <Upload className="size-5" strokeWidth={1.75} />
                  {photoBusy ? "Uploading…" : profile.avatar_url ? "Change photo" : "Upload photo"}
                </button>
                {profile.avatar_url && (
                  <button type="button" onClick={removePhoto} disabled={photoBusy} className={`${outlineBtn} text-[#cf251f]`}>
                    <Trash2 className="size-4" strokeWidth={1.75} /> Remove
                  </button>
                )}
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={pickPhoto} className="hidden" />
              </div>
              {photoError ? (
                <p role="alert" className="text-[12px] font-medium text-[#cf251f]">{photoError}</p>
              ) : (
                <p className="text-[12px] font-medium text-[#48505e]">Square JPG or PNG works best. It is resized to 192 × 192.</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" required>
              {(id) => <input id={id} value={form.full_name} onChange={set("full_name")} autoComplete="name" maxLength={201} className={inputCls} />}
            </Field>
            <Field label="Job title">
              {(id) => <input id={id} value={form.job_title} onChange={set("job_title")} placeholder="e.g. Founder & Creative Director" maxLength={120} className={inputCls} />}
            </Field>
            <Field label="Email address" required>
              {(id) => (
                <div className="flex gap-2">
                  <input id={id} value={profile.email} readOnly className={`${inputCls} min-w-0 flex-1 bg-[#fcfcfc]`} />
                  <button type="button" onClick={() => setChangingEmail(true)} className={`${outlineBtn} h-auto shrink-0`}>Change</button>
                </div>
              )}
            </Field>
            <Field label="Phone">
              {(id) => <input id={id} type="tel" value={form.phone_number} onChange={set("phone_number")} placeholder="+234…" autoComplete="tel" maxLength={32} className={inputCls} />}
            </Field>
            <Field label="Short bio" className="sm:col-span-2">
              {(id) => <textarea id={id} rows={4} value={form.bio} onChange={set("bio")} placeholder="A line or two the team will see on your profile" maxLength={1000} className={`${inputCls} resize-y`} />}
            </Field>
          </div>
        </div>
        <FormFooter dirty={dirty} busy={busy} onDiscard={() => { setForm(baseline); setError(""); }} message={message} error={error} />
      </form>
      {changingEmail && <EmailChangeDialog currentEmail={profile.email} onClose={() => setChangingEmail(false)} />}
    </Card>
  );
}

export default ProfileSection;
