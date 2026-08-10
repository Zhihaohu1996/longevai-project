/**
 * SARC-F — Cribado de sarcopenia, cinco preguntas, 0 a 10 puntos.
 *
 * F-02 Nutrición, sección 3.3: «Cinco preguntas, menos de 2 minutos. Detecta la
 * pérdida de músculo que el peso solo no muestra.»
 *
 * Licencia: Manual §10, «uso libre · incorporar sin restricción».
 *
 * ⚠ SIN UMBRAL DE CAMBIO. El Anexo C no lista SARC-F, así que `cambioRelevante`
 * es null y el motor reporta SIN_UMBRAL en vez de declarar mejoría.
 *
 * ⚠ Sin puntos de corte intermedios: el cuadernillo publica un solo corte,
 * «4 o más = sospecha de sarcopenia», así que la escala tiene dos bandas y no
 * se inventa una tercera.
 *
 * El disparador está publicado dos veces y con el mismo número: aquí, y en la
 * tabla de disparo cruzado del Manual §8 («SARC-F igual o mayor a 4 en
 * nutrición → abre plan proteico y notifica a fisioterapia para trabajo de
 * fuerza. Ambos quedan vinculados al mismo problema»).
 */

const item = (id, es, en, opciones) => ({
  id,
  tipo: 'OPTION_SINGLE',
  texto: { es, en },
  opciones: opciones.map(([valor, oes, oen]) => ({ valor, label: { es: oes, en: oen } })),
})

export const SARC_F = {
  clave: 'SARC_F',
  version: 'v0-provisional',
  provisional: true,
  fuente: 'Malmstrom y Morley 2013 · contenido operativo del cuadernillo F-02 §3.3',
  idiomaVersionValidada: { lang: 'es', referencia: null },
  licencia: { tipo: 'LIBRE', estado: 'OK', nota: { es: 'Manual §10 — incorporar sin restricción', en: 'Manual §10 — incorporate without restriction' } },

  rango: [0, 10],
  mayorEsMejor: false, // más puntos = más sospecha de sarcopenia
  cambioRelevante: null, // el Anexo C no lista SARC-F
  vigenciaSemanas: 6,

  formula: { kind: 'SUM' },

  semaforoDerivado: true,
  puntosCorte: [
    { min: 0, max: 3, key: 'SIN_SOSPECHA', label: { es: 'Sin sospecha de sarcopenia', en: 'No sarcopenia suspected' }, semaforo: 'GREEN' },
    { min: 4, max: 10, key: 'SOSPECHA', label: { es: 'Sospecha de sarcopenia', en: 'Sarcopenia suspected' }, semaforo: 'AMBER' },
  ],

  disparadores: [
    {
      sobre: 'total',
      op: 'gte',
      valor: 4,
      abreModulo: 'PLAN_PROTEICO',
      motivo: {
        es: 'SARC-F igual o mayor a 4 — abre plan proteico distribuido, 25 a 30 g por comida, y coordinación obligatoria con fisioterapia',
        en: 'SARC-F 4 or more — opens a distributed protein plan, 25 to 30 g per meal, and mandatory coordination with physiotherapy',
      },
    },
  ],

  reactivos: [
    item(
      'NUT-SARC-01',
      'Fuerza: ¿qué tanta dificultad tiene para levantar y cargar algo de unos 4 o 5 kilos?',
      'Strength: how much difficulty do you have lifting and carrying something of about 4 or 5 kilos?',
      [
        [0, 'Ninguna', 'None'],
        [1, 'Alguna', 'Some'],
        [2, 'Mucha o no puede', 'A lot, or unable'],
      ],
    ),
    item('NUT-SARC-02', 'Caminar: ¿qué tanta dificultad tiene para cruzar una habitación?', 'Walking: how much difficulty do you have crossing a room?', [
      [0, 'Ninguna', 'None'],
      [1, 'Alguna', 'Some'],
      [2, 'Mucha, usa apoyo o no puede', 'A lot, uses support, or unable'],
    ]),
    item(
      'NUT-SARC-03',
      'Levantarse: ¿qué tanta dificultad tiene para levantarse de una silla o de la cama?',
      'Rising: how much difficulty do you have getting up from a chair or bed?',
      [
        [0, 'Ninguna', 'None'],
        [1, 'Alguna', 'Some'],
        [2, 'Mucha o no puede sin ayuda', 'A lot, or unable without help'],
      ],
    ),
    item('NUT-SARC-04', 'Escaleras: ¿qué tanta dificultad tiene para subir 10 escalones?', 'Stairs: how much difficulty do you have climbing 10 steps?', [
      [0, 'Ninguna', 'None'],
      [1, 'Alguna', 'Some'],
      [2, 'Mucha o no puede', 'A lot, or unable'],
    ]),
    item('NUT-SARC-05', 'Caídas: ¿cuántas veces se ha caído en el último año?', 'Falls: how many times have you fallen in the last year?', [
      [0, 'Ninguna', 'None'],
      [1, 'De 1 a 3 veces', '1 to 3 times'],
      [2, '4 veces o más', '4 times or more'],
    ]),
  ],
}
