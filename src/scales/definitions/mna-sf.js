/**
 * MNA®-SF — Cribado nutricional, seis dominios, 0 a 14 puntos.
 *
 * F-02 Nutrición, sección 3.2.
 *
 * ⚠ LICENCIA · MARCA REGISTRADA DE NESTLÉ. El Manual §10 dice: «Marca registrada
 * de Nestlé. Uso clínico gratuito respetando formato y atribución» y recomienda
 * «solicitar autorización por escrito para uso en software» (decisión pendiente 2).
 *
 * Por qué SÍ está transcrito, después de haberlo declarado bloqueado:
 * el cuadernillo publica el «contenido operativo de los seis dominios del
 * instrumento» con el valor de cada opción, y añade «la redacción literal debe
 * tomarse del formato oficial del MNA®; ver nota de licencia en el manual».
 * Es decir, lo que falta NO es el contenido —Dirección ya lo entregó— sino la
 * autorización escrita para USARLO en el producto. Eso es una puerta de
 * despliegue, no de construcción. La escala se declara con
 * `licencia.estado: 'PENDIENTE'`, que la pantalla convierte en un aviso visible
 * y en la prohibición de usarla con residentes reales hasta que llegue el
 * permiso. Ver requiereAutorizacion() en src/scales/index.js.
 *
 * ⚠ PROVISIONAL, como todo el catálogo: «modificar la redacción de un reactivo
 * invalida los puntos de corte publicados».
 *
 * Anexo C: el cambio sustancial de MNA-SF es «cambio de categoría», sin número
 * de puntos — por eso `cambioRelevante` es null y `estratoCuentaComoSustancial`
 * es true.
 */

const item = (id, es, en, opciones) => ({
  id,
  tipo: 'OPTION_SINGLE',
  texto: { es, en },
  // `clave` only where two options of the same item score the same but are
  // different answers (F: the BMI path and the calf path). Elsewhere the value
  // is its own identity, exactly as in every other scale.
  opciones: opciones.map(([valor, oes, oen, clave]) => ({
    valor,
    ...(clave ? { clave } : {}),
    label: { es: oes, en: oen },
  })),
})

export const MNA_SF = {
  clave: 'MNA_SF',
  version: 'v0-provisional',
  provisional: true,
  fuente: 'Nestlé Nutrition Institute · contenido operativo del cuadernillo F-02 §3.2',
  idiomaVersionValidada: { lang: 'es', referencia: null },
  licencia: {
    tipo: 'MARCA_REGISTRADA',
    estado: 'PENDIENTE',
    titular: 'Nestlé',
    nota: {
      es: 'Uso clínico gratuito respetando formato y atribución, pero incorporarlo a un software requiere autorización por escrito (Manual §10, decisión pendiente 2). No debe aplicarse a residentes reales hasta que Dirección y Legal la obtengan.',
      en: 'Clinical use is free respecting format and attribution, but embedding it in software requires written authorisation (Manual §10, pending decision 2). It must not be applied to real residents until Direction and Legal obtain it.',
    },
  },

  rango: [0, 14],
  mayorEsMejor: true,
  cambioRelevante: null, // Anexo C: «cambio de categoría», sin umbral numérico
  estratoCuentaComoSustancial: true,
  vigenciaSemanas: 6,

  formula: { kind: 'SUM' },

  semaforoDerivado: true,
  puntosCorte: [
    { min: 0, max: 7, key: 'DESNUTRICION', label: { es: 'Desnutrición', en: 'Malnutrition' }, semaforo: 'RED' },
    { min: 8, max: 11, key: 'RIESGO', label: { es: 'Riesgo de desnutrición', en: 'At risk of malnutrition' }, semaforo: 'AMBER' },
    { min: 12, max: 14, key: 'NORMAL', label: { es: 'Estado normal', en: 'Normal status' }, semaforo: 'GREEN' },
  ],

  disparadores: [
    {
      sobre: 'total',
      op: 'lte',
      valor: 11,
      abreModulo: 'PLAN_DENSIFICACION',
      motivo: {
        es: 'MNA-SF igual o menor a 11 — recordatorio de 24 horas, cálculo de kcal/kg y g de proteína/kg, plan de densificación',
        en: 'MNA-SF 11 or less — 24-hour recall, kcal/kg and protein g/kg calculation, densification plan',
      },
    },
  ],

  reactivos: [
    item(
      'NUT-MNA-A',
      'En los últimos 3 meses, ¿ha comido menos por falta de apetito, problemas digestivos, o dificultad para masticar o tragar?',
      'In the last 3 months, have you eaten less because of loss of appetite, digestive problems, or chewing or swallowing difficulty?',
      [
        [0, 'Ha comido mucho menos', 'Has eaten much less'],
        [1, 'Ha comido algo menos', 'Has eaten somewhat less'],
        [2, 'Ha comido igual', 'Has eaten the same'],
      ],
    ),
    item('NUT-MNA-B', 'Pérdida de peso en los últimos 3 meses', 'Weight loss in the last 3 months', [
      [0, 'Más de 3 kg', 'More than 3 kg'],
      [1, 'No lo sabe', 'Does not know'],
      [2, 'Entre 1 y 3 kg', 'Between 1 and 3 kg'],
      [3, 'Sin pérdida de peso', 'No weight loss'],
    ]),
    item('NUT-MNA-C', 'Movilidad', 'Mobility', [
      [0, 'De la cama al sillón', 'Bed to chair'],
      [1, 'Se levanta pero no sale de la residencia', 'Gets up but does not leave the residence'],
      [2, 'Sale y se desplaza con normalidad', 'Goes out and moves about normally'],
    ]),
    item(
      'NUT-MNA-D',
      '¿Ha tenido una enfermedad aguda o una situación de estrés emocional en los últimos 3 meses?',
      'Have you had an acute illness or emotional stress in the last 3 months?',
      [
        [0, 'Sí', 'Yes'],
        [2, 'No', 'No'],
      ],
    ),
    item('NUT-MNA-E', 'Problemas neuropsicológicos', 'Neuropsychological problems', [
      [0, 'Demencia o depresión graves', 'Severe dementia or depression'],
      [1, 'Demencia leve', 'Mild dementia'],
      [2, 'Sin problemas', 'No problems'],
    ]),
    item(
      'NUT-MNA-F',
      'Índice de masa corporal (si no se puede calcular, usar circunferencia de pantorrilla)',
      'Body mass index (if it cannot be calculated, use calf circumference)',
      [
        [0, 'IMC menor a 19', 'BMI under 19', 'IMC_LT19'],
        [1, 'IMC de 19 a menos de 21', 'BMI 19 to under 21', 'IMC_19_21'],
        [2, 'IMC de 21 a menos de 23', 'BMI 21 to under 23', 'IMC_21_23'],
        [3, 'IMC de 23 o más', 'BMI 23 or more', 'IMC_GTE23'],
        [0, 'Alternativa — pantorrilla menor a 31 cm', 'Alternative — calf under 31 cm', 'PANT_LT31'],
        [3, 'Alternativa — pantorrilla de 31 cm o más', 'Alternative — calf 31 cm or more', 'PANT_GTE31'],
      ],
    ),
  ],
}
