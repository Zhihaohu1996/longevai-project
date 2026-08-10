/**
 * FES-I corta — Preocupación por caerse (7 reactivos, 7 a 28 puntos).
 *
 * F-01 Fisioterapia, Bloque 4.3. Conditional: it unfolds when the resident
 * answers "Sí" to FIS-ENT-02 ("¿Ha dejado de hacer algo que antes sí hacía,
 * por miedo a caerse?").
 *
 * ⚠ NO PUBLISHED THRESHOLD. Anexo C lists a "cambio sustancial" for SPPB,
 * gait speed, Tinetti, Barthel, GDS-15, MNA-SF, weight, calf circumference and
 * grip strength — FES-I is not among them. We therefore leave
 * `cambioRelevante` null rather than inventing a number: the whole module rests
 * on "cuando LongevAI afirma que un residente mejoró, hay un número y una
 * referencia detrás", and a threshold we made up would be exactly the kind of
 * unbacked claim that rule exists to prevent. The engine reports SIN_UMBRAL and
 * shows the trend instead of a verdict until Dirección Clínica supplies one.
 *
 * ⚠ PROVISIONAL wording. Licence terms for FES-I are not stated in Manual §10
 * and are among the items we asked Legal to confirm.
 *
 * Higher score = more concern = worse, so `mayorEsMejor` is false.
 */

const item = (id, es, en) => ({
  id,
  tipo: 'OPTION_SINGLE',
  texto: { es, en },
  opciones: [
    { valor: 1, label: { es: 'Nada preocupado', en: 'Not at all concerned' } },
    { valor: 2, label: { es: 'Algo preocupado', en: 'Somewhat concerned' } },
    { valor: 3, label: { es: 'Bastante preocupado', en: 'Fairly concerned' } },
    { valor: 4, label: { es: 'Muy preocupado', en: 'Very concerned' } },
  ],
})

export const FES_I = {
  clave: 'FES_I',
  version: 'v0-provisional',
  provisional: true,
  fuente: 'Kempen 2008 (versión corta)',
  idiomaVersionValidada: { lang: 'es', referencia: null },
  licencia: { tipo: 'POR_CONFIRMAR', estado: 'PENDIENTE', nota: 'Términos de uso no detallados en el Manual §10' },

  rango: [7, 28],
  mayorEsMejor: false,
  cambioRelevante: null, // sin umbral publicado en el Anexo C
  vigenciaSemanas: 4,

  formula: { kind: 'SUM' },

  semaforoDerivado: true,
  puntosCorte: [
    { min: 7, max: 10, key: 'BAJA', label: { es: 'Preocupación baja', en: 'Low concern' }, semaforo: 'GREEN' },
    { min: 11, max: 18, key: 'MODERADA', label: { es: 'Preocupación moderada', en: 'Moderate concern' }, semaforo: 'AMBER' },
    { min: 19, max: 28, key: 'ALTA', label: { es: 'Preocupación alta', en: 'High concern' }, semaforo: 'RED' },
  ],

  disparadores: [],

  reactivos: [
    item('FIS-FES-01', 'Vestirse y desvestirse', 'Getting dressed and undressed'),
    item('FIS-FES-02', 'Bañarse o ducharse', 'Taking a bath or shower'),
    item('FIS-FES-03', 'Sentarse y levantarse de una silla', 'Sitting down and getting up from a chair'),
    item('FIS-FES-04', 'Subir o bajar escaleras', 'Going up or down stairs'),
    item('FIS-FES-05', 'Alcanzar algo por encima de la cabeza o del suelo', 'Reaching for something above head height or off the floor'),
    item('FIS-FES-06', 'Caminar por una superficie inclinada o irregular', 'Walking on a slope or uneven surface'),
    item('FIS-FES-07', 'Salir a un evento social o acompañar a una visita', 'Going out to a social event or accompanying a visit'),
  ],
}
