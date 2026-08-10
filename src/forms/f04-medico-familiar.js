/**
 * F-04 · Médico Familiar — «Ronda clínica semanal».
 *
 * Cadencia: todas las semanas del ciclo; visita ampliada cada 4 semanas.
 * Duración: 10 minutos por residente; visita ampliada 20 minutos.
 *
 * "Es la visita más frecuente del ciclo, por eso es la más corta y la más
 * estructurada. Formato de ronda, no de consulta completa." That is why block 3
 * is a fixed ten-point list rather than a battery of scales — and why the two
 * things the system can work out for itself (MED-06 and MED-07b) are rendered
 * as derived panels the physician reads, not as questions.
 *
 * ⚠ PROVISIONAL wording.
 */

const op = (valor, es, en) => ({ valor, label: { es, en } })

export const F04 = {
  clave: 'F-04',
  version: 'v0-provisional',
  provisional: true,
  titulo: { es: 'Médico Familiar', en: 'Family Physician' },
  subtitulo: { es: 'Ronda clínica semanal', en: 'Weekly clinical round' },
  duracion: { es: '10 min por residente · visita ampliada 20 min', en: '10 min per resident · expanded visit 20 min' },
  cadencia: {
    semanas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
    nota: { es: 'todas las semanas · visita ampliada cada 4', en: 'every week · expanded visit every 4' },
  },

  bloques: [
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

    {
      n: 1,
      clave: 'CONTEXTO',
      titulo: { es: 'Contexto precargado', en: 'Preloaded context' },
      minutos: 0,
      llenaPor: 'SISTEMA',
      soloLectura: true,
      filas: [
        { vivo: 'SIGNOS_7D', dato: { es: 'Signos vitales de los últimos 7 días con gráfica', en: 'Last 7 days of vital signs with a chart' }, fuente: { es: 'Enfermería', en: 'Nursing' }, fuenteEsNuestra: true, disponible: true },
        { vivo: 'EVENTOS', dato: { es: 'Eventos registrados', en: 'Recorded events' }, fuente: { es: 'Registro de eventos', en: 'Event registry' }, fuenteEsNuestra: true, disponible: true },
        // Una sola fila, como la publica el cuadernillo: «Medicación activa con
        // alertas de interacción». Estaba partida en dos —«Medicación activa» y
        // «Alertas de interacción sobre la medicación activa»—, lo que subía a
        // siete el conteo de un bloque que publica seis, y la pantalla llamaba
        // «filas publicadas» a las siete.
        {
          vivo: 'MEDICACION',
          dato: { es: 'Medicación activa con alertas de interacción', en: 'Active medication with interaction alerts' },
          fuente: { es: 'Módulo de medicación', en: 'Medication module' }, fuenteEsNuestra: true,
          disponible: 'PARCIAL',
          falta: { es: 'El motor de conflictos cubre reglas propias; falta la base de interacciones farmacológicas', en: 'The conflict engine covers our own rules; the drug-interaction database is missing' },
        },
        {
          dato: { es: 'Resultados de laboratorio pendientes y recibidos', en: 'Pending and received lab results' },
          fuente: { es: 'Laboratorio', en: 'Laboratory' }, fuenteEsNuestra: true,
          disponible: false,
          falta: { es: 'No hay módulo de laboratorio', en: 'There is no laboratory module' },
        },
        {
          dato: { es: 'Problemas de la VGI asignados a medicina', en: 'VGI problems assigned to medicine' },
          fuente: { es: 'Cuadro de Prioridades', en: 'Cuadro de Prioridades' }, fuenteEsNuestra: true,
          disponible: false,
          falta: { es: 'Pendiente del modelo del Cuadro de Prioridades (Geriatría)', en: 'Pending the Cuadro de Prioridades model (Geriatrics)' },
        },
        {
          dato: { es: 'Notas de los otros especialistas desde la última ronda', en: 'Other specialists’ notes since the last round' },
          vivo: 'NOTAS',
          fuente: { es: 'Notas del equipo', en: 'Team notes' }, fuenteEsNuestra: true,
          disponible: 'PARCIAL',
          falta: { es: 'Las notas existen; falta el corte «desde la última ronda», que depende de persistir las valoraciones', en: 'Notes exist; the "since the last round" cut-off depends on persisting assessments' },
        },
      ],
    },

    {
      n: 2,
      clave: 'PRIORIDADES',
      titulo: { es: 'Problema(s) asignado(s) por Geriatría (sólo lectura)', en: 'Problem(s) assigned by Geriatrics (read-only)' },
      minutos: 1,
      llenaPor: 'SISTEMA',
      soloLectura: true,
      bloqueado: {
        motivo: {
          es: 'Pendiente de la VGI firmada (semana 1). El modelo del Cuadro de Prioridades y su catálogo cerrado de problemas están solicitados a Geriatría y a Dirección.',
          en: 'Pending the signed VGI (week 1). The Cuadro de Prioridades model and its closed problem catalog are requested from Geriatrics and Direction.',
        },
      },
    },

    {
      n: 3,
      clave: 'RONDA',
      titulo: { es: 'Ronda semanal — lista de 10 puntos', en: 'Weekly round — ten-point list' },
      // Los «10 minutos» que estaban aquí son la DURACIÓN de la visita entera
      // («10 minutos por residente», p.1), no el presupuesto de este bloque:
      // ponerlos en el encabezado del Bloque 3 decía que la ronda se come
      // sola la visita completa. El único minutaje por bloque publicado es la
      // columna «Min» de la anatomía del Manual §3 (p.5), fila 3: 8-10.
      minutos: [8, 10],
      llenaPor: 'ESPECIALISTA',
      nota: {
        es: 'Formato de ronda, no de consulta completa.',
        en: 'A round format, not a full consultation.',
      },
      secciones: [
        {
          titulo: { es: '1 · Signos vitales y tendencia', en: '1 · Vital signs and trend' },
          nota: {
            es: 'La toma de pie es obligatoria en residentes con riesgo de caídas o que reciben antihipertensivos, alfabloqueadores o psicofármacos.',
            en: 'The standing reading is mandatory for residents at fall risk or on antihypertensives, alpha-blockers or psychotropics.',
          },
          reactivos: [
            { id: 'MED-01a', nuestro: ['id', 'rango'], tipo: 'NUMBER', texto: { es: 'TA sentado — sistólica', en: 'Seated BP — systolic' }, unidad: 'mmHg', rango: [50, 260], paso: 1 },
            { id: 'MED-01b', nuestro: ['id', 'rango'], tipo: 'NUMBER', texto: { es: 'TA sentado — diastólica', en: 'Seated BP — diastolic' }, unidad: 'mmHg', rango: [20, 160], paso: 1 },
            { id: 'MED-01c', nuestro: ['id', 'rango'], tipo: 'NUMBER', texto: { es: 'TA de pie — sistólica', en: 'Standing BP — systolic' }, unidad: 'mmHg', rango: [50, 260], paso: 1 },
            { id: 'MED-01d', nuestro: ['id', 'rango'], tipo: 'NUMBER', texto: { es: 'TA de pie — diastólica', en: 'Standing BP — diastolic' }, unidad: 'mmHg', rango: [20, 160], paso: 1 },
            { id: 'MED-01e', nuestro: ['id', 'rango'], tipo: 'NUMBER', texto: { es: 'Frecuencia cardiaca', en: 'Heart rate' }, unidad: 'lpm', rango: [20, 220], paso: 1 },
            { id: 'MED-01f', nuestro: ['id', 'rango'], tipo: 'NUMBER', texto: { es: 'SpO₂', en: 'SpO₂' }, unidad: '%', rango: [50, 100], paso: 1 },
            { id: 'MED-01g', nuestro: ['id', 'rango'], tipo: 'NUMBER', texto: { es: 'Temperatura', en: 'Temperature' }, unidad: '°C', rango: [30, 43], paso: 0.1 },
            {
              id: 'MED-01h', nuestro: ['id'],
              tipo: 'OPTION_SINGLE',
              texto: { es: 'Interpretación', en: 'Interpretation' },
              opciones: [
                op('DENTRO_DE_META', 'Dentro de meta', 'Within target'),
                op('FUERA_DE_META', 'Fuera de meta', 'Outside target'),
                op('HIPOTENSION_ORTOSTATICA', 'Hipotensión ortostática presente', 'Orthostatic hypotension present'),
              ],
            },
          ],
        },
        {
          titulo: { es: '2 · Eventos desde la última ronda', en: '2 · Events since the last round' },
          reactivos: [
            {
              id: 'MED-02',
              tipo: 'CHIP_MULTI',
              texto: { es: 'Eventos', en: 'Events' },
              opciones: [
                { ...op('NINGUNO', 'Ninguno', 'None'), exclusivo: true },
                op('CAIDA', 'Caída', 'Fall'),
                op('FIEBRE', 'Fiebre', 'Fever'),
                op('HOSPITALIZACION', 'Hospitalización', 'Hospitalisation'),
                op('CONDUCTUAL', 'Cambio conductual', 'Behavioural change'),
                op('SANGRADO', 'Sangrado', 'Bleeding'),
                op('ATRAGANTAMIENTO', 'Atragantamiento', 'Choking'),
                op('OTRO', 'Otro', 'Other'),
              ],
            },
          ],
        },
        {
          titulo: { es: '3 · Dolor', en: '3 · Pain' },
          reactivos: [
            {
              id: 'MED-03',
              tipo: 'SCALE_0_10',
              texto: { es: 'Dolor — intensidad de hoy', en: 'Pain — today’s intensity' },
            },
            {
              id: 'MED-03b',
              tipo: 'CHIP_MULTI',
              texto: {
                es: 'Si el residente no puede autorreportar (demencia avanzada), escala observacional',
                en: 'If the resident cannot self-report (advanced dementia), observational scale',
              },
              opciones: [
                op('RESPIRACION', 'Respiración alterada', 'Altered breathing'),
                op('VOCALIZACION', 'Vocalización negativa', 'Negative vocalisation'),
                op('EXPRESION', 'Expresión facial de dolor', 'Facial expression of pain'),
                op('LENGUAJE', 'Lenguaje corporal tenso', 'Tense body language'),
                op('NO_CONSUELA', 'No se consuela', 'Cannot be consoled'),
              ],
            },
            {
              id: 'MED-03c', nuestro: ['id'],
              tipo: 'NUMBER',
              texto: { es: 'Escala observacional de dolor', en: 'Observational pain score' },
              unidad: '/ 10',
              rango: [0, 10],
              paso: 1,
              ayuda: {
                es: 'El cuadernillo no publica el valor de cada signo, por lo que el total se captura y no se deriva. Solicitado a Dirección Clínica junto con la escala observacional definitiva.',
                en: 'The booklet does not publish a value per sign, so the total is captured rather than derived. Requested from the Clinical Director together with the definitive observational scale.',
              },
            },
          ],
        },
        {
          titulo: { es: '4 · Piel e integridad cutánea', en: '4 · Skin and skin integrity' },
          reactivos: [
            {
              id: 'MED-04',
              tipo: 'CHIP_MULTI',
              texto: { es: 'Hallazgos', en: 'Findings' },
              opciones: [
                { ...op('INTEGRA', 'Íntegra', 'Intact'), exclusivo: true },
                op('ENROJECIMIENTO', 'Enrojecimiento que no blanquea', 'Non-blanching redness'),
                op('ULCERA', 'Úlcera por presión', 'Pressure ulcer'),
                op('HERIDA_QX', 'Herida quirúrgica', 'Surgical wound'),
                op('LESION_CAIDA', 'Lesión por caída', 'Fall injury'),
              ],
            },
            {
              id: 'MED-04b', nuestro: ['id'],
              tipo: 'TEXT',
              texto: { es: 'Localización y estadio', en: 'Location and stage' },
              filas: 2,
              maxLargo: 300,
              pendiente: {
                es: 'La escala institucional única de riesgo de úlceras por presión (decisión pendiente 7, Enfermería) definirá el estadiaje; por ahora es texto libre.',
                en: 'The single institutional pressure-ulcer risk scale (pending decision 7, Nursing) will define staging; for now this is free text.',
              },
            },
          ],
        },
        {
          titulo: { es: '5 · Función intestinal y urinaria', en: '5 · Bowel and urinary function' },
          reactivos: [
            {
              id: 'MED-05',
              tipo: 'CHIP_MULTI',
              texto: { es: 'Hallazgos', en: 'Findings' },
              opciones: [
                { ...op('SIN_CAMBIOS', 'Sin cambios', 'No changes'), exclusivo: true },
                op('ESTRENIMIENTO', 'Estreñimiento', 'Constipation'),
                op('DIARREA', 'Diarrea', 'Diarrhoea'),
                op('RETENCION', 'Retención urinaria', 'Urinary retention'),
                op('INCONTINENCIA', 'Incontinencia nueva', 'New incontinence'),
                op('SINTOMAS_URINARIOS', 'Síntomas urinarios', 'Urinary symptoms'),
              ],
            },
          ],
        },
        {
          titulo: { es: '6 y 7b · Lo que el sistema calcula solo', en: '6 and 7b · What the system works out on its own' },
          tipoSeccion: 'REVISION_AUTOMATICA',
        },
        {
          titulo: { es: '7 · Revisión de medicamentos', en: '7 · Medication review' },
          reactivos: [
            {
              id: 'MED-07',
              tipo: 'OPTION_SINGLE',
              texto: { es: 'Decisión sobre la medicación', en: 'Medication decision' },
              opciones: [
                op('SIN_CAMBIOS', 'Sin cambios', 'No changes'),
                op('AJUSTE_DOSIS', 'Ajuste de dosis', 'Dose adjustment'),
                op('SUSPENSION', 'Suspensión (desprescripción)', 'Discontinuation (deprescribing)'),
                op('ALTA_NUEVO', 'Alta de fármaco nuevo', 'New drug started'),
              ],
            },
            {
              id: 'MED-07c', nuestro: ['id'],
              tipo: 'TEXT',
              texto: { es: 'Fármaco y motivo del cambio', en: 'Drug and reason for the change' },
              ayuda: { es: 'Obligatorio cuando hay cambio.', en: 'Mandatory when there is a change.' },
              muestraSiDistinto: { campo: 'MED-07', de: 'SIN_CAMBIOS' },
              filas: 2,
              maxLargo: 300,
            },
          ],
        },
        {
          titulo: { es: '8, 9 y 10 · Estado, pendientes y decisión', en: '8, 9 and 10 · Status, pendings and decision' },
          reactivos: [
            {
              id: 'MED-08',
              tipo: 'OPTION_SINGLE',
              texto: { es: 'Estado de los problemas de la VGI asignados a medicina', en: 'Status of the VGI problems assigned to medicine' },
              opciones: [
                op('RESUELTO', 'Resuelto', 'Resolved'),
                op('MEJORADO', 'Mejorado', 'Improved'),
                op('ESTABLE', 'Estable', 'Stable'),
                op('DETERIORADO', 'Deteriorado', 'Deteriorated'),
              ],
            },
            {
              id: 'MED-09',
              tipo: 'CHIP_MULTI',
              texto: { es: 'Pendientes: estudios, vacunas, interconsultas', en: 'Pendings: studies, vaccines, consults' },
              opciones: [
                { ...op('SIN_PENDIENTES', 'Sin pendientes', 'None pending'), exclusivo: true },
                op('LABORATORIO', 'Laboratorio', 'Laboratory'),
                op('GABINETE', 'Gabinete', 'Imaging'),
                op('VACUNA', 'Vacuna', 'Vaccine'),
                op('INTERCONSULTA', 'Interconsulta', 'Consult'),
                op('RESULTADO', 'Resultado por revisar', 'Result to review'),
              ],
            },
            {
              id: 'MED-09b', nuestro: ['id'],
              tipo: 'TEXT',
              texto: { es: 'Cuál y fecha compromiso', en: 'Which one and committed date' },
              filas: 2,
              maxLargo: 300,
            },
            {
              id: 'MED-10',
              tipo: 'OPTION_SINGLE',
              texto: { es: 'Decisión de la ronda', en: 'Round decision' },
              opciones: [
                op('CONTINUAR_IGUAL', 'Continuar igual', 'Continue unchanged'),
                op('AJUSTAR_PLAN', 'Ajustar plan', 'Adjust the plan'),
                op('ESCALAR_GERIATRIA', 'Escalar a geriatría', 'Escalate to geriatrics'),
                op('DERIVAR_URGENCIAS', 'Derivar a urgencias', 'Refer to emergency'),
                op('JUNTA_INTERDISCIPLINARIA', 'Convocar junta interdisciplinaria', 'Convene an interdisciplinary meeting'),
              ],
            },
          ],
        },
      ],
    },

    {
      // Sin número, y sin minutaje propio.
      //
      // El cuadernillo encabeza esta sección «Visita ampliada (cada 4 semanas)»
      // (p.4, y=234.00) — el único encabezado del documento SIN el prefijo
      // «Bloque N ·» que llevan todos los demás («Bloque 0 · Identificación…»,
      // «Bloque 1 · Contexto precargado», «Bloque 3 · Ronda semanal…»,
      // «Bloque 7 · Alertas, firma y siguiente cita»). Llamarla «Bloque 4» era
      // nuestro, y encima chocaba: en la anatomía del Manual §3 el bloque 4 es
      // «Condicionales», que es otra cosa.
      //
      // Los «0–10 min» tampoco están publicados. Lo que el cuadernillo publica
      // es la duración de la visita completa —«Visita ampliada: 20 minutos»,
      // p.1— y eso ya lo dice la nota de abajo.
      clave: 'AMPLIADA',
      titulo: { es: 'Visita ampliada (cada 4 semanas)', en: 'Expanded visit (every 4 weeks)' },
      llenaPor: 'ESPECIALISTA',
      nota: {
        es: 'El cuadernillo dice «visita ampliada cada 4 semanas» y el calendario maestro del Manual §11 sólo rotula «Visita médica ampliada» en las semanas 4 y 12. Ningún documento publica la lista completa de semanas, así que no se afirma una: está solicitada a Dirección Clínica. Duración total de la visita: 20 minutos.',
        en: 'The booklet says "expanded visit every 4 weeks" and the Manual §11 master calendar labels "Visita médica ampliada" only on weeks 4 and 12. No document publishes the full list of weeks, so none is asserted: it is requested from Clinical Direction. Total visit duration: 20 minutes.',
      },
      avisoParcial: {
        es: 'El cuadernillo enumera los seis apartados de la visita ampliada pero no publica sus reactivos ni sus metas numéricas (TA, HbA1c, perfil lipídico). Se capturan como texto guiado hasta que Dirección Clínica entregue el detalle; la conciliación medicamentosa y el esquema de vacunación además dependen de módulos que no existen.',
        en: 'The booklet lists the six sections of the expanded visit but publishes neither their items nor their numeric targets. They are captured as guided text until the Clinical Director supplies the detail; medication reconciliation and the vaccination schedule additionally depend on modules that do not exist.',
      },
      reactivos: [
        { id: 'MED-AMP-01', tipo: 'TEXT', texto: { es: 'Exploración física dirigida', en: 'Directed physical examination' }, filas: 3, maxLargo: 500 },
        { id: 'MED-AMP-02', tipo: 'TEXT', texto: { es: 'Revisión de laboratorios', en: 'Laboratory review' }, filas: 2, maxLargo: 400 },
        {
          id: 'MED-AMP-03',
          tipo: 'TEXT',
          texto: {
            es: 'Control de patología crónica con metas explícitas (TA, HbA1c, perfil lipídico)',
            en: 'Chronic disease control with explicit targets (BP, HbA1c, lipid profile)',
          },
          filas: 3,
          maxLargo: 500,
        },
        { id: 'MED-AMP-04', tipo: 'TEXT', texto: { es: 'Conciliación medicamentosa completa', en: 'Full medication reconciliation' }, filas: 3, maxLargo: 500 },
        { id: 'MED-AMP-05', tipo: 'TEXT', texto: { es: 'Revisión de esquema de vacunación', en: 'Vaccination schedule review' }, filas: 2, maxLargo: 400 },
        {
          id: 'MED-AMP-06',
          tipo: 'TEXT',
          texto: {
            es: 'Revisión de objetivos de cuidado y voluntades anticipadas',
            en: 'Review of care goals and advance directives',
          },
          filas: 3,
          maxLargo: 500,
        },
      ],
    },

    {
      n: 7,
      clave: 'ALERTAS_FIRMA',
      titulo: { es: 'Alertas, firma y siguiente cita', en: 'Alerts, signature and next appointment' },
      minutos: 2,
      llenaPor: 'ESPECIALISTA',
      nota: { es: 'Sin firma, la visita no cuenta como cumplida.', en: 'Without a signature the visit does not count as complete.' },
      reactivos: [
        {
          id: 'MED-ALERT-01',
          tipo: 'OPTION_SINGLE',
          texto: { es: 'Nivel de alerta que deja este residente para el equipo', en: 'Alert level this resident leaves for the team' },
          opciones: [
            op('VERDE', 'Verde — sin cambios, continuar', 'Green — no changes, continue'),
            op('AMARILLO', 'Amarillo — vigilar, revisar en Morning Briefing', 'Amber — monitor, review at Morning Briefing'),
            op('ROJO', 'Rojo — acción en menos de 24 h', 'Red — action within 24 h'),
          ],
        },
        {
          id: 'MED-ALERT-02',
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
          id: 'MED-ALERT-03',
          tipo: 'OPTION_SINGLE',
          texto: {
            es: '¿Este hallazgo obliga a adelantar la valoración de otro especialista?',
            en: 'Does this finding force bringing forward another specialist’s assessment?',
          },
          opciones: [op('NO', 'No', 'No'), op('SI', 'Sí', 'Yes')],
        },
        {
          id: 'MED-ALERT-03b', nuestro: ['id'],
          tipo: 'TEXT',
          texto: { es: '¿Cuál y para cuándo?', en: 'Which one and by when?' },
          muestraSi: { campo: 'MED-ALERT-03', igual: 'SI' },
          filas: 2,
          maxLargo: 300,
        },
              {
          id: 'MED-CIERRE-01',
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
        pendiente: {
          es: 'La forma que debe tomar la firma bajo la NOM-004-SSA3-2012 está solicitada a Legal. El botón existe pero no produce todavía ningún efecto legal.',
          en: 'The form the signature must take under NOM-004-SSA3-2012 is requested from Legal. The button exists but produces no legal effect yet.',
        },
      },
    },
  ],
}
