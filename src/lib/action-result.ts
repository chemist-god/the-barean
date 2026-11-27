import type { ApiFailureKind } from "@/server/api/result";

/** Serializable outcome of a Server Action. Never carries tokens. */
export type ActionFailure = {
  ok: false;
  kind: ApiFailureKind | "mismatch" | "input";
  message: string;
  code: string | null;
  correlationId: string | null;
  fieldErrors?: Record<string, string>;
};

export type ActionResult<T = null> = { ok: true; data: T } | ActionFailure;

/** Plain-language messages for the API's stable problem codes. */
const CODE_MESSAGES: Record<string, string> = {
  MEMBERSHIP_NOT_PENDING: "This registration is no longer awaiting approval. The page has been refreshed.",
  MEMBERSHIP_ALREADY_OPEN: "This person already has an open membership or registration.",
  MEMBERSHIP_ALREADY_ENDED: "This membership has already ended.",
  PARTICIPATION_ALREADY_OPEN: "This person already participates in, or has requested, this unit.",
  PARTICIPATION_ALREADY_ACTIVE: "This participation is already active.",
  PARTICIPATION_NOT_PENDING: "This participation is no longer awaiting approval.",
  PARTICIPATION_ALREADY_ENDED: "This participation has already ended.",
  PARTICIPATION_ENDED: "This participation has ended.",
  INACTIVE_PARTICIPATION: "Only an active participant can hold a responsibility.",
  UNIT_ARCHIVED: "This unit is archived.",
  UNIT_PARENT_ARCHIVED: "The parent unit is archived.",
  UNIT_PARENT_NOT_FOUND: "The parent unit was not found.",
  UNIT_HIERARCHY_CYCLE: "A unit cannot be moved under itself or one of its sub-units.",
  UNIT_HAS_ACTIVE_CHILDREN: "Archive or move its active sub-units first.",
  UNIT_HAS_OPEN_PARTICIPATIONS: "End or resolve its open participations first.",
  RESPONSIBILITY_ARCHIVED: "This position or function is archived.",
  RESPONSIBILITY_HAS_ACTIVE_ASSIGNMENTS: "Revoke its active assignments first.",
  ASSIGNMENT_NOT_ELIGIBLE: "This person is not eligible: the position requires an active membership.",
  ASSIGNMENT_ALREADY_ACTIVE: "This participant already holds this responsibility.",
  ASSIGNMENT_ALREADY_ENDED: "This assignment has already ended.",
  CROSS_UNIT_ASSIGNMENT: "The participant belongs to a different unit.",
  ACTION_NOT_DERIVABLE: "That action cannot be conferred by a position or function.",
  UNKNOWN_ACTION: "That action is not in the permission catalogue.",
  UNIT_REQUIRED: "That action needs a unit scope.",
  CANNOT_DELEGATE_UNHELD_ACTION: "You can only grant actions you hold yourself, within your own scope.",
  SELF_ADMINISTRATION_FORBIDDEN: "You cannot change your own access.",
  GRANT_ALREADY_EXISTS: "This grant already exists.",
  GRANT_ALREADY_REVOKED: "This grant was already revoked.",
  GRANT_IS_DERIVED: "This grant comes from a responsibility. Revoke the assignment instead.",
  ACCESS_ALREADY_EXISTS: "This email already has access to the organization, or an open invitation.",
  ACCESS_ALREADY_DISABLED: "This access is already disabled.",
  ACCESS_NOT_DISABLED: "This access is not disabled.",
  ACCESS_NOT_ACCEPTED: "The invitation has not been accepted yet.",
  ACCESS_NOT_INVITED: "This access is not an open invitation.",
  PERSON_ALREADY_LINKED: "That person is already linked to another account.",
  PERSON_NOT_FOUND: "That person was not found.",
  IDEMPOTENCY_REQUEST_IN_PROGRESS: "The same request is still being processed. Wait a moment.",
  IDEMPOTENCY_KEY_REUSED: "This request was already used for something else. Try again.",
  INVITATION_INVALID: "This invitation link is not valid or has expired.",
  PASSWORD_TOO_SHORT: "Use at least 12 characters.",
  PASSWORD_TOO_LONG: "Use a shorter password.",
};

const KIND_MESSAGES: Record<ActionFailure["kind"], string> = {
  unauthenticated: "Your session needs to be renewed.",
  "session-inactive": "Your session has ended. Sign in again.",
  forbidden: "You don't have access to do this.",
  "not-found": "We couldn't find that. It may have changed.",
  conflict: "This changed since the page loaded. The page has been refreshed.",
  invalid: "Check the details and try again.",
  "rate-limited": "Too many attempts. Wait a moment, then try again.",
  unavailable: "The service is unavailable. Try again in a moment.",
  mismatch: "You are signed in to a different organization.",
  input: "Check the highlighted details.",
};

export function failureMessage(kind: ActionFailure["kind"], code: string | null): string {
  if (code && CODE_MESSAGES[code]) return CODE_MESSAGES[code];
  return KIND_MESSAGES[kind];
}
