import { describe, it, expect } from 'vitest'
import { DishTexture, RestrictionType } from '@prisma/client'
import { validateDish, type DishRow } from '../src/modules/menu/validation.js'

/**
 * The kitchen cross-validator is the P0 zero-tolerance rule of Module 7 —
 * these tests pin every rule class so a dish can never silently reach a
 * resident it contradicts.
 */

const dish = (over: Partial<DishRow> = {}): DishRow => ({
  code: 'TEST',
  texture: DishTexture.NORMAL,
  allergens: [],
  attributes: {},
  ...over,
})

describe('validateDish', () => {
  it('is OK with no restrictions', () => {
    expect(validateDish([], dish()).status).toBe('OK')
  })

  it('flags an ALLERGY hit as a hard CONFLICT (zero tolerance)', () => {
    const v = validateDish(
      [{ type: RestrictionType.ALLERGY, code: 'NUTS' }],
      dish({ allergens: ['NUTS', 'DAIRY'] }),
    )
    expect(v.status).toBe('CONFLICT')
    expect(v.issues[0]).toMatchObject({ severity: 'CONFLICT', restrictionCode: 'NUTS' })
    expect(v.issues[0]!.message.es).toContain('Alergia')
  })

  it('flags an INTOLERANCE hit as CONFLICT too', () => {
    const v = validateDish([{ type: RestrictionType.INTOLERANCE, code: 'DAIRY' }], dish({ allergens: ['DAIRY'] }))
    expect(v.status).toBe('CONFLICT')
  })

  it('flags a MEDICAL contradiction (glucose-controlled × high sugar)', () => {
    const v = validateDish(
      [{ type: RestrictionType.MEDICAL, code: 'SUGAR_CONTROLLED' }],
      dish({ attributes: { highSugar: true } }),
    )
    expect(v.status).toBe('CONFLICT')
  })

  it('flags a TEXTURE mismatch — dysphagia cannot receive a regular-texture dish', () => {
    const soft = [{ type: RestrictionType.TEXTURE, code: 'SOFT_TEXTURE' }]
    expect(validateDish(soft, dish({ texture: DishTexture.NORMAL })).status).toBe('CONFLICT')
    // Softer-or-equal is fine: SOFT and PUREED both satisfy SOFT_TEXTURE.
    expect(validateDish(soft, dish({ texture: DishTexture.SOFT })).status).toBe('OK')
    expect(validateDish(soft, dish({ texture: DishTexture.PUREED })).status).toBe('OK')
  })

  it('names the dish ACTUAL texture in the conflict message (a SOFT dish is not "regular")', () => {
    const pureed = [{ type: RestrictionType.TEXTURE, code: 'PUREED_TEXTURE' }]
    const v = validateDish(pureed, dish({ texture: DishTexture.SOFT }))
    expect(v.status).toBe('CONFLICT')
    expect(v.issues[0]!.message.en).toContain('soft-texture')
    expect(v.issues[0]!.message.es).toContain('textura suave')
  })

  it('treats a PREFERENCE violation as REVIEW (amber), never a hard block', () => {
    const v = validateDish(
      [{ type: RestrictionType.PREFERENCE, code: 'NO_RED_MEAT' }],
      dish({ attributes: { redMeat: true } }),
    )
    expect(v.status).toBe('REVIEW')
    expect(v.issues[0]!.severity).toBe('REVIEW')
  })

  it('CONFLICT dominates REVIEW when both fire', () => {
    const v = validateDish(
      [
        { type: RestrictionType.PREFERENCE, code: 'NO_RED_MEAT' },
        { type: RestrictionType.MEDICAL, code: 'SUGAR_CONTROLLED' },
      ],
      dish({ attributes: { redMeat: true, highSugar: true } }),
    )
    expect(v.status).toBe('CONFLICT')
    expect(v.issues).toHaveLength(2)
  })

  it('an unknown restriction code simply never matches (no crash, no false flag)', () => {
    const v = validateDish([{ type: RestrictionType.MEDICAL, code: 'SOMETHING_NEW' }], dish({ attributes: { highSugar: true } }))
    expect(v.status).toBe('OK')
  })
})
