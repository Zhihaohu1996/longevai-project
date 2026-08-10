/**
 * F-05 · Geriatría — «Complemento cuantitativo de la VGI».
 *
 * Cadencia: semanas 1 y 16 del ciclo, con corte intermedio en la semana 8.
 * Duración: 45 a 60 minutos — «es la única visita larga del ciclo y gobierna
 * las 15 siguientes».
 *
 * ⚠ ESTE FORMATO NO TIENE SIETE BLOQUES. El cuadernillo F-05 publica cuatro:
 * 0 Identificación, 3 Batería núcleo cuantitativa, 6 Cuadro de Prioridades y
 * 7 Alertas, firma y siguiente cita. No hay «Bloque 2 · Prioridades» porque
 * este formato ES el origen de las prioridades de todos los demás. No se
 * añadieron los bloques faltantes: el formato se implementa como está escrito.
 *
 * «Lo que este formato agrega es el número. Sin el puntaje, no se puede
 * graficar en la semana 8, no se puede comparar en la semana 16 y no se puede
 * demostrar mejora.» Por eso la batería se captura como puntaje por dominio y
 * no reactivo por reactivo: el cuadernillo publica el instrumento, el rango y
 * la interpretación de cada dominio, pero no sus reactivos. Donde el catálogo
 * sí tiene el instrumento completo (Barthel, Lawton, SPPB, Tinetti, GDS-15) la
 * pantalla ofrece además capturarlo por reactivos y que el motor calcule el
 * total — ✚ añadido nuestro, marcado en pantalla, para evitar errores de
 * transcripción; nunca sustituye la captura directa del puntaje.
 *
 * ⚠ PROVISIONAL.
 */

const op = (valor, es, en) => ({ valor, label: { es, en } })

/** Una fila de la batería núcleo. `escala` la enlaza al catálogo cuando existe. */
const dominio = (d) => ({ tipo: 'DOMINIO', ...d })

export const F05 = {
  clave: 'F-05',
  version: 'v0-provisional',
  provisional: true,
  titulo: { es: 'Geriatría', en: 'Geriatrics' },
  subtitulo: { es: 'Complemento cuantitativo de la VGI', en: 'Quantitative complement to the VGI' },
  duracion: { es: '45 a 60 min · la única visita larga del ciclo', en: '45 to 60 min · the only long visit of the cycle' },
  cadencia: {
    semanas: [1, 8, 16],
    nota: { es: 'semanas 1 y 16 · corte intermedio en la 8', en: 'weeks 1 and 16 · intermediate cut at week 8' },
  },

  bloques: [
    /* ── 0 ─────────────────────────────────────────────────────────────── */
    {
      n: 0,
      clave: 'IDENTIFICACION',
      titulo: { es: 'Identificación (autollenado por el sistema)', en: 'Identification (auto-filled by the system)' },
      minutos: 0,
      llenaPor: 'SISTEMA',
      soloLectura: true,
      nota: { es: 'Autollenado por el sistema. Timestamp automático.', en: 'Auto-filled by the system. Automatic timestamp.' },
      campos: [
        { clave: 'residente', label: { es: 'Residente', en: 'Resident' } },
        { clave: 'expediente', label: { es: 'Expediente', en: 'Record no.' } },
        { clave: 'cicloSemana', label: { es: 'Ciclo / Semana', en: 'Cycle / Week' } },
        { clave: 'fechaHora', label: { es: 'Fecha y hora', en: 'Date and time' } },
        { clave: 'profesional', label: { es: 'Profesional', en: 'Professional' } },
        { clave: 'cedula', label: { es: 'Cédula profesional', en: 'Professional licence' } },
        { clave: 'sede', label: { es: 'Sede', en: 'Site' } },
        { clave: 'tipoVisita', label: { es: 'Tipo de visita', en: 'Visit type' } },
      ],
    },

    /* ── 3 ─────────────────────────────────────────────────────────────── */
    {
      n: 3,
      clave: 'BATERIA',
      titulo: { es: 'Batería núcleo cuantitativa', en: 'Quantitative core battery' },
      // El cuadernillo de F-05 publica una DURACIÓN total («45 a 60 minutos»,
      // p.1) y ningún minutaje por bloque: su encabezado, en p.2, es sólo
      // «Bloque 3 · Batería núcleo cuantitativa». Los «35–45» que estaban aquí
      // no salían de ninguna parte. El único minutaje por bloque publicado es
      // la columna «Min» de la anatomía del Manual §3 (p.5), que da 8-10 para
      // el bloque 3.
      minutos: [8, 10],
      llenaPor: 'ESPECIALISTA',
      tipoSeccion: 'BATERIA_CUANTITATIVA',
      nota: {
        es: 'La VGI narrativa que ya elabora la geriatra no se sustituye: es la que da sentido clínico al caso. Lo que este formato agrega es el número.',
        en: 'The narrative VGI the geriatrician already writes is not replaced: it is what gives the case its clinical meaning. What this form adds is the number.',
      },
      regla: {
        es: 'La VGI no se puede firmar si algún campo de este bloque queda vacío. Si un dato no se puede obtener, se elige «no medible» y se registra el motivo.',
        en: 'The VGI cannot be signed if any field in this block is left empty. If a datum cannot be obtained, "not measurable" is chosen and the reason is recorded.',
      },
      dominios: [
        dominio({
          id: 'GER-BAT-01',
          dominio: { es: 'Funcional básico', en: 'Basic functional' },
          instrumento: { es: 'Índice de Barthel', en: 'Barthel Index' },
          rango: [0, 100],
          paso: 5,
          interpretacion: {
            es: 'Menos de 60 dependencia severa · 60-90 moderada · más de 90 leve',
            en: 'Under 60 severe dependence · 60-90 moderate · over 90 mild',
          },
          escala: 'BARTHEL',
        }),
        dominio({
          id: 'GER-BAT-02',
          dominio: { es: 'Funcional instrumental', en: 'Instrumental functional' },
          instrumento: { es: 'Lawton-Brody', en: 'Lawton-Brody' },
          rango: [0, 8],
          paso: 1,
          interpretacion: { es: 'A menor puntaje, mayor dependencia', en: 'The lower the score, the greater the dependence' },
          escala: 'LAWTON',
        }),
        dominio({
          id: 'GER-BAT-03',
          dominio: { es: 'Cognitivo', en: 'Cognitive' },
          instrumento: { es: 'Mini-Cog o MoCA', en: 'Mini-Cog or MoCA' },
          rango: null,
          interpretacion: { es: '0-5 / 0-30 · Mini-Cog menor a 3, cribado positivo', en: '0-5 / 0-30 · Mini-Cog under 3, positive screen' },
          bloqueado: {
            motivo: {
              es: 'Mini-Cog© requiere permiso para uso en producto comercial y MoCA exige certificar al aplicador (Manual §10). La decisión pendiente 3 —sustituir MMSE por MoCA o Mini-Cog— está con Geriatría. Mientras tanto sólo se puede registrar «no medible» con este motivo.',
              en: 'Mini-Cog© requires permission for commercial-product use and MoCA requires rater certification (Manual §10). Pending decision 3 — replacing MMSE with MoCA or Mini-Cog — sits with Geriatrics. Until then only "not measurable" with this reason can be recorded.',
            },
          },
        }),
        dominio({
          id: 'GER-BAT-04',
          dominio: { es: 'Marcha', en: 'Gait' },
          instrumento: { es: 'Velocidad de marcha 4 m', en: '4 m gait speed' },
          // Verificado por coordenadas de glifo (05_05 p.2, fila y=1707): la
          // celda de la columna «Rango» contiene sólo «m/s» — una UNIDAD. El
          // único número publicado de esta fila es el 0.8 de la interpretación.
          // El [0, 3] anterior era nuestro, no estaba marcado, y encima la
          // pantalla lo rechazaba con «Fuera del rango publicado», atribuyendo
          // a Dirección una cota que nunca publicó.
          rango: null,
          paso: 0.01,
          unidad: 'm/s',
          interpretacion: { es: 'Menos de 0.8 m/s: marcador de fragilidad', en: 'Under 0.8 m/s: frailty marker' },
          umbralPublicado: 0.8,
        }),
        dominio({
          id: 'GER-BAT-05',
          dominio: { es: 'Desempeño físico', en: 'Physical performance' },
          instrumento: { es: 'SPPB', en: 'SPPB' },
          rango: [0, 12],
          paso: 1,
          interpretacion: { es: '6 o menos: limitación moderada a grave', en: '6 or less: moderate to severe limitation' },
          escala: 'SPPB',
        }),
        dominio({
          id: 'GER-BAT-06',
          dominio: { es: 'Equilibrio y caídas', en: 'Balance and falls' },
          instrumento: { es: 'Tinetti POMA', en: 'Tinetti POMA' },
          rango: [0, 28],
          paso: 1,
          interpretacion: { es: 'Menos de 19: riesgo alto', en: 'Under 19: high risk' },
          escala: 'TINETTI_POMA',
        }),
        dominio({
          id: 'GER-BAT-07',
          dominio: { es: 'Nutricional', en: 'Nutritional' },
          instrumento: { es: 'MNA-SF + antropometría completa', en: 'MNA-SF + full anthropometry' },
          rango: [0, 14],
          paso: 1,
          interpretacion: { es: '8-11 riesgo · 7 o menos desnutrición', en: '8-11 at risk · 7 or less malnutrition' },
          bloqueado: {
            motivo: {
              es: 'MNA-SF es marca registrada de Nestlé: el uso clínico es gratuito respetando formato y atribución, pero incorporarlo a un software requiere autorización por escrito (Manual §10, decisión pendiente 2). Solicitada a Dirección y Legal.',
              en: 'MNA-SF is a Nestlé trademark: clinical use is free respecting format and attribution, but embedding it in software requires written authorisation (Manual §10, pending decision 2). Requested from Direction and Legal.',
            },
          },
        }),
        dominio({
          id: 'GER-BAT-08',
          dominio: { es: 'Sarcopenia', en: 'Sarcopenia' },
          instrumento: { es: 'SARC-F + prensión + pantorrilla', en: 'SARC-F + grip + calf' },
          rango: [0, 10],
          paso: 1,
          interpretacion: { es: '4 o más: sospecha', en: '4 or more: suspicion' },
          umbralPublicado: 4,
          avisoParcial: {
            es: 'El cuadernillo publica el rango y el corte de SARC-F pero no sus cinco reactivos, así que se captura el puntaje. La prensión requiere un dinamómetro calibrado, cuya adquisición está solicitada a Operaciones.',
            en: 'The booklet publishes SARC-F’s range and cut-off but not its five items, so the score is captured. Grip strength requires a calibrated dynamometer, whose purchase is requested from Operations.',
          },
        }),
        dominio({
          id: 'GER-BAT-09',
          dominio: { es: 'Afectivo', en: 'Affective' },
          instrumento: { es: 'GDS-15', en: 'GDS-15' },
          rango: [0, 15],
          paso: 1,
          interpretacion: { es: '5 o más: probable depresión', en: '5 or more: probable depression' },
          escala: 'GDS_15',
        }),
        dominio({
          id: 'GER-BAT-10',
          dominio: { es: 'Comorbilidad', en: 'Comorbidity' },
          instrumento: { es: 'Índice de Charlson', en: 'Charlson index' },
          rango: null,
          interpretacion: { es: 'Ajusta el realismo de las metas', en: 'Adjusts how realistic the goals are' },
          avisoParcial: {
            es: 'El cuadernillo no publica el rango ni las condiciones ponderadas de Charlson. Se captura el índice como número entero sin validación de rango, y queda pendiente que Geriatría fije la versión y el rango en la base maestra.',
            en: 'The booklet publishes neither Charlson’s range nor its weighted conditions. The index is captured as a whole number with no range validation, pending Geriatrics fixing the version and range in the master base.',
          },
        }),
        dominio({
          id: 'GER-BAT-11',
          dominio: { es: 'Fármacos', en: 'Medication' },
          instrumento: { es: 'Conteo + STOPP/START', en: 'Count + STOPP/START' },
          rango: null,
          interpretacion: { es: '5 o más: polifarmacia', en: '5 or more: polypharmacy' },
          // Sin bandera `derivado`: nada calculaba ese conteo. F-05 marca el
          // autollenado explícitamente donde lo hay (Bloque 0, Evidencia,
          // Semáforo, GER-CIERRE-01) y esta fila NO es uno de esos sitios —
          // su columna «Instrumento obligatorio» dice «Conteo + STOPP/START»
          // y la de «Rango» está vacía (05_05 p.2, fila y=1971).
          avisoParcial: {
            es: 'El conteo se captura a mano: el cuadernillo no publica que el sistema lo derive, y la plataforma no lo calcula. La revisión STOPP/START no está implementada: el conjunto de criterios tiene derechos de autor y la autorización está solicitada a Legal.',
            en: 'The count is captured by hand: the booklet does not publish it as system-derived, and the platform does not compute it. The STOPP/START review is not implemented: the criteria set is copyrighted and authorisation is requested from Legal.',
          },
        }),
        dominio({
          id: 'GER-BAT-12',
          dominio: { es: 'Cuidador', en: 'Caregiver' },
          instrumento: { es: 'Zarit abreviado', en: 'Abbreviated Zarit' },
          rango: null,
          interpretacion: { es: 'Sobrecarga del cuidador familiar', en: 'Family caregiver burden' },
          bloqueado: {
            motivo: {
              es: '✚ Observación nuestra, no del cuadernillo: un puntaje de Zarit es dato personal de un familiar, no del residente, y el consentimiento LFPDPPP que maneja la plataforma cubre sólo al residente. Antes de capturarlo hace falta la opinión de Legal sobre la base de licitud y sobre dónde vive el dato.',
              en: '✚ Our observation, not the booklet’s: a Zarit score is personal data about a family member, not about the resident, and the LFPDPPP consent the platform handles covers only the resident. Legal’s opinion on the lawful basis and on where the datum lives is needed before capturing it.',
            },
          },
        }),
      ],
    },

    /* ── 6 ─────────────────────────────────────────────────────────────── */
    {
      n: 6,
      clave: 'PRIORIDADES',
      titulo: { es: 'Cuadro de Prioridades — la salida más importante de todo el sistema', en: 'Cuadro de Prioridades — the most important output of the whole system' },
      subtitulo: { es: 'la salida más importante de todo el sistema', en: 'the most important output of the whole system' },
      // Anatomía del Manual §3 (p.5), fila «6 · Plan ejecutable»: 8-10. Los
      // «8–12» anteriores eran nuestros.
      minutos: [8, 10],
      llenaPor: 'ESPECIALISTA',
      tipoSeccion: 'CUADRO_PRIORIDADES',
      maximoProblemas: 5,
      nota: {
        es: 'Máximo 5 problemas. Al firmar, el sistema notifica a cada especialista su problema asignado y precarga el Bloque 2 de su formato. Ningún especialista puede abrir su formato de la semana 2 antes de que esto esté firmado.',
        en: 'Maximum 5 problems. On signing, the system notifies each specialist of their assigned problem and preloads Block 2 of their form. No specialist can open their week-2 form before this is signed.',
      },
      voz: {
        id: 'GER-VOZ-01',
        texto: { es: 'Voz del residente: su objetivo, en sus palabras', en: 'Resident’s voice: their goal, in their own words' },
        ayuda: {
          es: 'Campo obligatorio. Se imprime en el informe a la familia y encabeza el plan de todos los especialistas. En la VGI real, esa frase fue «quiero salir de aquí caminando», y es la que ordena todo el ciclo.',
          en: 'Mandatory field. It is printed in the family report and heads every specialist’s plan. In the real VGI that phrase was "I want to walk out of here", and it is what orders the whole cycle.',
        },
      },
    },

    /* ── 7 ─────────────────────────────────────────────────────────────── */
    {
      n: 7,
      clave: 'ALERTAS',
      titulo: { es: 'Alertas, firma y siguiente cita', en: 'Alerts, signature and next appointment' },
      minutos: 2,
      llenaPor: 'ESPECIALISTA',
      reactivos: [
        {
          id: 'GER-ALERT-01',
          tipo: 'OPTION_SINGLE',
          texto: { es: 'Nivel de alerta que deja este residente para el equipo', en: 'Alert level this resident leaves for the team' },
          opciones: [
            op('VERDE', 'Verde — sin cambios, continuar', 'Green — no changes, continue'),
            op('AMARILLO', 'Amarillo — vigilar, revisar en Morning Briefing', 'Amber — monitor, review at the Morning Briefing'),
            op('ROJO', 'Rojo — acción en menos de 24 h', 'Red — action within 24 h'),
          ],
        },
        {
          id: 'GER-ALERT-02',
          tipo: 'CHIP_MULTI',
          texto: { es: 'Notificar a', en: 'Notify' },
          opciones: [
            op('GERIATRIA', 'Geriatría', 'Geriatrics'),
            op('MEDICO_FAMILIAR', 'Médico familiar', 'Family physician'),
            op('GERONTOLOGA', 'Gerontóloga', 'Gerontologist'),
            op('ENFERMERIA', 'Enfermería', 'Nursing'),
            op('NUTRICION', 'Nutrición', 'Nutrition'),
            op('PSICOLOGIA', 'Psicología', 'Psychology'),
            op('FISIOTERAPIA', 'Fisioterapia', 'Physiotherapy'),
            op('FAMILIA', 'Familia', 'Family'),
          ],
        },
        {
          id: 'GER-ALERT-03',
          tipo: 'OPTION_SINGLE',
          texto: {
            es: '¿Este hallazgo obliga a adelantar la valoración de otro especialista?',
            en: 'Does this finding require bringing forward another specialist’s assessment?',
          },
          opciones: [op('NO', 'No', 'No'), op('SI', 'Sí', 'Yes')],
        },
        {
          id: 'GER-ALERT-03b', nuestro: ['id', 'frases'],
          tipo: 'TEXT',
          texto: { es: '¿Cuál y para cuándo?', en: 'Which one and by when?' },
          muestraSi: { campo: 'GER-ALERT-03', igual: 'SI' },
          frasesSugeridas: [
            { es: 'Fisioterapia, dentro de 72 horas', en: 'Physiotherapy, within 72 hours' },
            { es: 'Nutrición, en la semana en curso', en: 'Nutrition, within the current week' },
            { es: 'Psicología, el mismo día', en: 'Psychology, the same day' },
            { es: 'Médico familiar, en menos de 24 horas', en: 'Family physician, within 24 hours' },
          ],
        },
        {
          id: 'GER-CIERRE-01',
          tipo: 'FECHA_DERIVADA',
          texto: { es: 'Fecha de la próxima visita programada', en: 'Date of the next scheduled visit' },
          // §11 publica las semanas de esta disciplina y el ciclo del residente da la
          // fecha de inicio: la fecha sale de ahí, no de una decisión pendiente.
          // La pantalla lleva la nota de la decisión 1 porque el anclaje a
          // semanas todavía está a revisión de Dirección Clínica.
          derivado: 'PROXIMA_VISITA',
          },
      ],
      firma: {
        campos: { es: 'Nombre y cédula · sello / validación digital LongevAI · timestamp automático', en: 'Name and licence · LongevAI digital seal / validation · automatic timestamp' },
        pendiente: {
          es: 'La firma no está habilitada. Firmar la VGI es un evento inmutable y atribuido, y falta que Dirección y Legal definan si exige cédula profesional capturada y si una VGI firmada puede enmendarse alguna vez.',
          en: 'Signing is not enabled. Signing the VGI is an immutable, attributed event, and Direction and Legal have yet to define whether it requires a captured professional licence number and whether a signed VGI may ever be amended.',
        },
      },
    },
  ],
}
