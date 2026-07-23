import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

const EMPTY = []

// Bilingual label maps shared by the nutritionist matrix + chef service list.
export const MEAL_LABEL = {
  BREAKFAST: { es: 'Desayuno', en: 'Breakfast' },
  LUNCH: { es: 'Comida', en: 'Lunch' },
  DINNER: { es: 'Cena', en: 'Dinner' },
  SNACK: { es: 'Colación', en: 'Snack' },
}
export const TEXTURE_LABEL = {
  NORMAL: { es: 'Normal', en: 'Regular' },
  SOFT: { es: 'Suave', en: 'Soft' },
  PUREED: { es: 'Papilla', en: 'Pureed' },
}
export const RESTRICTION_TYPE_LABEL = {
  ALLERGY: { es: 'Alergia', en: 'Allergy' },
  INTOLERANCE: { es: 'Intolerancia', en: 'Intolerance' },
  MEDICAL: { es: 'Médica', en: 'Medical' },
  TEXTURE: { es: 'Textura', en: 'Texture' },
  PREFERENCE: { es: 'Preferencia', en: 'Preference' },
}
export const RESTRICTION_CODE_LABEL = {
  NUTS: { es: 'Frutos secos', en: 'Nuts' },
  DAIRY: { es: 'Lácteos', en: 'Dairy' },
  GLUTEN: { es: 'Gluten', en: 'Gluten' },
  EGG: { es: 'Huevo', en: 'Egg' },
  FISH: { es: 'Pescado', en: 'Fish' },
  SUGAR_CONTROLLED: { es: 'Control glucémico', en: 'Glucose control' },
  LOW_SODIUM: { es: 'Bajo sodio', en: 'Low sodium' },
  SOFT_TEXTURE: { es: 'Textura suave', en: 'Soft texture' },
  PUREED_TEXTURE: { es: 'Textura papilla', en: 'Pureed texture' },
  NO_RED_MEAT: { es: 'Sin carne roja', en: 'No red meat' },
  NO_PORK: { es: 'Sin cerdo', en: 'No pork' },
}

/** Today's cross-validated menu — every entry carries the server's verdict
 *  (OK / REVIEW / CONFLICT + bilingual issues), so the nutritionist's matrix
 *  and the chef's service list read the SAME zero-tolerance flags. */
export function useMenu(enabled = true) {
  const q = useQuery({
    queryKey: ['menu', 'today'],
    enabled,
    queryFn: () => api.get('/menu'),
    // The kitchen runs on this — keep it fresh like the alert feed.
    refetchInterval: 60_000,
  })
  return {
    date: q.data?.date ?? null,
    entries: q.data?.entries ?? EMPTY,
    isLoading: q.isLoading,
    isError: q.isError,
  }
}

/** Kitchen stock with derived traffic-light status + the weekly need from the
 *  same MRP aggregator the shopping list uses. */
export function useInventory(enabled = true) {
  const q = useQuery({
    queryKey: ['inventory'],
    enabled,
    queryFn: () => api.get('/inventory'),
    refetchInterval: 60_000,
  })
  return { items: q.data?.data ?? EMPTY, isLoading: q.isLoading, isError: q.isError }
}

/** The chef's stock count update — invalidates the inventory list on success. */
export function useUpdateStock() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, stockQty }) => api.patch(`/inventory/${id}`, { stockQty }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory'] }),
  })
}

const EMPTY_LIST = { totalServings: 0, dishes: EMPTY, items: EMPTY, wasteFactor: 1.15, days: 7 }

/** The MRP shopping list — the aggregated purchase list for the coming week's
 *  planned menu (servings × recipe × 15% waste). Read-only, chef + nutrition. */
export function useShoppingList(enabled = true, days = 7) {
  const q = useQuery({
    queryKey: ['shopping-list', days],
    enabled,
    queryFn: () => api.get(`/menu/shopping-list?days=${days}`),
  })
  return {
    list: q.data ?? EMPTY_LIST,
    isLoading: q.isLoading,
    isError: q.isError,
  }
}
