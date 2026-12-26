// The onboarding application state machine. Pure: no database, no clock.
// Each transition returns the exact columns to write, and those columns
// satisfy the CHECK constraints in the signup_flow migration.
//
//   draft -> awaiting_md_confirmation -> under_review -> approved
//                                            |  ^
//                                            v  |
//                                      changes_requested
//   awaiting_md_confirmation -> rejected   (MD declines)
//   under_review -> rejected               (SHOBHA staff)
//   any open state -> withdrawn

import type { Database } from '@/lib/types/database.types'

type Tables = Database['public']['Tables']
export type ApplicationState = Database['public']['Enums']['application_state']
export type ApplicationRow = Tables['onboarding_applications']['Row']
export type ApplicationPatch = Tables['onboarding_applications']['Update']

export type ApplicationEvent =
  | 'submit'
  | 'md_confirm'
  | 'md_decline'
  | 'request_changes'
  | 'resubmit'
  | 'approve'
  | 'reject'
  | 'withdraw'

export const OPEN_STATES: readonly ApplicationState[] = [
  'draft',
  'awaiting_md_confirmation',
  'under_review',
  'changes_requested',
]

export const isOpen = (state: ApplicationState) => OPEN_STATES.includes(state)

/** States the starter can still edit details and documents in. */
export const EDITABLE_STATES: readonly ApplicationState[] = ['draft', 'changes_requested']

const FROM: Record<ApplicationEvent, readonly ApplicationState[]> = {
  submit: ['draft'],
  md_confirm: ['awaiting_md_confirmation'],
  md_decline: ['awaiting_md_confirmation'],
  request_changes: ['under_review'],
  resubmit: ['changes_requested'],
  approve: ['under_review'],
  reject: ['under_review'],
  withdraw: OPEN_STATES,
}

/** Events that must carry a written reason. */
export const NEEDS_NOTE: ReadonlySet<ApplicationEvent> = new Set(['md_decline', 'request_changes', 'reject'])

export type TransitionInput = {
  application: Pick<ApplicationRow, 'state' | 'md_confirmed_at'>
  event: ApplicationEvent
  actorId: string
  now: Date
  note?: string
}

export type TransitionResult =
  | { ok: true; to: ApplicationState; patch: ApplicationPatch }
  | { ok: false; code: 'invalid_state' | 'invalid_input' }

export function canTransition(state: ApplicationState, event: ApplicationEvent): boolean {
  return FROM[event].includes(state)
}

export function transition(input: TransitionInput): TransitionResult {
  const { application, event, actorId } = input
  const now = input.now.toISOString()
  const note = input.note?.trim()

  if (!canTransition(application.state, event)) return { ok: false, code: 'invalid_state' }
  if (NEEDS_NOTE.has(event) && !note) return { ok: false, code: 'invalid_input' }

  const reviewed = { reviewed_at: now, reviewed_by: actorId }

  switch (event) {
    case 'submit': {
      // MD-first: the MD may already have confirmed before the pack is submitted.
      const to = application.md_confirmed_at ? 'under_review' : 'awaiting_md_confirmation'
      return { ok: true, to, patch: { state: to, submitted_at: now } }
    }
    case 'md_confirm':
      return {
        ok: true,
        to: 'under_review',
        patch: { state: 'under_review', md_confirmed_at: now, md_confirmed_by: actorId },
      }
    case 'md_decline':
      return { ok: true, to: 'rejected', patch: { state: 'rejected', ...reviewed, review_note: note } }
    case 'request_changes':
      return {
        ok: true,
        to: 'changes_requested',
        patch: { state: 'changes_requested', ...reviewed, review_note: note },
      }
    case 'resubmit': {
      // The MD confirmed before the first review, so fixes go straight back to
      // SHOBHA. If that confirmation is somehow missing, ask the MD again.
      const to = application.md_confirmed_at ? 'under_review' : 'awaiting_md_confirmation'
      return { ok: true, to, patch: { state: to, submitted_at: now } }
    }
    case 'approve':
      return { ok: true, to: 'approved', patch: { state: 'approved', ...reviewed, review_note: null } }
    case 'reject':
      return { ok: true, to: 'rejected', patch: { state: 'rejected', ...reviewed, review_note: note } }
    case 'withdraw':
      return { ok: true, to: 'withdrawn', patch: { state: 'withdrawn', withdrawn_at: now } }
  }
}
