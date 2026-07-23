import { describe, it, expect } from 'vitest'
import { buildShoppingList, deriveStockStatus, WASTE_FACTOR, type MenuSlot } from '../src/modules/menu/mrp.js'

/**
 * The MRP shopping-list aggregator is pure — these tests pin the serving
 * counts, the ingredient roll-up, the 15% waste buffer and the unit safety.
 */

const bl = (es: string) => ({ es, en: es })
const slot = (dishCode: string, ings: Array<[string, number, string]>): MenuSlot => ({
  dishCode,
  dishName: bl(dishCode),
  ingredients: ings.map(([code, qty, unit]) => ({ code, nameEs: code, nameEn: code, qty, unit })),
})

describe('buildShoppingList', () => {
  it('is empty for no planned menu', () => {
    const l = buildShoppingList([])
    expect(l.totalServings).toBe(0)
    expect(l.items).toEqual([])
    expect(l.dishes).toEqual([])
  })

  it('counts servings per dish and sorts by most-needed', () => {
    const l = buildShoppingList([
      slot('AVENA', [['OATS', 60, 'g']]),
      slot('AVENA', [['OATS', 60, 'g']]),
      slot('FLAN', [['MILK', 120, 'ml']]),
    ])
    expect(l.totalServings).toBe(3)
    expect(l.dishes.map((d) => [d.code, d.servings])).toEqual([['AVENA', 2], ['FLAN', 1]])
  })

  it('sums an ingredient across dishes and applies the 15% waste buffer', () => {
    const l = buildShoppingList([
      slot('AVENA', [['MILK', 200, 'ml']]),
      slot('FLAN', [['MILK', 120, 'ml']]),
    ])
    const milk = l.items.find((i) => i.code === 'MILK')!
    expect(milk.netQty).toBe(320) // 200 + 120
    expect(milk.buyQty).toBe(368) // 320 × 1.15
    expect(l.wasteFactor).toBe(WASTE_FACTOR)
  })

  it('multiplies an ingredient by the number of servings of its dish', () => {
    const l = buildShoppingList([
      slot('AVENA', [['OATS', 60, 'g']]),
      slot('AVENA', [['OATS', 60, 'g']]),
      slot('AVENA', [['OATS', 60, 'g']]),
    ])
    const oats = l.items.find((i) => i.code === 'OATS')!
    expect(oats.netQty).toBe(180) // 3 × 60
    expect(oats.buyQty).toBe(207) // 180 × 1.15
  })

  it('never mixes units — same ingredient code in different units stays separate', () => {
    const l = buildShoppingList([
      slot('EGGS', [['EGG', 2, 'pza']]),
      slot('CAKE', [['EGG', 50, 'g']]),
    ])
    const units = l.items.filter((i) => i.code === 'EGG').map((i) => i.unit).sort()
    expect(units).toEqual(['g', 'pza'])
  })
})

describe('deriveStockStatus', () => {
  it('is OK at or above the minimum', () => {
    expect(deriveStockStatus(100, 100)).toBe('OK')
    expect(deriveStockStatus(150, 100)).toBe('OK')
  })
  it('is LOW below the minimum but above half of it', () => {
    expect(deriveStockStatus(99, 100)).toBe('LOW')
    expect(deriveStockStatus(51, 100)).toBe('LOW')
  })
  it('is CRITICAL at or below half the minimum (and at zero)', () => {
    expect(deriveStockStatus(50, 100)).toBe('CRITICAL')
    expect(deriveStockStatus(0, 100)).toBe('CRITICAL')
  })
})
