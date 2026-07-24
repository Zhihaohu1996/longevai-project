import { describe, it, expect } from 'vitest'
import { Role } from '@prisma/client'
import { can, permissionsFor, isResidentScoped, PERMISSIONS } from '../src/modules/rbac/permissions.js'

describe('RBAC matrix', () => {
  it('gives OWNER every permission', () => {
    for (const p of PERMISSIONS) {
      expect(can(Role.OWNER, p)).toBe(true)
    }
  })

  it('defines permissions for every role (no role falls through)', () => {
    for (const role of Object.values(Role)) {
      expect(permissionsFor(role).length).toBeGreaterThan(0)
    }
  })
})

describe('least privilege — the rules that protect residents', () => {
  it('CHEF can never read clinical data', () => {
    expect(can(Role.CHEF, 'vitals:read')).toBe(false)
    expect(can(Role.CHEF, 'vitals:write')).toBe(false)
    expect(can(Role.CHEF, 'resident:write')).toBe(false)
    // ...but does need the resident roster for menus/allergens.
    expect(can(Role.CHEF, 'resident:read')).toBe(true)
  })

  it('FAMILY is resident-scoped and read-only', () => {
    expect(isResidentScoped(Role.FAMILY)).toBe(true)
    expect(can(Role.FAMILY, 'resident:read')).toBe(true)
    expect(can(Role.FAMILY, 'resident:write')).toBe(false)
    expect(can(Role.FAMILY, 'vitals:read')).toBe(false)
    expect(can(Role.FAMILY, 'finance:read')).toBe(false)
  })

  it('RESIDENT is resident-scoped (own record only)', () => {
    expect(isResidentScoped(Role.RESIDENT)).toBe(true)
    expect(can(Role.RESIDENT, 'resident:write')).toBe(false)
  })

  it('staff roles are NOT resident-scoped (they see the org roster)', () => {
    for (const role of [Role.NURSE, Role.GERIATRICIAN, Role.CEO, Role.CHEF]) {
      expect(isResidentScoped(role)).toBe(false)
    }
  })

  it('CEO is read-only over the organization', () => {
    expect(can(Role.CEO, 'resident:read')).toBe(true)
    expect(can(Role.CEO, 'finance:read')).toBe(true)
    expect(can(Role.CEO, 'resident:write')).toBe(false)
    expect(can(Role.CEO, 'vitals:write')).toBe(false)
    expect(can(Role.CEO, 'finance:write')).toBe(false)
  })

  it('FINANCE sees money, not medicine', () => {
    expect(can(Role.FINANCE, 'finance:write')).toBe(true)
    expect(can(Role.FINANCE, 'vitals:read')).toBe(false)
    expect(can(Role.FINANCE, 'resident:read')).toBe(false)
  })

  it('NURSE can record vitals (the highest-frequency write)', () => {
    expect(can(Role.NURSE, 'vitals:write')).toBe(true)
    expect(can(Role.NURSE, 'vitals:read')).toBe(true)
  })

  it('only OWNER may create/manage or even list user accounts', () => {
    for (const role of Object.values(Role)) {
      if (role === Role.OWNER) continue
      expect(can(role, 'user:write')).toBe(false)
      expect(can(role, 'user:read')).toBe(false)
    }
    expect(can(Role.OWNER, 'user:write')).toBe(true)
    expect(can(Role.OWNER, 'user:read')).toBe(true)
  })

  it('no non-privileged role can read the audit log', () => {
    for (const role of [Role.NURSE, Role.CHEF, Role.FAMILY, Role.RESIDENT, Role.FINANCE]) {
      expect(can(role, 'audit:read')).toBe(false)
    }
  })
})

describe('alerts — the cross-role backbone', () => {
  it('every clinical role plus the CEO can READ alerts', () => {
    for (const role of [
      Role.CEO,
      Role.GERONTOLOGIST,
      Role.GERIATRICIAN,
      Role.FAMILY_DOCTOR,
      Role.PSYCHOLOGIST,
      Role.PHYSIOTHERAPIST,
      Role.NUTRITIONIST,
      Role.NURSE,
    ]) {
      expect(can(role, 'alert:read')).toBe(true)
    }
  })

  it('the kitchen and family/resident never see clinical alerts', () => {
    for (const role of [Role.CHEF, Role.FAMILY, Role.RESIDENT]) {
      expect(can(role, 'alert:read')).toBe(false)
    }
  })

  it('nurses and the core clinicians can raise/acknowledge alerts', () => {
    for (const role of [Role.NURSE, Role.GERONTOLOGIST, Role.GERIATRICIAN, Role.FAMILY_DOCTOR]) {
      expect(can(role, 'alert:write')).toBe(true)
    }
  })

  it('the CEO reads alerts but cannot write them (stays read-only)', () => {
    expect(can(Role.CEO, 'alert:read')).toBe(true)
    expect(can(Role.CEO, 'alert:write')).toBe(false)
  })
})

describe('incidents — human-reported safety events', () => {
  it('nursing and the core clinicians can report/resolve incidents', () => {
    for (const role of [Role.NURSE, Role.GERONTOLOGIST, Role.GERIATRICIAN, Role.FAMILY_DOCTOR]) {
      expect(can(role, 'incident:write')).toBe(true)
    }
  })
  it('clinical readers plus the CEO can READ incidents', () => {
    for (const role of [Role.CEO, Role.PSYCHOLOGIST, Role.PHYSIOTHERAPIST, Role.NUTRITIONIST]) {
      expect(can(role, 'incident:read')).toBe(true)
    }
  })
  it('the kitchen and family/resident never see incidents', () => {
    for (const role of [Role.CHEF, Role.FAMILY, Role.RESIDENT]) {
      expect(can(role, 'incident:read')).toBe(false)
    }
  })
  it('the CEO reads incidents but cannot write them', () => {
    expect(can(Role.CEO, 'incident:read')).toBe(true)
    expect(can(Role.CEO, 'incident:write')).toBe(false)
  })
})

describe('staff-only clinical surfaces — the family-safe boundary', () => {
  // These two gates ARE the PHI boundary: the copilot's org context names every
  // at-risk resident, and the report carries raw alerts/vitals/med doses. A
  // FAMILY/RESIDENT user gets the curated wellness view instead; the CHEF gets
  // neither.
  it('FAMILY, RESIDENT and CHEF can never use the copilot', () => {
    for (const role of [Role.FAMILY, Role.RESIDENT, Role.CHEF]) {
      expect(can(role, 'copilot:ask')).toBe(false)
    }
  })
  it('FAMILY, RESIDENT and CHEF can never read the clinical report', () => {
    for (const role of [Role.FAMILY, Role.RESIDENT, Role.CHEF]) {
      expect(can(role, 'report:read')).toBe(false)
    }
  })
  it('every clinical reader plus the CEO holds both', () => {
    for (const role of [
      Role.CEO, Role.GERONTOLOGIST, Role.GERIATRICIAN, Role.FAMILY_DOCTOR,
      Role.PSYCHOLOGIST, Role.PHYSIOTHERAPIST, Role.NUTRITIONIST, Role.NURSE,
    ]) {
      expect(can(role, 'copilot:ask')).toBe(true)
      expect(can(role, 'report:read')).toBe(true)
    }
  })
})

describe('medications — prescribing', () => {
  it('only the prescribing clinicians may write medications', () => {
    // Leadership pins prescribing to the Geriatrician + Family Doctor.
    for (const role of [Role.GERIATRICIAN, Role.FAMILY_DOCTOR]) {
      expect(can(role, 'medication:write')).toBe(true)
    }
    // The coordinator (gerontologist) does NOT prescribe; nursing administers but
    // does not prescribe; specialists/CEO/chef cannot either.
    for (const role of [Role.GERONTOLOGIST, Role.NURSE, Role.PSYCHOLOGIST, Role.NUTRITIONIST, Role.CEO, Role.CHEF]) {
      expect(can(role, 'medication:write')).toBe(false)
    }
  })
  it('clinical readers + CEO can read the medication list; kitchen/family cannot', () => {
    for (const role of [Role.CEO, Role.NURSE, Role.PSYCHOLOGIST, Role.GERIATRICIAN]) {
      expect(can(role, 'medication:read')).toBe(true)
    }
    for (const role of [Role.CHEF, Role.FAMILY, Role.RESIDENT]) {
      expect(can(role, 'medication:read')).toBe(false)
    }
  })
})

describe('team notes', () => {
  it('every clinical role (incl. specialists + nursing) may write a note', () => {
    for (const role of [
      Role.GERONTOLOGIST, Role.GERIATRICIAN, Role.FAMILY_DOCTOR,
      Role.PSYCHOLOGIST, Role.PHYSIOTHERAPIST, Role.NUTRITIONIST, Role.NURSE,
    ]) {
      expect(can(role, 'note:write')).toBe(true)
    }
  })
  it('CEO reads notes but does not write; kitchen/family never see them', () => {
    expect(can(Role.CEO, 'note:read')).toBe(true)
    expect(can(Role.CEO, 'note:write')).toBe(false)
    for (const role of [Role.CHEF, Role.FAMILY, Role.RESIDENT]) {
      expect(can(role, 'note:read')).toBe(false)
    }
  })
})

describe('consent capture (LFPDPPP)', () => {
  it('only OWNER + coordinator (gerontologist) may record/revoke consent', () => {
    expect(can(Role.OWNER, 'consent:write')).toBe(true)
    expect(can(Role.GERONTOLOGIST, 'consent:write')).toBe(true)
    for (const role of [Role.GERIATRICIAN, Role.NURSE, Role.CEO, Role.FAMILY, Role.CHEF]) {
      expect(can(role, 'consent:write')).toBe(false)
    }
  })
  it('clinical staff + CEO can verify consent status; kitchen/family cannot', () => {
    for (const role of [Role.CEO, Role.GERIATRICIAN, Role.NURSE, Role.PSYCHOLOGIST]) {
      expect(can(role, 'consent:read')).toBe(true)
    }
    for (const role of [Role.CHEF, Role.FAMILY, Role.RESIDENT]) {
      expect(can(role, 'consent:read')).toBe(false)
    }
  })
})

describe('assessments — standardized geriatric scales', () => {
  it('assessing clinicians can record assessments', () => {
    for (const role of [
      Role.GERONTOLOGIST, Role.GERIATRICIAN, Role.FAMILY_DOCTOR,
      Role.PSYCHOLOGIST, Role.PHYSIOTHERAPIST, Role.NUTRITIONIST,
    ]) {
      expect(can(role, 'assessment:write')).toBe(true)
    }
  })
  it('every clinical reader plus the CEO can READ assessments', () => {
    for (const role of [Role.CEO, Role.NURSE, Role.PSYCHOLOGIST, Role.GERIATRICIAN]) {
      expect(can(role, 'assessment:read')).toBe(true)
    }
  })
  it('the kitchen and family/resident never see assessments', () => {
    for (const role of [Role.CHEF, Role.FAMILY, Role.RESIDENT]) {
      expect(can(role, 'assessment:read')).toBe(false)
    }
  })
  it('the CEO and nurses read assessments but do not author them', () => {
    expect(can(Role.CEO, 'assessment:write')).toBe(false)
    expect(can(Role.NURSE, 'assessment:write')).toBe(false)
  })
})

describe('meal adherence', () => {
  it('nursing and nutrition record intake', () => {
    expect(can(Role.NURSE, 'meal:write')).toBe(true)
    expect(can(Role.NUTRITIONIST, 'meal:write')).toBe(true)
  })
  it('the kitchen may READ intake (who is/ isn\'t eating) but not write it', () => {
    expect(can(Role.CHEF, 'meal:read')).toBe(true)
    expect(can(Role.CHEF, 'meal:write')).toBe(false)
  })
  it('non-writers cannot record intake', () => {
    for (const role of [Role.CEO, Role.PSYCHOLOGIST, Role.FAMILY, Role.RESIDENT]) {
      expect(can(role, 'meal:write')).toBe(false)
    }
  })
})
