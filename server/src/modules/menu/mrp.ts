import type { Bilingual } from './validation.js'

/**
 * MRP shopping-list generator (Module 7): "One-click generation of the
 * optimized weekly shopping list — based on the approved menus, number of
 * residents per dish, standard portions, and a 15% waste buffer factor."
 *
 * Pure aggregation over the planned menu: count servings per dish, expand each
 * dish's recipe lines by its serving count, sum by ingredient, then apply the
 * waste factor. No DB — fully unit-testable.
 */

// Documented buffer: order 15% over the exact requirement to absorb waste.
export const WASTE_FACTOR = 1.15

export type IngredientLine = { code: string; nameEs: string; nameEn: string; qty: number; unit: string }

export type PlannedDish = {
  code: string
  name: Bilingual
  servings: number
  ingredients: IngredientLine[]
}

export type MenuSlot = {
  dishCode: string
  dishName: Bilingual
  ingredients: IngredientLine[]
}

export type ShoppingItem = {
  code: string
  name: Bilingual
  unit: string
  netQty: number // exact requirement
  buyQty: number // net × waste factor, rounded up to 2 decimals
}

export type ShoppingList = {
  wasteFactor: number
  totalServings: number
  dishes: PlannedDish[] // per-dish prep summary (servings needed)
  items: ShoppingItem[] // aggregated purchase list, sorted by ingredient
}

const round2 = (n: number) => Math.round(n * 100) / 100

export type StockStatus = 'OK' | 'LOW' | 'CRITICAL'

/** Traffic-light stock status (doc: 🟢 adequate · 🟡 low, reorder · 🔴 critical,
 *  substitute required): at/above minimum = OK, above half the minimum = LOW,
 *  at/below half = CRITICAL. */
export function deriveStockStatus(stockQty: number, minQty: number): StockStatus {
  if (stockQty >= minQty) return 'OK'
  if (stockQty > minQty / 2) return 'LOW'
  return 'CRITICAL'
}

/** Aggregate a flat list of planned menu slots into the shopping list. */
export function buildShoppingList(slots: MenuSlot[], wasteFactor = WASTE_FACTOR): ShoppingList {
  // Per-dish serving counts (keyed by dish code).
  const dishMap = new Map<string, PlannedDish>()
  // Per-ingredient net quantity (keyed by ingredient code, tracks unit + name).
  const ingMap = new Map<string, { name: Bilingual; unit: string; netQty: number }>()

  for (const slot of slots) {
    const dish = dishMap.get(slot.dishCode)
    if (dish) dish.servings += 1
    else dishMap.set(slot.dishCode, { code: slot.dishCode, name: slot.dishName, servings: 1, ingredients: slot.ingredients })

    for (const ing of slot.ingredients) {
      // Ingredients of the same code but different units are kept separate so
      // we never add grams to pieces.
      const key = `${ing.code}|${ing.unit}`
      const cur = ingMap.get(key)
      if (cur) cur.netQty += ing.qty
      else ingMap.set(key, { name: { es: ing.nameEs, en: ing.nameEn }, unit: ing.unit, netQty: ing.qty })
    }
  }

  const items: ShoppingItem[] = [...ingMap.entries()]
    .map(([key, v]) => ({
      code: key.split('|')[0]!,
      name: v.name,
      unit: v.unit,
      netQty: round2(v.netQty),
      buyQty: round2(v.netQty * wasteFactor),
    }))
    .sort((a, b) => a.name.es.localeCompare(b.name.es))

  const dishes = [...dishMap.values()].sort((a, b) => b.servings - a.servings)

  return {
    wasteFactor,
    totalServings: slots.length,
    dishes,
    items,
  }
}
