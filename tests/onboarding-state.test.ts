import { describe, expect, it } from 'vitest'
import {
  canTransition,
  NEEDS_NOTE,
  OPEN_STATES,
  transition,
  type ApplicationEvent,
  type ApplicationRow,
  type ApplicationState,
} from '@/lib/server/onboarding/state'

const STATES: ApplicationState[] = [
  'draft',
  'awaiting_md_confirmation',
  'under_review',
  'changes_requested',
  'approved',
  'rejected',
  'withdrawn',
]
const EVENTS: ApplicationEvent[] = [
  'submit',
  'md_confirm',
  'md_decline',
  'request_changes',
  'resubmit',
  'approve',
  'reject',
  'withdraw',
]

const NOW = new Date('2026-12-09T04:00:00.000Z')
const ACTOR = '00000000-0000-0000-0000-000000000001'

// Same rules as the CHECK constraints on onboarding_applications in
// supabase/migrations/*_signup_flow.sql.
type Row = Pick<
  ApplicationRow,
  'state' | 'submitted_at' | 'md_confirmed_at' | 'reviewed_at' | 'withdrawn_at'
>
function violatesDbChecks(row: Row): string | null {
  if (!['draft', 'withdrawn'].includes(row.state) && !row.submitted_at) return 'submitted_at required'
  if (['under_review', 'approved'].includes(row.state) && !row.md_confirmed_at)
    return 'md_confirmed_at required'
  if (['changes_requested', 'approved', 'rejected'].includes(row.state) && !row.reviewed_at)
    return 'reviewed_at required'
  if ((row.state === 'withdrawn') !== Boolean(row.withdrawn_at)) return 'withdrawn_at mismatch'
  return null
}

/** A row that already satisfies the checks for its state, as the DB would hold it. */
function validRowIn(state: ApplicationState, mdConfirmed: boolean): Row {
  const t = '2026-12-01T00:00:00.000Z'
  return {
    state,
    submitted_at: state === 'draft' ? null : t,
    md_confirmed_at:
      mdConfirmed || ['under_review', 'changes_requested', 'approved'].includes(state) ? t : null,
    reviewed_at: ['changes_requested', 'approved', 'rejected'].includes(state) ? t : null,
    withdrawn_at: state === 'withdrawn' ? t : null,
  }
}

describe('application state machine', () => {
  const allowed: Record<ApplicationEvent, ApplicationState[]> = {
    submit: ['draft'],
    md_confirm: ['awaiting_md_confirmation'],
    md_decline: ['awaiting_md_confirmation'],
    request_changes: ['under_review'],
    resubmit: ['changes_requested'],
    approve: ['under_review'],
    reject: ['under_review'],
    withdraw: ['draft', 'awaiting_md_confirmation', 'under_review', 'changes_requested'],
  }

  for (const event of EVENTS) {
    for (const state of STATES) {
      const expected = allowed[event].includes(state)
      it(`${event} from ${state} is ${expected ? 'allowed' : 'refused'}`, () => {
        expect(canTransition(state, event)).toBe(expected)
        const result = transition({
          application: { state, md_confirmed_at: null },
          event,
          actorId: ACTOR,
          now: NOW,
          note: 'reason',
        })
        expect(result.ok).toBe(expected)
        if (!result.ok) expect(result.code).toBe('invalid_state')
      })
    }
  }

  it('closed states accept no event', () => {
    for (const state of ['approved', 'rejected', 'withdrawn'] as const) {
      expect(OPEN_STATES).not.toContain(state)
      for (const event of EVENTS) expect(canTransition(state, event)).toBe(false)
    }
  })

  for (const mdConfirmed of [false, true]) {
    it(`every allowed transition leaves a row the database accepts (MD confirmed first: ${mdConfirmed})`, () => {
      for (const event of EVENTS) {
        for (const state of STATES) {
          if (!canTransition(state, event)) continue
          const before = validRowIn(state, mdConfirmed)
          expect(violatesDbChecks(before), `fixture ${state}`).toBeNull()

          const result = transition({
            application: before,
            event,
            actorId: ACTOR,
            now: NOW,
            note: 'reason',
          })
          if (!result.ok) throw new Error(`${event} from ${state} failed`)
          const after = { ...before, ...result.patch } as Row
          expect(after.state).toBe(result.to)
          expect(violatesDbChecks(after), `${event} from ${state}`).toBeNull()
        }
      }
    })
  }

  it('submit waits for the MD unless the MD already confirmed', () => {
    const waiting = transition({
      application: { state: 'draft', md_confirmed_at: null },
      event: 'submit',
      actorId: ACTOR,
      now: NOW,
    })
    expect(waiting).toMatchObject({ ok: true, to: 'awaiting_md_confirmation' })

    const straightToReview = transition({
      application: { state: 'draft', md_confirmed_at: '2026-12-01T00:00:00.000Z' },
      event: 'submit',
      actorId: ACTOR,
      now: NOW,
    })
    expect(straightToReview).toMatchObject({ ok: true, to: 'under_review' })
  })

  it('records who confirmed and when', () => {
    const result = transition({
      application: { state: 'awaiting_md_confirmation', md_confirmed_at: null },
      event: 'md_confirm',
      actorId: ACTOR,
      now: NOW,
    })
    expect(result).toEqual({
      ok: true,
      to: 'under_review',
      patch: {
        state: 'under_review',
        md_confirmed_at: NOW.toISOString(),
        md_confirmed_by: ACTOR,
      },
    })
  })

  for (const event of NEEDS_NOTE) {
    it(`${event} needs a written reason`, () => {
      const from = event === 'md_decline' ? 'awaiting_md_confirmation' : 'under_review'
      for (const note of [undefined, '', '   ']) {
        const result = transition({
          application: { state: from, md_confirmed_at: null },
          event,
          actorId: ACTOR,
          now: NOW,
          note,
        })
        expect(result).toEqual({ ok: false, code: 'invalid_input' })
      }
    })
  }

  it('resubmitting goes back to the MD if their confirmation is missing', () => {
    const result = transition({
      application: { state: 'changes_requested', md_confirmed_at: null },
      event: 'resubmit',
      actorId: ACTOR,
      now: NOW,
    })
    expect(result).toMatchObject({ ok: true, to: 'awaiting_md_confirmation' })
  })

  it('approval clears an earlier review note', () => {
    const result = transition({
      application: { state: 'under_review', md_confirmed_at: '2026-12-01T00:00:00.000Z' },
      event: 'approve',
      actorId: ACTOR,
      now: NOW,
    })
    expect(result.ok && result.patch.review_note).toBeNull()
  })
})
