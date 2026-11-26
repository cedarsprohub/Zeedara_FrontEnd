// Presentational constants and helpers for the Staff Roles screen. All
// records (staff, roles, permissions, activity) come from the API — see
// src/api/admin/staff.js; this file only says how to label and group them.

export const TABS = [
  { key: "team", label: "Team" },
  { key: "roles", label: "Roles" },
  { key: "activity", label: "Activity log" },
];

export const PAGE_SIZE = 12;
export const ACTIVITY_PAGE_SIZE = 12;

// Team table columns; `key` is the backend's sort key.
export const COLUMNS = [
  { key: "name", label: "Name" },
  { key: "role", label: "Role" },
  { key: "last_active", label: "Last active" },
  { key: "joined", label: "Joined" },
];

export const ACTIVITY_PERIODS = [
  { key: "all", label: "All time", days: null },
  { key: "7d", label: "Last 7 days", days: 7 },
  { key: "30d", label: "Last 30 days", days: 30 },
  { key: "90d", label: "Last 90 days", days: 90 },
];

// How each backend permission code reads in the UI, grouped the way the
// permission editors group them. `needs2fa` marks the ones the design flags
// as sensitive. Codes the backend adds later fall into "Other" (labelled
// from the catalogue's own description) until they're listed here.
export const PERMISSION_GROUPS = [
  {
    key: "overview",
    label: "Overview and insights",
    permissions: [
      { code: "analytics.read", label: "View analytics and reports" },
      { code: "audit.read", label: "View activity log" },
    ],
  },
  {
    key: "catalogue",
    label: "Catalogue",
    permissions: [
      { code: "catalog.read", label: "View products" },
      { code: "catalog.write", label: "Create and edit products" },
      { code: "catalog.publish", label: "Publish, unpublish, archive" },
      { code: "collections.write", label: "Manage categories and collections" },
      { code: "inventory.read", label: "View inventory" },
      { code: "inventory.adjust", label: "Adjust stock and reorder points" },
    ],
  },
  {
    key: "sales",
    label: "Sales and orders",
    permissions: [
      { code: "orders.read", label: "View orders" },
      { code: "orders.update_state", label: "Update status and fulfil" },
      { code: "returns.read", label: "View return requests" },
      { code: "returns.decide", label: "Approve or reject returns" },
      { code: "refunds.read", label: "View refunds" },
      { code: "refunds.process", label: "Issue refunds", needs2fa: true },
    ],
  },
  {
    key: "customers",
    label: "Customers",
    permissions: [
      { code: "customers.read", label: "View customers" },
      { code: "customers.update", label: "Edit customer records" },
      { code: "reviews.read", label: "View reviews" },
      { code: "reviews.moderate", label: "Approve, reject, hide reviews" },
      { code: "support.read", label: "View support requests" },
      { code: "support.respond", label: "Respond and add internal notes" },
    ],
  },
  {
    key: "marketing",
    label: "Marketing",
    permissions: [
      { code: "coupons.read", label: "View coupons and discounts" },
      { code: "coupons.write", label: "Create and manage coupons" },
    ],
  },
  {
    key: "services",
    label: "Services",
    permissions: [
      { code: "custom_wig.read", label: "View custom hair requests" },
      { code: "custom_wig.manage", label: "Quote and manage custom requests" },
      { code: "skincare.read", label: "View clinic bookings" },
      { code: "skincare.manage", label: "Schedule bookings and add notes" },
    ],
  },
  {
    key: "administration",
    label: "Administration",
    permissions: [
      { code: "staff.read", label: "View staff members" },
      { code: "staff.write", label: "Invite and deactivate members", needs2fa: true },
      { code: "roles.read", label: "View roles" },
      { code: "roles.write", label: "Create roles and set permissions", needs2fa: true },
      { code: "settings.write", label: "Manage store and payment settings", needs2fa: true },
    ],
  },
];

// The groups above, restricted to the codes the backend actually has, with
// anything unlisted collected under "Other".
export function groupPermissions(catalogue) {
  const known = new Set(catalogue.map((permission) => permission.code));
  const listed = new Set();
  const groups = PERMISSION_GROUPS.map((group) => ({
    ...group,
    permissions: group.permissions.filter((permission) => {
      listed.add(permission.code);
      return known.has(permission.code);
    }),
  })).filter((group) => group.permissions.length > 0);
  const other = catalogue
    .filter((permission) => !listed.has(permission.code))
    .map((permission) => ({
      code: permission.code,
      label: permission.description || permission.code,
    }));
  if (other.length > 0) groups.push({ key: "other", label: "Other", permissions: other });
  return groups;
}

// The design's colour per activity category — same red/purple/blue/amber/grey
// palette already used for order-status pills (see Dashboard/data.js). Keys
// are the backend's category names.
export const ACTIVITY_CATEGORY_STYLES = {
  Settings: { bg: "#fef3f2", border: "#fecdca", text: "#cf251f" },
  Security: { bg: "#fef3f2", border: "#fecdca", text: "#cf251f" },
  Staff: { bg: "#faf4eb", border: "#e3caa1", text: "#bf8322" },
  Custom: { bg: "#f4f3ff", border: "#d9d6fe", text: "#5925dc" },
  Clinic: { bg: "#f4f3ff", border: "#d9d6fe", text: "#5925dc" },
  Product: { bg: "#eff8ff", border: "#b2ddff", text: "#175cd3" },
  Discount: { bg: "#fffaeb", border: "#fedf89", text: "#b54708" },
  Review: { bg: "#f2f4f7", border: "#eaecf0", text: "#475467" },
  Support: { bg: "#f2f4f7", border: "#eaecf0", text: "#475467" },
  Other: { bg: "#f2f4f7", border: "#eaecf0", text: "#475467" },
  Inventory: { bg: "#f4f3ff", border: "#d9d6fe", text: "#5925dc" },
  Customer: { bg: "#eefeec", border: "#c5e7d7", text: "#0f9959" },
  Order: { bg: "#faf4eb", border: "#e3caa1", text: "#bf8322" },
  Payment: { bg: "#eefeec", border: "#c5e7d7", text: "#0f9959" },
  Return: { bg: "#fffaeb", border: "#fedf89", text: "#b54708" },
  Shipping: { bg: "#eff8ff", border: "#b2ddff", text: "#175cd3" },
};

// "super_admin" → "Super admin"; a member with no role has hand-picked
// permissions only and reads as plain "Admin".
export function roleLabel(name) {
  if (!name) return "Admin";
  const text = name.replace(/_/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function fullName(person) {
  if (!person) return "Deleted user";
  const name = [person.first_name, person.last_name].filter(Boolean).join(" ");
  return name || person.email || "Unnamed";
}

// Two words → two initials, one word → the first two letters, so every
// avatar badge is the same width.
export function initialsFor(name) {
  const words = (name || "?").trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function relativeTime(value, now = Date.now()) {
  if (!value) return "Never";
  const diff = now - new Date(value).getTime();
  if (diff < MINUTE) return "Just now";
  if (diff < HOUR) {
    const minutes = Math.floor(diff / MINUTE);
    return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  }
  if (diff < DAY) {
    const hours = Math.floor(diff / HOUR);
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }
  const days = Math.floor(diff / DAY);
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

export function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatDateTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function downloadCsv(text, filename) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
