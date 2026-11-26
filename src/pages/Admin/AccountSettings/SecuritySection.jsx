import { useCallback, useEffect, useState } from "react";
import { Copy, Download, KeyRound, Layers, LogOut, Monitor, ShieldCheck, Smartphone } from "lucide-react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import {
  changeAdminPassword,
  disableAdminTwoFactor,
  enableAdminTwoFactor,
  getAdminBackupCodeStatus,
  listAdminSessions,
  regenerateAdminBackupCodes,
  revokeAdminSession,
  revokeOtherAdminSessions,
  startAdminTwoFactor,
} from "../../../api/admin/account";
import { formatDate } from "../Customers/data";
import { whenLabel } from "../Notifications/data";
import { Card, CardHeader, Field, FormFooter, Modal } from "./ui";
import { inputCls, outlineBtn, primaryBtn } from "./styles";

const EMPTY_PASSWORDS = { current: "", next: "", confirm: "" };
// Mirrors the backend password policy's headline rule.
const strongEnough = (value) => value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value);

function PasswordCard({ profile, onChanged }) {
  const { accessToken } = useAdminAuth();
  const [form, setForm] = useState(EMPTY_PASSWORDS);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const dirty = Object.values(form).some(Boolean);
  const set = (key) => (event) => {
    setForm((previous) => ({ ...previous, [key]: event.target.value }));
    setMessage("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.current) return setError("Enter your current password.");
    if (!strongEnough(form.next)) return setError("Use at least 8 characters, with a letter and a number.");
    if (form.next !== form.confirm) return setError("The new passwords don't match.");
    setBusy(true);
    try {
      const { message: done } = await changeAdminPassword({ current_password: form.current, new_password: form.next }, accessToken);
      setForm(EMPTY_PASSWORDS);
      setMessage(done);
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const changedLine = profile.password_changed_at
    ? `Last changed ${formatDate(profile.password_changed_at)}.`
    : "You have not changed your password since your account was created.";

  return (
    <Card>
      <CardHeader title="Password" description={changedLine} />
      <form onSubmit={submit} noValidate>
        <div className="flex flex-col gap-4 px-4 py-[18px]">
          <Field label="Current password" required>
            {(id) => <input id={id} type="password" autoComplete="current-password" value={form.current} onChange={set("current")} className={inputCls} />}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="New password" required hint="At least 8 characters, with a letter and a number.">
              {(id) => <input id={id} type="password" autoComplete="new-password" value={form.next} onChange={set("next")} className={inputCls} />}
            </Field>
            <Field label="Confirm new password">
              {(id) => <input id={id} type="password" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} className={inputCls} />}
            </Field>
          </div>
        </div>
        <FormFooter dirty={dirty} busy={busy} saveLabel="Update password" onDiscard={() => { setForm(EMPTY_PASSWORDS); setError(""); }} message={message} error={error} />
      </form>
    </Card>
  );
}

// "Set up two-factor authentication" (Figma 4263:39674): setup key, copy, and
// a 6-digit code that confirms the app is paired.
function TwoFactorSetupDialog({ onClose, onEnabled }) {
  const { accessToken } = useAdminAuth();
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    startAdminTwoFactor(accessToken)
      .then((data) => active && setSetup(data))
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [accessToken]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(setup.secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Couldn't copy. Select the key and copy it by hand.");
    }
  };

  const verify = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      onEnabled(await enableAdminTwoFactor(code.replace(/\s/g, ""), accessToken));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const rowCls = "flex min-h-12 items-center border-b border-[#eaecf0] py-2.5 text-[12px] leading-[1.4]";
  return (
    <Modal
      title="Set up two-factor authentication"
      description="Use Google Authenticator, Microsoft Authenticator, 1Password or Authy."
      icon={Layers}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy} className={outlineBtn}>Cancel</button>
          <button type="submit" form="two-factor" disabled={busy || !setup || code.replace(/\s/g, "").length !== 6} className={`${primaryBtn} w-[116px]`}>
            {busy ? "Verifying…" : "Verify"}
          </button>
        </>
      }
    >
      <form id="two-factor" onSubmit={verify} className="flex flex-col gap-4">
        <dl className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)]">
          <dt className={`${rowCls} font-semibold text-[#667085]`}>1. Add an account</dt>
          <dd className={`${rowCls} font-medium text-[#3a404c]`}>
            <span>In your authenticator app choose <strong>Enter a setup key</strong>.</span>
          </dd>
          <dt className={`${rowCls} font-semibold text-[#667085]`}>2. Setup key</dt>
          <dd className={`${rowCls} flex-wrap gap-2`}>
            {setup ? (
              <>
                <code className="rounded-[6px] border border-dashed border-[#d0d5dd] bg-[#f2f4f7] px-2 py-0.5 font-mono text-[13px] font-semibold break-all text-[#344054]">{setup.formatted_secret}</code>
                <button type="button" onClick={copy} className="flex h-[34px] cursor-pointer items-center gap-[7px] rounded-[6px] px-3 font-medium text-[#3a404c] hover:bg-[#f9fafb]">
                  <Copy className="size-4" strokeWidth={1.75} /> {copied ? "Copied" : "Copy"}
                </button>
              </>
            ) : (
              <span className="text-[#828a9b]">{error ? "—" : "Generating…"}</span>
            )}
          </dd>
          <dt className={`${rowCls} font-semibold text-[#667085]`}>3. Verify</dt>
          <dd className={`${rowCls} font-medium text-[#3a404c]`}>Type the 6-digit code the app shows.</dd>
        </dl>
        <Field label="Verification code" error={error}>
          {(id) => (
            <input
              id={id}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/[^\d ]/g, ""))}
              className={`${inputCls} tracking-[0.3em]`}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}

function DisableTwoFactorDialog({ onClose, onDisabled }) {
  const { accessToken } = useAdminAuth();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      onDisabled(await disableAdminTwoFactor(password, accessToken));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      title="Turn off two-factor authentication"
      description="Sign-in will go back to a code sent to your email."
      icon={ShieldCheck}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy} className={outlineBtn}>Keep it on</button>
          <button type="submit" form="two-factor-off" disabled={busy || !password} className="flex h-10 cursor-pointer items-center justify-center rounded-[2px] bg-[#cf251f] px-4 text-[14px] font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
            {busy ? "Turning off…" : "Turn off"}
          </button>
        </>
      }
    >
      <form id="two-factor-off" onSubmit={submit}>
        <Field label="Current password" required error={error}>
          {(id) => <input id={id} type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputCls} />}
        </Field>
      </form>
    </Modal>
  );
}

// The eight single-use recovery codes, shown once (after enabling 2FA or
// generating a new set). Only hashes are kept server-side, so this is the one
// chance to save them.
function BackupCodesDialog({ codes, onClose }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const text = ["Zeedara admin backup codes", "Each code works once. Keep them somewhere safe.", "", ...codes, ""].join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Couldn't copy. Select the codes and copy them by hand.");
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "zeedara-admin-backup-codes.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal
      title="Save your backup codes"
      description="If you lose your phone, sign in with one of these instead of an authenticator code. Each works once, and this is the only time they're shown."
      icon={KeyRound}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={copy} className={`${outlineBtn} gap-2`}>
            <Copy className="size-4" strokeWidth={1.75} /> {copied ? "Copied" : "Copy"}
          </button>
          <button type="button" onClick={download} className={`${outlineBtn} gap-2`}>
            <Download className="size-4" strokeWidth={1.75} /> Download
          </button>
          <button type="button" onClick={onClose} className={primaryBtn}>
            I&apos;ve saved them
          </button>
        </>
      }
    >
      <ul className="grid grid-cols-2 gap-2 rounded-[4px] border border-dashed border-[#d0d5dd] bg-[#f9fafb] p-4" aria-label="Backup codes">
        {codes.map((code) => (
          <li key={code} className="text-center font-mono text-[15px] font-semibold tracking-[0.08em] text-[#344054]">
            {code}
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="pt-2 text-[12px] font-medium text-[#cf251f]">{error}</p>}
    </Modal>
  );
}

function RegenerateCodesDialog({ onClose, onGenerated }) {
  const { accessToken } = useAdminAuth();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { codes } = await regenerateAdminBackupCodes(password, accessToken);
      onGenerated(codes);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <Modal
      title="Generate new backup codes"
      description="Your current backup codes stop working straight away."
      icon={KeyRound}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy} className={outlineBtn}>Cancel</button>
          <button type="submit" form="backup-codes-new" disabled={busy || !password} className={primaryBtn}>
            {busy ? "Generating…" : "Generate"}
          </button>
        </>
      }
    >
      <form id="backup-codes-new" onSubmit={submit}>
        <Field label="Current password" required error={error}>
          {(id) => <input id={id} type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputCls} />}
        </Field>
      </form>
    </Modal>
  );
}

// "N unused backup codes" + "Generate new codes", under the 2FA card when on.
function BackupCodesRow({ reloadKey, onRegenerate }) {
  const { accessToken } = useAdminAuth();
  const [remaining, setRemaining] = useState(null);
  useEffect(() => {
    let active = true;
    getAdminBackupCodeStatus(accessToken)
      .then((data) => active && setRemaining(data.remaining))
      .catch(() => active && setRemaining(null));
    return () => {
      active = false;
    };
  }, [accessToken, reloadKey]);

  let status = "Single-use codes for when you can't reach your phone.";
  if (remaining === 0) status = "You've used every backup code. Generate a new set.";
  else if (remaining !== null) status = `${remaining} of 8 unused.`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eaecf0] px-4 py-[14px]">
      <div className="flex items-center gap-[10px]">
        <KeyRound className="size-5 shrink-0 text-[#667085]" strokeWidth={1.5} aria-hidden="true" />
        <div className="text-[12px] leading-[1.4]">
          <p className="font-semibold text-[#2e323c]">Backup codes</p>
          <p className={remaining === 0 ? "font-medium text-[#cf251f]" : "text-[#667085]"}>{status}</p>
        </div>
      </div>
      <button type="button" onClick={onRegenerate} className={outlineBtn}>
        Generate new codes
      </button>
    </div>
  );
}

// The "Two factor authentication" component (Figma 4263:39377): Setup when
// off, Active when on.
function TwoFactorCard({ profile, onProfile }) {
  const [dialog, setDialog] = useState(null);
  // Plaintext backup codes, only while the "save them" dialog is open.
  const [freshCodes, setFreshCodes] = useState(null);
  const [codesKey, setCodesKey] = useState(0);
  const on = profile.two_factor_enabled;
  const showCodes = (codes) => {
    setDialog(null);
    setFreshCodes(codes);
    setCodesKey((value) => value + 1);
  };
  return (
    <Card>
      <CardHeader
        title="Two-factor authentication"
        description={
          on
            ? "Sign-in asks for the code from your authenticator app. Emailed codes no longer work for your account."
            : "Add an authenticator app as a second factor. Sign-in will then need a code from your phone instead of an emailed one."
        }
        icon={ShieldCheck}
        action={
          on ? (
            <button type="button" onClick={() => setDialog("off")} title="Turn off" className="flex h-10 cursor-pointer items-center gap-2 rounded-[2px] bg-[#e7f5ee] px-3 text-[14px] font-semibold text-[#0f9959] hover:bg-[#d5eee2]">
              <ShieldCheck className="size-5" strokeWidth={1.75} /> Active
            </button>
          ) : (
            <button type="button" onClick={() => setDialog("setup")} className="flex h-10 cursor-pointer items-center gap-2 rounded-[2px] bg-[#0f9959] px-3 text-[14px] font-semibold text-white hover:opacity-90">
              <ShieldCheck className="size-5" strokeWidth={1.75} /> Setup
            </button>
          )
        }
      />
      {on && <BackupCodesRow reloadKey={codesKey} onRegenerate={() => setDialog("codes")} />}
      {dialog === "setup" && (
        <TwoFactorSetupDialog
          onClose={() => setDialog(null)}
          onEnabled={({ backup_codes: codes, ...saved }) => {
            onProfile(saved);
            showCodes(codes ?? []);
          }}
        />
      )}
      {dialog === "codes" && <RegenerateCodesDialog onClose={() => setDialog(null)} onGenerated={showCodes} />}
      {freshCodes && freshCodes.length > 0 && <BackupCodesDialog codes={freshCodes} onClose={() => setFreshCodes(null)} />}
      {dialog === "off" && <DisableTwoFactorDialog onClose={() => setDialog(null)} onDisabled={(saved) => { onProfile(saved); setDialog(null); }} />}
    </Card>
  );
}

const PHONES = new Set(["iPhone", "iPad", "Android"]);

function SessionsCard({ reloadKey }) {
  const { accessToken } = useAdminAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [localKey, setLocalKey] = useState(0);
  const reload = useCallback(() => setLocalKey((value) => value + 1), []);

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    listAdminSessions(accessToken)
      .then((result) => {
        if (!active) return;
        setData(result);
        setError("");
      })
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [accessToken, reloadKey, localKey]);

  const run = async (id, action) => {
    setBusyId(id);
    setError("");
    try {
      await action();
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const others = data?.items.filter((session) => !session.current).length ?? 0;
  const lifetime = data ? `Sessions end automatically after ${data.lifetime_days} days without use.` : "Devices currently signed in to the console.";

  return (
    <Card>
      <CardHeader
        title="Where you’re signed in"
        description={lifetime}
        action={
          <button
            type="button"
            onClick={() => run("others", () => revokeOtherAdminSessions(accessToken))}
            disabled={!others || busyId !== null}
            className="flex h-10 cursor-pointer items-center gap-2 rounded-[2px] bg-[#fae9e9] px-3 text-[12px] font-semibold text-[#cf251f] hover:bg-[#f6dcdc] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogOut className="size-5" strokeWidth={1.75} />
            {busyId === "others" ? "Signing out…" : "Sign out other sessions"}
          </button>
        }
      />
      <div className="px-4 py-[18px]">
        {error && <p role="alert" className="mb-2 text-[12px] font-medium text-[#cf251f]">{error}</p>}
        {!data ? (
          !error && <p className="py-6 text-center text-[12px] text-[#828a9b]">Loading sessions…</p>
        ) : (
          <ul>
            {data.items.map((session) => {
              const Icon = PHONES.has(session.device) ? Smartphone : Monitor;
              return (
                <li key={session.id} className="flex items-center gap-[14px] border-b border-[#eaecf0] py-2.5 last:border-b-0">
                  <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[2px] bg-[#f2f4f7] text-[#667085]" aria-hidden="true">
                    <Icon className="size-[19px]" strokeWidth={1.5} />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="flex flex-wrap items-center gap-2 text-[12px] leading-[1.4] font-semibold text-[#2e323c]">
                      {session.device} · {session.browser}
                      {session.current && <span className="rounded-lg border border-[#fedf89] bg-[#fffaeb] px-[7px] py-0.5 text-[10px] text-[#b54708]">This device</span>}
                    </p>
                    <p className="text-[12px] text-[#667085]">
                      {session.ip_address && <span className="font-mono">{session.ip_address}</span>}
                      {session.ip_address && " · "}
                      {session.current ? "active now" : `last active ${whenLabel(session.last_active_at).toLowerCase()}`}
                    </p>
                  </div>
                  {!session.current && (
                    <button
                      type="button"
                      onClick={() => run(session.id, () => revokeAdminSession(session.id, accessToken))}
                      disabled={busyId !== null}
                      className="flex h-10 shrink-0 cursor-pointer items-center rounded-[2px] bg-[#faf4eb] px-3 text-[12px] font-semibold text-(--primary-color) hover:bg-[#f3e6cf] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {busyId === session.id ? "Signing out…" : "Sign out"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}

function SecuritySection({ profile, onSaved }) {
  // A password change signs other sessions out, so the list refreshes.
  const [sessionsKey, setSessionsKey] = useState(0);
  return (
    <div className="flex flex-col gap-4">
      <PasswordCard profile={profile} onChanged={() => { setSessionsKey((value) => value + 1); onSaved({ password_changed_at: new Date().toISOString() }); }} />
      <TwoFactorCard profile={profile} onProfile={onSaved} />
      <SessionsCard reloadKey={sessionsKey} />
    </div>
  );
}

export default SecuritySection;
