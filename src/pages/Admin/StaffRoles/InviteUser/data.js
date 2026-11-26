// Helpers for the invite-user wizard. Roles and the permission catalogue come
// from GET /admin/roles (see ../useStaffRolesData.js).

// Fallback blurb for roles saved without a description.
export function roleDescription(role) {
  if (role.is_locked) return "Full access to every surface, including roles and store settings.";
  return role.description || "Starting permission set for this team.";
}
