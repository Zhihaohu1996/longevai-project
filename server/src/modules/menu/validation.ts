import { DishTexture, RestrictionType } from '@prisma/client'

/**
 * The medical–nutrition cross-validator — Module 7's P0 rule engine
 * ("Any dish containing a contraindicated ingredient for a specific resident
 * must be flagged BEFORE service, never after" — zero error tolerance).
 *
 * Pure functions over plain rows: no DB, fully unit-testable. Severity model:
 *   CONFLICT (red)  — allergy/intolerance hit, medical contraindication,
 *                     or a texture the resident cannot safely swallow
 *   REVIEW (amber)  — a personal/cultural preference violated
 *   OK (green)      — validated
 */

export type Bilingual = { es: string; en: string }

export type RestrictionRow = { type: RestrictionType; code: string }
export type DishRow = {
  code: string
  texture: DishTexture
  allergens: string[]
  attributes: Record<string, boolean>
}

export type MenuIssue = {
  severity: 'CONFLICT' | 'REVIEW'
  restrictionType: RestrictionType
  restrictionCode: string
  message: Bilingual
}

export type MenuValidation = {
  status: 'OK' | 'REVIEW' | 'CONFLICT'
  issues: MenuIssue[]
}

// How soft a dish must be for a given TEXTURE restriction code.
const TEXTURE_RANK: Record<DishTexture, number> = {
  [DishTexture.NORMAL]: 0,
  [DishTexture.SOFT]: 1,
  [DishTexture.PUREED]: 2,
}
const REQUIRED_TEXTURE: Record<string, number> = {
  SOFT_TEXTURE: TEXTURE_RANK[DishTexture.SOFT],
  PUREED_TEXTURE: TEXTURE_RANK[DishTexture.PUREED],
}

// MEDICAL restriction code → the dish attribute that contradicts it.
const MEDICAL_ATTRIBUTE: Record<string, string> = {
  SUGAR_CONTROLLED: 'highSugar',
  LOW_SODIUM: 'highSodium',
}

// PREFERENCE restriction code → the dish attribute it asks to avoid.
const PREFERENCE_ATTRIBUTE: Record<string, string> = {
  NO_RED_MEAT: 'redMeat',
  NO_PORK: 'pork',
}

const ALLERGEN_LABEL: Record<string, Bilingual> = {
  NUTS: { es: 'frutos secos', en: 'nuts' },
  DAIRY: { es: 'lácteos', en: 'dairy' },
  GLUTEN: { es: 'gluten', en: 'gluten' },
  EGG: { es: 'huevo', en: 'egg' },
  FISH: { es: 'pescado', en: 'fish' },
}

const label = (code: string): Bilingual =>
  ALLERGEN_LABEL[code] ?? { es: code, en: code }

/** Validate one dish against one resident's ACTIVE restrictions. */
export function validateDish(restrictions: RestrictionRow[], dish: DishRow): MenuValidation {
  const issues: MenuIssue[] = []
  const attrs = dish.attributes ?? {}

  for (const r of restrictions) {
    switch (r.type) {
      case RestrictionType.ALLERGY:
      case RestrictionType.INTOLERANCE: {
        if (dish.allergens.includes(r.code)) {
          const what = label(r.code)
          issues.push({
            severity: 'CONFLICT',
            restrictionType: r.type,
            restrictionCode: r.code,
            message: {
              es: `${r.type === RestrictionType.ALLERGY ? 'Alergia' : 'Intolerancia'} a ${what.es}: el platillo lo contiene`,
              en: `${r.type === RestrictionType.ALLERGY ? 'Allergy' : 'Intolerance'} to ${what.en}: the dish contains it`,
            },
          })
        }
        break
      }
      case RestrictionType.MEDICAL: {
        const attr = MEDICAL_ATTRIBUTE[r.code]
        if (attr && attrs[attr]) {
          issues.push({
            severity: 'CONFLICT',
            restrictionType: r.type,
            restrictionCode: r.code,
            message: {
              es: r.code === 'SUGAR_CONTROLLED' ? 'Dieta de control glucémico: platillo alto en azúcar' : 'Restricción médica: platillo alto en sodio',
              en: r.code === 'SUGAR_CONTROLLED' ? 'Glucose-controlled diet: high-sugar dish' : 'Medical restriction: high-sodium dish',
            },
          })
        }
        break
      }
      case RestrictionType.TEXTURE: {
        const required = REQUIRED_TEXTURE[r.code]
        if (required !== undefined && TEXTURE_RANK[dish.texture] < required) {
          // Name the dish's ACTUAL texture — a SOFT dish failing a PUREED
          // requirement must not be reported as "regular-texture".
          const actual = dish.texture === DishTexture.SOFT
            ? { es: 'suave', en: 'soft' }
            : { es: 'normal', en: 'regular' }
          issues.push({
            severity: 'CONFLICT',
            restrictionType: r.type,
            restrictionCode: r.code,
            message: {
              es: `Disfagia: requiere textura ${required === 2 ? 'papilla' : 'suave'} y el platillo es de textura ${actual.es}`,
              en: `Dysphagia: requires ${required === 2 ? 'pureed' : 'soft'} texture and the dish is ${actual.en}-texture`,
            },
          })
        }
        break
      }
      case RestrictionType.PREFERENCE: {
        const attr = PREFERENCE_ATTRIBUTE[r.code]
        if (attr && attrs[attr]) {
          issues.push({
            severity: 'REVIEW',
            restrictionType: r.type,
            restrictionCode: r.code,
            message: {
              es: r.code === 'NO_RED_MEAT' ? 'Preferencia: evita carne roja — proponer alternativa' : 'Preferencia personal: revisar platillo',
              en: r.code === 'NO_RED_MEAT' ? 'Preference: avoids red meat — propose an alternative' : 'Personal preference: review the dish',
            },
          })
        }
        break
      }
    }
  }

  const status = issues.some((i) => i.severity === 'CONFLICT') ? 'CONFLICT' : issues.length ? 'REVIEW' : 'OK'
  return { status, issues }
}
