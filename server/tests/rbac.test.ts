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

  it('only OWNER may create staff accounts', () => {
    for (const role of Object.values(Role)) {
      if (role === Role.OWNER) continue
      expect(can(role, 'user:write')).toBe(false)
    }
  })

  it('no non-privileged role can read the audit log', () => {
    for (const role of [Role.NURSE, Role.CHEF, Role.FAMILY, Role.RESIDENT, Role.FINANCE]) {
      expect(can(role, 'audit:read')).toBe(false)
    }
  })
})
