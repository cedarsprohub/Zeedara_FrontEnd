import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { getAdminSettings, updateAdminSettingsSection } from "../../../api/admin/settings";

// Loads the whole settings envelope once for every tab. `replace` swaps in
// the envelope a save returns, so the header and every tab stay in step
// without a second fetch.
export function useStoreSettings() {
  const { accessToken } = useAdminAuth();
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState(null);

  const key = `${accessToken}|${reloadKey}`;
  const isFresh = result?.key === key;
  const reload = useCallback(() => setReloadKey((value) => value + 1), []);
  const replace = useCallback(
    (settings) => setResult((previous) => ({ key: previous?.key ?? "", settings, error: "" })),
    [],
  );

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    getAdminSettings(accessToken)
      .then((settings) => active && setResult({ key, settings, error: "" }))
      .catch(
        (err) =>
          active &&
          setResult((previous) => ({
            key,
            settings: previous?.settings ?? null,
            error: err.message || "Couldn't load settings. Please try again.",
          })),
      );
    return () => {
      active = false;
    };
  }, [accessToken, key]);

  return {
    settings: result?.settings ?? null,
    error: isFresh ? result.error : "",
    isLoading: Boolean(accessToken) && !isFresh && !result?.settings,
    reload,
    replace,
  };
}

// FastAPI 422 details → { field: message } for the section being saved.
function fieldErrors(err) {
  const errors = {};
  if (!Array.isArray(err?.details)) return errors;
  for (const item of err.details) {
    const loc = Array.isArray(item?.loc) ? item.loc.filter((part) => part !== "body") : [];
    if (loc.length && !errors[loc[0]]) {
      errors[loc[0]] = String(item.msg || "Invalid value").replace(/^Value error, /, "");
    }
  }
  return errors;
}

// Local edit state for one section. The tab is re-keyed by the parent when
// fresh settings arrive, so `initial` only seeds state on mount.
export function useSectionForm(section, initial, onSaved) {
  const { accessToken } = useAdminAuth();
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  const dirty = JSON.stringify(values) !== JSON.stringify(initial);

  const set = useCallback((field, value) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }, []);

  const discard = useCallback(() => {
    setValues(initial);
    setErrors({});
    setError("");
  }, [initial]);

  const save = useCallback(
    async (prepare = (v) => v) => {
      setSaving(true);
      setError("");
      setErrors({});
      try {
        const settings = await updateAdminSettingsSection(section, prepare(values), accessToken);
        onSaved(settings, section);
      } catch (err) {
        const byField = fieldErrors(err);
        setErrors(byField);
        setError(
          Object.keys(byField).length
            ? "Some fields need attention."
            : err.status === 403
              ? "You don't have permission to change store settings."
              : err.message || "Couldn't save. Please try again.",
        );
        setSaving(false);
      }
    },
    [accessToken, onSaved, section, values],
  );

  return { values, set, dirty, saving, error, errors, discard, save };
}
