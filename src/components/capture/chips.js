/**
 * Selection logic for «Selección múltiple» (Manual §4, componente 3).
 *
 * Lives apart from the component so it can be unit-tested without a DOM, and
 * because a component module may only export components (react-refresh).
 */

/**
 * Toggle one option, honouring exclusivity.
 *
 * Some option sets carry an exclusive value — FIS-PLAN-05 «Sin cambios»,
 * MED-02 «Ninguno», PSI-ENT-05 «Nada en particular». Picking it clears the
 * rest, and picking anything else clears it: "ninguno" alongside three findings
 * is a contradiction the clinical record must not be able to hold.
 */
export function toggleChip(opciones, selected, valor) {
  const current = Array.isArray(selected) ? selected : []
  const target = opciones.find((o) => o.valor === valor)
  if (!target) return current

  if (current.includes(valor)) return current.filter((v) => v !== valor)
  if (target.exclusivo) return [valor]

  const exclusives = opciones.filter((o) => o.exclusivo).map((o) => o.valor)
  return [...current.filter((v) => !exclusives.includes(v)), valor]
}
