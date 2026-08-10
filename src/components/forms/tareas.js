/**
 * Reactivos that hand work to somebody, as data.
 *
 * F-02 publishes two, and is emphatic that they are operational rather than
 * clinical: «la opción "para no molestar al personal" es un hallazgo real y NO
 * es un problema nutricional: es operativo. Al marcarla, el sistema genera una
 * tarea para el supervisor de enfermería, no sólo una recomendación dietética»,
 * and «si marca cualquier opción distinta de la primera, el sistema genera
 * automáticamente una interconsulta a odontología».
 *
 * Kept apart from the renderer because this is the rule, and the rule outlives
 * the screen: when the backend lands it is the server that must raise the task.
 */

/**
 * The task a reactivo raises for the answer given, or null.
 *
 * Two shapes, both from F-02: `cuandoIgual` fires on one specific answer, and
 * `cuandoDistintoDe` fires on anything BUT one answer — which is how the
 * dentistry referral is written, so a new chewing option added later triggers
 * it without anyone remembering to update a list.
 */
export function tareaActiva(item, value) {
  const d = item?.disparaTarea
  if (!d || value == null) return null
  if (d.cuandoIgual != null) return value === d.cuandoIgual ? d : null
  if (d.cuandoDistintoDe != null) return value !== d.cuandoDistintoDe ? d : null
  return null
}

/** Every task a set of answers currently raises, for the block-level summary. */
export function tareasDe(items = [], responses = {}) {
  return items.map((i) => tareaActiva(i, responses[i.id])).filter(Boolean)
}
