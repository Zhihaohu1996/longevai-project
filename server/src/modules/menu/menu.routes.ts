import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, MealType, RestrictionType, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAudit } from '../../lib/audit.js'
import { notFound } from '../../lib/errors.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'
import { validateDish, type DishRow, type RestrictionRow } from './validation.js'
import { buildShoppingList, deriveStockStatus, type IngredientLine, type MenuSlot } from './mrp.js'

/**
 * Smart kitchen (Module 7) — dish catalog, dietary restrictions and the
 * per-resident menu matrix, cross-validated on EVERY read and write so a
 * restriction added later immediately re-flags an existing menu. The kitchen
 * (CHEF) holds menu:read — it must see the allergen flags — but never writes.
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })
const IdParam = z.object({ id: z.string().min(1).max(40) })

const CODE = z.string().min(2).max(40).transform((s) => s.trim().toUpperCase().replace(/\s+/g, '_'))

const RestrictionBody = z.object({
  type: z.nativeEnum(RestrictionType),
  code: CODE,
  note: z.string().max(255).optional(),
})

const RestrictionPatch = z.object({ isActive: z.boolean() })

const MenuDay = z.object({
  // Date-only; defaults to today (UTC) — the service list the kitchen runs on.
  date: z.coerce.date().optional(),
})

const ShoppingQuery = z.object({
  // Planning horizon in days from today (default a week).
  days: z.coerce.number().int().min(1).max(31).default(7),
})

const StockPatch = z.object({
  stockQty: z.number().finite().min(0).max(1_000_000),
})

const AssignBody = z.object({
  date: z.coerce.date(),
  mealType: z.nativeEnum(MealType),
  dishCode: CODE,
})

const DISH_SELECT = { id: true, code: true, nameEs: true, nameEn: true, texture: true, allergens: true, attributes: true, ingredients: true } as const
type DishRecord = Prisma.DishGetPayload<{ select: typeof DISH_SELECT }>

const toDishRow = (d: DishRecord): DishRow => ({
  code: d.code,
  texture: d.texture,
  allergens: (d.allergens ?? []) as string[],
  attributes: (d.attributes ?? {}) as Record<string, boolean>,
})

const toDishDTO = (d: DishRecord) => ({
  id: d.id,
  code: d.code,
  name: { es: d.nameEs, en: d.nameEn },
  texture: d.texture,
  allergens: (d.allergens ?? []) as string[],
  attributes: (d.attributes ?? {}) as Record<string, boolean>,
})

const dishIngredients = (d: DishRecord): IngredientLine[] => (d.ingredients ?? []) as IngredientLine[]

const dateOnly = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))

export async function menuRoutes(app: FastifyInstance): Promise<void> {
  // --- Dietary restrictions -------------------------------------------------
  app.get(
    '/residents/:residentId/restrictions',
    { preHandler: [requireAuth, requirePermission('menu:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const user = req.user!
      await assertResidentInScope(req, residentId)
      const rows = await prisma.dietaryRestriction.findMany({
        where: { residentId, orgId: user.orgId, isActive: true },
        orderBy: [{ type: 'asc' }, { code: 'asc' }],
        select: { id: true, type: true, code: true, note: true, createdAt: true },
      })
      return { data: rows }
    },
  )

  app.post(
    '/residents/:residentId/restrictions',
    { preHandler: [requireAuth, requirePermission('menu:write')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const body = RestrictionBody.parse(req.body)
      const user = req.user!
      await assertResidentInScope(req, residentId)
      const resident = await prisma.resident.findFirst({ where: { id: residentId, orgId: user.orgId }, select: { id: true } })
      if (!resident) throw notFound('Resident not found')

      const created = await prisma.dietaryRestriction.create({
        data: { orgId: user.orgId, residentId, type: body.type, code: body.code, note: body.note, createdById: user.id },
        select: { id: true, type: true, code: true, note: true, createdAt: true },
      })
      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.CREATE,
        entityType: 'DietaryRestriction',
        entityId: created.id,
        actorUserId: user.id,
        actorRole: user.role,
        metadata: { residentId, type: body.type, code: body.code },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })
      return reply.status(201).send(created)
    },
  )

  app.patch(
    '/restrictions/:id',
    { preHandler: [requireAuth, requirePermission('menu:write')] },
    async (req) => {
      const { id } = IdParam.parse(req.params)
      const body = RestrictionPatch.parse(req.body)
      const user = req.user!
      const existing = await prisma.dietaryRestriction.findFirst({ where: { id, orgId: user.orgId }, select: { id: true, residentId: true } })
      if (!existing) throw notFound('Restriction not found')
      const updated = await prisma.dietaryRestriction.update({
        where: { id },
        data: { isActive: body.isActive },
        select: { id: true, type: true, code: true, note: true, isActive: true },
      })
      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.UPDATE,
        entityType: 'DietaryRestriction',
        entityId: id,
        actorUserId: user.id,
        actorRole: user.role,
        metadata: { residentId: existing.residentId, isActive: body.isActive },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })
      return updated
    },
  )

  // --- Dish catalog ---------------------------------------------------------
  app.get(
    '/dishes',
    { preHandler: [requireAuth, requirePermission('menu:read')] },
    async (req) => {
      const user = req.user!
      const dishes = await prisma.dish.findMany({
        where: { orgId: user.orgId, isActive: true },
        orderBy: { code: 'asc' },
        select: DISH_SELECT,
      })
      return { data: dishes.map(toDishDTO) }
    },
  )

  // --- The menu matrix / service list --------------------------------------
  // Every entry ships with its live validation (green/amber/red) so the
  // nutritionist's matrix and the chef's service list read the SAME verdicts.
  app.get(
    '/menu',
    { preHandler: [requireAuth, requirePermission('menu:read')] },
    async (req) => {
      const user = req.user!
      const { date } = MenuDay.parse(req.query)
      const day = dateOnly(date ?? new Date())

      const [entries, restrictions] = await Promise.all([
        prisma.menuEntry.findMany({
          where: { orgId: user.orgId, date: day },
          orderBy: [{ mealType: 'asc' }],
          select: {
            id: true,
            residentId: true,
            mealType: true,
            resident: { select: { firstName: true, lastName: true, room: true } },
            dish: { select: DISH_SELECT },
          },
        }),
        prisma.dietaryRestriction.findMany({
          where: { orgId: user.orgId, isActive: true },
          select: { residentId: true, type: true, code: true },
        }),
      ])

      const byResident = new Map<string, RestrictionRow[]>()
      for (const r of restrictions) {
        const arr = byResident.get(r.residentId) ?? []
        arr.push({ type: r.type, code: r.code })
        byResident.set(r.residentId, arr)
      }

      return {
        date: day,
        entries: entries.map((e) => ({
          id: e.id,
          residentId: e.residentId,
          residentName: `${e.resident.firstName} ${e.resident.lastName}`,
          room: e.resident.room,
          mealType: e.mealType,
          dish: toDishDTO(e.dish),
          validation: validateDish(byResident.get(e.residentId) ?? [], toDishRow(e.dish)),
          restrictions: byResident.get(e.residentId) ?? [],
        })),
      }
    },
  )

  // The MRP shopping list — the optimized purchase list for the next N days'
  // planned menu (servings per dish → ingredients × servings × 15% waste).
  // A pure aggregation the chef and nutritionist both read.
  app.get(
    '/menu/shopping-list',
    { preHandler: [requireAuth, requirePermission('menu:read')] },
    async (req) => {
      const user = req.user!
      const { days } = ShoppingQuery.parse(req.query)
      const today = dateOnly(new Date())
      const until = new Date(today.getTime() + days * 24 * 60 * 60 * 1000)

      const entries = await prisma.menuEntry.findMany({
        where: { orgId: user.orgId, date: { gte: today, lt: until } },
        select: { dish: { select: DISH_SELECT } },
      })
      const slots: MenuSlot[] = entries.map((e) => ({
        dishCode: e.dish.code,
        dishName: { es: e.dish.nameEs, en: e.dish.nameEn },
        ingredients: dishIngredients(e.dish),
      }))
      return { from: today, days, ...buildShoppingList(slots) }
    },
  )

  // Real-time kitchen inventory: stock per ingredient with the derived
  // traffic-light status AND the coming week's need from the SAME aggregator
  // as the shopping list — so "stock vs need" is one honest join by code+unit.
  app.get(
    '/inventory',
    { preHandler: [requireAuth, requirePermission('menu:read')] },
    async (req) => {
      const user = req.user!
      const today = dateOnly(new Date())
      const until = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
      const [items, entries] = await Promise.all([
        prisma.inventoryItem.findMany({
          where: { orgId: user.orgId },
          orderBy: { nameEs: 'asc' },
          select: { id: true, code: true, nameEs: true, nameEn: true, unit: true, stockQty: true, minQty: true, updatedAt: true },
        }),
        prisma.menuEntry.findMany({
          where: { orgId: user.orgId, date: { gte: today, lt: until } },
          select: { dish: { select: DISH_SELECT } },
        }),
      ])
      const list = buildShoppingList(entries.map((e) => ({
        dishCode: e.dish.code,
        dishName: { es: e.dish.nameEs, en: e.dish.nameEn },
        ingredients: dishIngredients(e.dish),
      })))
      const needByKey = new Map(list.items.map((i) => [`${i.code}|${i.unit}`, i.buyQty]))
      return {
        data: items.map((i) => {
          const stockQty = i.stockQty.toNumber()
          const minQty = i.minQty.toNumber()
          return {
            id: i.id,
            code: i.code,
            name: { es: i.nameEs, en: i.nameEn },
            unit: i.unit,
            stockQty,
            minQty,
            weeklyNeed: needByKey.get(`${i.code}|${i.unit}`) ?? 0,
            status: deriveStockStatus(stockQty, minQty),
            updatedAt: i.updatedAt,
          }
        }),
      }
    },
  )

  // The chef's daily stock count — their one write surface.
  app.patch(
    '/inventory/:id',
    { preHandler: [requireAuth, requirePermission('inventory:write')] },
    async (req) => {
      const { id } = IdParam.parse(req.params)
      const body = StockPatch.parse(req.body)
      const user = req.user!
      const existing = await prisma.inventoryItem.findFirst({ where: { id, orgId: user.orgId }, select: { id: true, code: true, minQty: true } })
      if (!existing) throw notFound('Inventory item not found')
      const updated = await prisma.inventoryItem.update({
        where: { id },
        data: { stockQty: body.stockQty, updatedById: user.id },
        select: { id: true, code: true, stockQty: true, minQty: true },
      })
      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.UPDATE,
        entityType: 'InventoryItem',
        entityId: id,
        actorUserId: user.id,
        actorRole: user.role,
        metadata: { code: existing.code, stockQty: body.stockQty },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })
      const stockQty = updated.stockQty.toNumber()
      const minQty = updated.minQty.toNumber()
      return { id: updated.id, code: updated.code, stockQty, minQty, status: deriveStockStatus(stockQty, minQty) }
    },
  )

  // Assign (or replace) the dish in a resident's menu slot. Validation runs
  // BEFORE service: the response carries the verdict, and a CONFLICT is
  // audited so the zero-tolerance rule leaves a trace even if overridden.
  app.post(
    '/residents/:residentId/menu',
    { preHandler: [requireAuth, requirePermission('menu:write')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const body = AssignBody.parse(req.body)
      const user = req.user!
      await assertResidentInScope(req, residentId)
      const resident = await prisma.resident.findFirst({ where: { id: residentId, orgId: user.orgId }, select: { id: true } })
      if (!resident) throw notFound('Resident not found')

      const dish = await prisma.dish.findFirst({
        where: { orgId: user.orgId, code: body.dishCode, isActive: true },
        select: DISH_SELECT,
      })
      if (!dish) throw notFound('Dish not found in the catalog')

      const day = dateOnly(body.date)
      const entry = await prisma.menuEntry.upsert({
        where: { residentId_date_mealType: { residentId, date: day, mealType: body.mealType } },
        create: { orgId: user.orgId, residentId, dishId: dish.id, date: day, mealType: body.mealType, createdById: user.id },
        update: { dishId: dish.id, createdById: user.id },
        select: { id: true, residentId: true, mealType: true, date: true },
      })

      const restrictions = await prisma.dietaryRestriction.findMany({
        where: { residentId, orgId: user.orgId, isActive: true },
        select: { type: true, code: true },
      })
      const validation = validateDish(restrictions, toDishRow(dish))

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.UPDATE,
        entityType: 'MenuEntry',
        entityId: entry.id,
        actorUserId: user.id,
        actorRole: user.role,
        metadata: { residentId, mealType: body.mealType, dishCode: dish.code, validation: validation.status },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })
      return reply.status(201).send({ ...entry, dish: toDishDTO(dish), validation })
    },
  )
}
