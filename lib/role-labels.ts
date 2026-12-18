/*
 * Every role's display name, written once (owner's role names: Client / Partner / Specialist). Fourteen files
 * used to carry a copy of these words, each with a slightly different set of roles, so renaming a role meant
 * finding all fourteen.
 *
 * Two vocabularies, because they speak to two audiences:
 *  - ROLE_LABEL: what a staff screen calls a role.
 *  - ORDER_PEOPLE_LABEL: what a client or partner sees in an order chat, where the whole staff side is one
 *    thing, "Office" (MessageSeenPanel, OrderPeopleStack).
 *
 * A screen names only the roles it means, with roleLabelsFor(...): a role left out stays unlabelled, exactly as
 * it was before. That is on purpose — several screens fall back to a word of their own ("Staff", "Partner",
 * "Someone") for a role they do not name, and a fuller map would silently change what they say.
 */

/** Staff-facing names for every role. */
export const ROLE_LABEL = {
  CLIENT: 'Client',
  PARTNER: 'Partner',
  SPECIALIST: 'Specialist',
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  SUPPORT: 'Support',
  HR: 'HR',
  COUNSELOR: 'Counselor',
} as const satisfies Record<string, string>;

export type RoleKey = keyof typeof ROLE_LABEL;

/**
 * The people on an order, as the order's members see them: one counselor is named, and every other staff role
 * is simply the office.
 */
export const ORDER_PEOPLE_LABEL = {
  CLIENT: ROLE_LABEL.CLIENT,
  PARTNER: ROLE_LABEL.PARTNER,
  SPECIALIST: ROLE_LABEL.SPECIALIST,
  COUNSELOR: ROLE_LABEL.COUNSELOR,
  ADMIN: 'Office',
} as const;

/**
 * The label for a role that reaches the app as a plain string (an API field): undefined for a role these
 * labels do not name, so a caller's own fallback word still decides what is shown.
 */
export const roleLabel = (role?: string | null): string | undefined =>
  role ? (ROLE_LABEL as Record<string, string>)[role] : undefined;

/** The labels for just the roles one screen names; every other role is left out, as before. */
export const roleLabelsFor = (...roles: RoleKey[]): Record<string, string> =>
  Object.fromEntries(roles.map((role) => [role, ROLE_LABEL[role]]));
