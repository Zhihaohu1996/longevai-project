/**
 * EAT-10 — Cribado de disfagia, diez reactivos, 0 a 40 puntos.
 *
 * F-02 Nutrición, sección 3.4: «Se aplica siempre en la valoración basal y en el
 * cierre; en las intermedias sólo si hay disparador. Cada reactivo: 0 = ningún
 * problema, 4 = problema serio.»
 *
 * ⚠ LICENCIA POR CONFIRMAR. Manual §10: «uso libre en práctica clínica; verificar
 * uso comercial · confirmar antes del lanzamiento». Se declara PENDIENTE, igual
 * que MNA-SF, y la pantalla lo advierte — el bloqueo es de uso, no de contenido.
 *
 * ⚠ SIN UMBRAL DE CAMBIO. El Anexo C no lista EAT-10.
 *
 * Un solo punto de corte publicado, «3 o más = cribado positivo, abrir protocolo
 * de disfagia», que reaparece en la tabla de disparo cruzado del Manual §8
 * («EAT-10 igual o mayor a 3 → cambia la textura en el MRP de cocina, avisa a
 * enfermería y solicita valoración de deglución»). Dos bandas, no tres.
 */

const item = (id, es, en) => ({
  id,
  tipo: 'OPTION_SINGLE',
  texto: { es, en },
  // "Cada reactivo: 0 = ningún problema, 4 = problema serio."
  opciones: [
    { valor: 0, label: { es: '0 · ningún problema', en: '0 · no problem' } },
    { valor: 1, label: { es: '1', en: '1' } },
    { valor: 2, label: { es: '2', en: '2' } },
    { valor: 3, label: { es: '3', en: '3' } },
    { valor: 4, label: { es: '4 · problema serio', en: '4 · serious problem' } },
  ],
})

export const EAT_10 = {
  clave: 'EAT_10',
  version: 'v0-provisional',
  provisional: true,
  fuente: 'Belafsky 2008 · contenido operativo del cuadernillo F-02 §3.4',
  idiomaVersionValidada: { lang: 'es', referencia: null },
  licencia: {
    tipo: 'POR_CONFIRMAR',
    estado: 'PENDIENTE',
    titular: null,
    nota: {
      es: 'Uso libre en práctica clínica, pero el uso comercial está por verificar (Manual §10, «confirmar antes del lanzamiento»). Solicitado a Legal.',
      en: 'Free in clinical practice, but commercial use is yet to be verified (Manual §10, "confirm before launch"). Requested from Legal.',
    },
  },

  rango: [0, 40],
  mayorEsMejor: false,
  cambioRelevante: null, // el Anexo C no lista EAT-10
  vigenciaSemanas: 6,

  formula: { kind: 'SUM' },

  semaforoDerivado: true,
  puntosCorte: [
    { min: 0, max: 2, key: 'NEGATIVO', label: { es: 'Cribado negativo', en: 'Negative screen' }, semaforo: 'GREEN' },
    { min: 3, max: 40, key: 'POSITIVO', label: { es: 'Cribado positivo', en: 'Positive screen' }, semaforo: 'RED' },
  ],

  disparadores: [
    {
      sobre: 'total',
      op: 'gte',
      valor: 3,
      abreModulo: 'PROTOCOLO_DISFAGIA',
      motivo: {
        es: 'EAT-10 igual o mayor a 3 — abre protocolo de disfagia: prueba de deglución, textura IDDSI, postura segura y derivación',
        en: 'EAT-10 3 or more — opens the dysphagia protocol: swallow test, IDDSI texture, safe posture and referral',
      },
    },
  ],

  reactivos: [
    item('NUT-EAT-01', 'Mi problema para tragar me ha hecho bajar de peso', 'My swallowing problem has caused me to lose weight'),
    item(
      'NUT-EAT-02',
      'Mi problema para tragar me impide comer fuera de mi cuarto o acompañado',
      'My swallowing problem keeps me from eating outside my room or with company',
    ),
    item('NUT-EAT-03', 'Tragar líquidos me cuesta trabajo', 'Swallowing liquids takes effort'),
    item('NUT-EAT-04', 'Tragar alimentos sólidos me cuesta trabajo', 'Swallowing solid food takes effort'),
    item('NUT-EAT-05', 'Tragar pastillas me cuesta trabajo', 'Swallowing pills takes effort'),
    item('NUT-EAT-06', 'Me duele al tragar', 'Swallowing is painful'),
    item('NUT-EAT-07', 'Comer ya no me da el mismo gusto', 'Eating is no longer as enjoyable'),
    item('NUT-EAT-08', 'Siento que la comida se me queda atorada en la garganta', 'I feel food sticking in my throat'),
    item('NUT-EAT-09', 'Toso cuando como o bebo', 'I cough when I eat or drink'),
    item('NUT-EAT-10', 'Tragar me pone tenso o nervioso', 'Swallowing makes me tense or nervous'),
  ],
}
