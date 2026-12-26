// Who may do what during onboarding. Pure: services load the caller's
// membership and the application, then ask here before writing anything.
//
// Row-level security only lets the browser read. These rules are what stop a
// signed-in user from acting on a company that is not theirs, because the
// services write with the service role.

import { EDITABLE_STATES, OPEN_STATES, type ApplicationState } from './state'

export type CompanyRole = 'md' | 'secretary'

export type Actor = {
  isStaff: boolean
  /** The caller's active (not revoked) role in this company, if any. */
  memberRole: CompanyRole | null
}

export type OnboardingAction =
  // Applicant actions
  | 'view_application'
  | 'edit_company'
  | 'edit_md_details'
  | 'change_md'
  | 'upload_document'
  | 'submit'
  | 'resubmit'
  | 'invite_secretary'
  | 'resend_invitation'
  | 'md_confirm'
  | 'md_decline'
  | 'withdraw'
  // SHOBHA staff actions
  | 'view_documents'
  | 'request_changes'
  | 'approve'
  | 'reject'

type Who = CompanyRole | 'staff'

type Rule = { who: readonly Who[]; states: readonly ApplicationState[] | 'any' }

const RULES: Record<OnboardingAction, Rule> = {
  view_application: { who: ['secretary', 'md', 'staff'], states: 'any' },
  view_documents: { who: ['secretary', 'md', 'staff'], states: 'any' },

  edit_company: { who: ['secretary', 'md'], states: EDITABLE_STATES },
  // The Secretary names the MD in the Secretary-first path.
  edit_md_details: { who: ['secretary'], states: EDITABLE_STATES },
  upload_document: { who: ['secretary'], states: EDITABLE_STATES },
  // Correct the MD's details while waiting for them (wrong email, for example).
  change_md: { who: ['secretary'], states: ['awaiting_md_confirmation'] },
  submit: { who: ['secretary'], states: ['draft'] },
  resubmit: { who: ['secretary'], states: ['changes_requested'] },

  invite_secretary: { who: ['md'], states: ['draft'] },
  resend_invitation: { who: ['secretary', 'md'], states: ['draft', 'awaiting_md_confirmation'] },
  md_confirm: { who: ['md'], states: ['awaiting_md_confirmation'] },
  md_decline: { who: ['md'], states: ['awaiting_md_confirmation'] },
  withdraw: { who: ['secretary', 'md'], states: OPEN_STATES },

  request_changes: { who: ['staff'], states: ['under_review'] },
  approve: { who: ['staff'], states: ['under_review'] },
  reject: { who: ['staff'], states: ['under_review'] },
}

const STAFF_ONLY = new Set<OnboardingAction>(['request_changes', 'approve', 'reject'])

/**
 * null when allowed; otherwise the error code to return.
 * Checks the person first, then the state, so outsiders learn nothing about
 * where an application stands.
 */
export function authorise(
  action: OnboardingAction,
  actor: Actor,
  state: ApplicationState
): 'forbidden' | 'invalid_state' | null {
  const rule = RULES[action]

  // Staff must not review a company they belong to.
  if (STAFF_ONLY.has(action) && actor.memberRole !== null) return 'forbidden'

  const allowed =
    (actor.memberRole !== null && rule.who.includes(actor.memberRole)) ||
    (actor.isStaff && rule.who.includes('staff'))
  if (!allowed) return 'forbidden'

  if (rule.states !== 'any' && !rule.states.includes(state)) return 'invalid_state'
  return null
}
