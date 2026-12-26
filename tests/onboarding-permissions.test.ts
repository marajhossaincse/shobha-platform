import { describe, expect, it } from 'vitest'
import { authorise, type Actor } from '@/lib/server/onboarding/permissions'

const secretary: Actor = { isStaff: false, memberRole: 'secretary' }
const md: Actor = { isStaff: false, memberRole: 'md' }
const outsider: Actor = { isStaff: false, memberRole: null }
const staff: Actor = { isStaff: true, memberRole: null }
const staffWhoIsMember: Actor = { isStaff: true, memberRole: 'secretary' }

describe('onboarding permissions', () => {
  it('outsiders can do nothing, and learn nothing about the state', () => {
    for (const action of ['view_application', 'submit', 'withdraw', 'md_confirm'] as const) {
      expect(authorise(action, outsider, 'draft')).toBe('forbidden')
      expect(authorise(action, outsider, 'approved')).toBe('forbidden')
    }
  })

  it('only the Secretary uploads documents and submits', () => {
    expect(authorise('upload_document', secretary, 'draft')).toBeNull()
    expect(authorise('upload_document', md, 'draft')).toBe('forbidden')
    expect(authorise('submit', secretary, 'draft')).toBeNull()
    expect(authorise('submit', md, 'draft')).toBe('forbidden')
  })

  it('documents are locked while the application is with the MD or SHOBHA', () => {
    for (const state of ['awaiting_md_confirmation', 'under_review', 'approved'] as const) {
      expect(authorise('upload_document', secretary, state)).toBe('invalid_state')
    }
    expect(authorise('upload_document', secretary, 'changes_requested')).toBeNull()
  })

  it('only the MD confirms or declines the Secretary', () => {
    expect(authorise('md_confirm', md, 'awaiting_md_confirmation')).toBeNull()
    expect(authorise('md_decline', md, 'awaiting_md_confirmation')).toBeNull()
    expect(authorise('md_confirm', secretary, 'awaiting_md_confirmation')).toBe('forbidden')
    expect(authorise('md_confirm', staff, 'awaiting_md_confirmation')).toBe('forbidden')
  })

  it('only the MD invites a Secretary, and only in draft', () => {
    expect(authorise('invite_secretary', md, 'draft')).toBeNull()
    expect(authorise('invite_secretary', secretary, 'draft')).toBe('forbidden')
    expect(authorise('invite_secretary', md, 'under_review')).toBe('invalid_state')
  })

  it('only staff review, and only applications under review', () => {
    for (const action of ['approve', 'reject', 'request_changes'] as const) {
      expect(authorise(action, staff, 'under_review')).toBeNull()
      expect(authorise(action, staff, 'awaiting_md_confirmation')).toBe('invalid_state')
      expect(authorise(action, secretary, 'under_review')).toBe('forbidden')
      expect(authorise(action, md, 'under_review')).toBe('forbidden')
    }
  })

  it('staff cannot review a company they belong to', () => {
    expect(authorise('approve', staffWhoIsMember, 'under_review')).toBe('forbidden')
  })

  it('staff can view any application but cannot act as applicants', () => {
    expect(authorise('view_application', staff, 'under_review')).toBeNull()
    expect(authorise('view_documents', staff, 'under_review')).toBeNull()
    expect(authorise('submit', staff, 'draft')).toBe('forbidden')
    expect(authorise('withdraw', staff, 'draft')).toBe('forbidden')
  })

  it("only the Secretary corrects the MD's details, and only while waiting for the MD", () => {
    expect(authorise('change_md', secretary, 'awaiting_md_confirmation')).toBeNull()
    expect(authorise('change_md', md, 'awaiting_md_confirmation')).toBe('forbidden')
    expect(authorise('change_md', secretary, 'draft')).toBe('invalid_state')
    expect(authorise('change_md', secretary, 'under_review')).toBe('invalid_state')
  })

  it('either applicant can withdraw an open application, not a closed one', () => {
    expect(authorise('withdraw', secretary, 'under_review')).toBeNull()
    expect(authorise('withdraw', md, 'draft')).toBeNull()
    expect(authorise('withdraw', md, 'approved')).toBe('invalid_state')
    expect(authorise('withdraw', secretary, 'rejected')).toBe('invalid_state')
  })
})
