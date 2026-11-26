// Reference data and labels for the Settings forms, built from the browser's
// Intl APIs so names stay localised and nothing is duplicated by hand.

// "GMT+1" for a zone right now (DST-aware), or "" if the browser can't say.
export function gmtOffset(timeZone) {
  try {
    const part = new Intl.DateTimeFormat("en-GB", { timeZone, timeZoneName: "shortOffset" })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName");
    return part?.value ?? "";
  } catch {
    return "";
  }
}

export function timeZoneLabel(timeZone) {
  const offset = gmtOffset(timeZone);
  return offset ? `${timeZone} (${offset})` : timeZone;
}

// Every IANA zone the browser knows, with the saved one guaranteed present.
export function timeZoneOptions(current) {
  let zones;
  try {
    zones = Intl.supportedValuesOf("timeZone");
  } catch {
    zones = [];
  }
  if (current && !zones.includes(current)) zones = [current, ...zones];
  return zones.map((zone) => ({ value: zone, label: timeZoneLabel(zone) }));
}

// ISO 3166-1 alpha-2 region codes; names come from Intl.DisplayNames.
const REGION_CODES = (
  "AD AE AF AG AI AL AM AO AR AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ " +
  "CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FR GA GB " +
  "GD GE GH GI GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KM KN " +
  "KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MK ML MM MN MO MR MT MU MV MW MX MY " +
  "MZ NA NE NG NI NL NO NP NZ OM PA PE PG PH PK PL PR PS PT PY QA RO RS RU RW SA SB SC SD SE SG SI " +
  "SK SL SM SN SO SR SS ST SV SY SZ TC TD TG TH TJ TL TM TN TO TR TT TW TZ UA UG US UY UZ VC VE VG " +
  "VN VU WS YE ZA ZM ZW"
).split(" ");

export function flagEmoji(code) {
  if (!code || code.length !== 2) return "";
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}

let regionNames = null;
function regionName(code) {
  try {
    regionNames ??= new Intl.DisplayNames(["en"], { type: "region" });
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
}

// [{ value: "Nigeria", label: "Nigeria", code: "NG" }], sorted by name. The
// country is stored by name; a saved name not in the list is kept as-is.
export function countryOptions(current) {
  const options = REGION_CODES.map((code) => {
    const name = regionName(code);
    return { value: name, label: name, code };
  }).sort((a, b) => a.label.localeCompare(b.label));
  if (current && !options.some((o) => o.value === current)) {
    options.unshift({ value: current, label: current, code: "" });
  }
  return options;
}

export function countryCode(name) {
  return REGION_CODES.find((code) => regionName(code) === name) ?? "";
}

export function currencyLabel(code) {
  try {
    const name = new Intl.DisplayNames(["en"], { type: "currency" }).of(code);
    return name && name !== code ? `${code} — ${name}` : code;
  } catch {
    return code;
  }
}

// The flag for a currency's home country (NGN → NG) — ISO 4217 codes start
// with the issuing country's region code for national currencies.
export function currencyFlag(code) {
  return code && code.length === 3 ? flagEmoji(code.slice(0, 2)) : "";
}

export function formatNaira(value) {
  const amount = Number(value) || 0;
  return `₦${amount.toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;
}
