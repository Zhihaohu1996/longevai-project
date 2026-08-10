/**
 * F-03 · Psicología — «Estado emocional, duelo y calidad de vida».
 *
 * Cadencia: semanas 2, 5, 8, 11 y 14 del ciclo (cada 3 semanas).
 * Duración: 15 minutos de valoración + 15 minutos de diseño de plan.
 *
 * Same seven-block anatomy as F-01 — the order never changes. Two things are
 * particular to this form:
 *   · 3.2, the safety screening, is the only block in the system that raises a
 *     red alert at the moment of capture (rendered by TamizajeSeguridad).
 *   · WHOQOL-BREF is required by the cuadernillo on weeks 2, 8 and 14 but needs
 *     WHO permission, so it is declared blocked rather than approximated.
 *
 * ⚠ PROVISIONAL wording throughout.
 */

const op = (valor, es, en) => ({ valor, label: { es, en } })

export const F03 = {
  clave: 'F-03',
  version: 'v0-provisional',
  provisional: true,
  titulo: { es: 'Psicología', en: 'Psychology' },
  subtitulo: { es: 'Estado emocional, duelo y calidad de vida', en: 'Emotional state, grief and quality of life' },
  duracion: { es: '15 min de valoración + 15 min de diseño de plan', en: '15 min assessment + 15 min plan design' },
  cadencia: { semanas: [2, 5, 8, 11, 14], nota: { es: 'cada 3 semanas', en: 'every 3 weeks' } },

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
      nota: {
        es: 'Si el estado cognitivo documentado es deterioro moderado o severo, el sistema sustituye el GDS-15 por una escala observacional heteroaplicada contestada con enfermería, porque el autorreporte pierde confiabilidad.',
        en: 'Under documented moderate or severe cognitive impairment the system replaces GDS-15 with a hetero-applied observational scale answered with nursing, because self-report loses reliability.',
      },
      filas: [
        {
          // El cuadernillo la imprime «GDS-15 de las visitas anteriores, con
          // gráfica», y el Anexo C hace de la gráfica parte de la regla: «Por
          // debajo del umbral, reporta "estable" y muestra la gráfica de
          // tendencia».
          dato: { es: 'GDS-15 de las visitas anteriores, con gráfica', en: 'GDS-15 from previous visits, with a chart' },
          vivo: 'GDS',
          fuente: { es: 'Histórico LongevAI', en: 'LongevAI history' },
          disponible: true,
        },
        {
          dato: { es: 'Ánimo observado y calidad del sueño de la semana', en: 'Observed mood and sleep quality this week' },
          fuente: { es: 'Bitácora diaria de enfermería', en: 'Daily nursing log' },
          // ENF-DIA-03 «Ánimo observado» y ENF-DIA-04 «Sueño de la noche».
          vivo: 'ANIMO_SUENO',
          disponible: 'PARCIAL',
          falta: { es: 'Requiere la captura por turno de F-06 (ENF-DIA-03/04)', en: 'Requires the F-06 per-shift capture (ENF-DIA-03/04)' },
        },
        {
          dato: { es: 'Participación en actividades (número por semana)', en: 'Activity participation (count per week)' },
          fuente: { es: 'Módulo 6, agenda', en: 'Module 6, agenda' },
          disponible: 'PARCIAL',
          falta: { es: 'La agenda existe; falta el conteo de participación por residente', en: 'The agenda exists; the per-resident participation count does not' },
        },
        {
          dato: { es: 'Contactos familiares efectivos: llamadas y visitas', en: 'Effective family contacts: calls and visits' },
          fuente: { es: 'Módulo 5, comunicación', en: 'Module 5, communication' },
          disponible: 'PARCIAL',
          falta: { es: 'Mensajes y visitas existen por separado; falta la métrica de «contacto efectivo»', en: 'Messages and visits exist separately; the "effective contact" metric does not' },
        },
        {
          dato: { es: 'Eventos: duelo, hospitalización, caída, cambio de cuarto', en: 'Events: bereavement, hospitalisation, fall, room change' },
          vivo: 'EVENTOS',
          tipos: ['duelo', 'hospitalizacion', 'caida', 'cambio de cuarto'],
          fuente: { es: 'Registro de eventos', en: 'Event registry' },
          disponible: 'PARCIAL',
        },
        {
          dato: { es: 'Psicofármacos activos y cambios recientes', en: 'Active psychotropics and recent changes' },
          vivo: 'MEDICACION_SIN_CLASIFICAR',
          fuente: { es: 'Módulo de medicación', en: 'Medication module' },
          disponible: 'PARCIAL',
          falta: {
            es: 'Existe la lista de medicación; falta la clasificación «psicofármaco» y el historial de cambios',
            en: 'The medication list exists; the "psychotropic" classification and the change history do not',
          },
        },
        {
          dato: { es: 'Estado cognitivo documentado', en: 'Documented cognitive status' },
          fuente: { es: 'VGI / Módulo 1', en: 'VGI / Module 1' },
          disponible: false,
          falta: {
            es: 'Depende del instrumento cognitivo, bloqueado por licencia (MMSE de pago; Mini-Cog y MoCA pendientes) — decisión pendiente 3',
            en: 'Depends on the cognitive instrument, blocked by licensing (paid MMSE; Mini-Cog and MoCA pending) — pending decision 3',
          },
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
      nota: {
        es: 'El formato NO se puede guardar sin vincular el plan a por lo menos uno de ellos.',
        en: 'The form CANNOT be saved without linking the plan to at least one of them.',
      },
      bloqueado: {
        motivo: {
          es: 'Pendiente de la VGI firmada (semana 1). El modelo del Cuadro de Prioridades y su catálogo cerrado de problemas están solicitados a Geriatría y a Dirección.',
          en: 'Pending the signed VGI (week 1). The Cuadro de Prioridades model and its closed problem catalog are requested from Geriatrics and Direction.',
        },
      },
    },

    {
      n: 3,
      clave: 'BATERIA',
      titulo: { es: 'Batería núcleo', en: 'Core battery' },
      minutos: [8, 10],
      llenaPor: 'ESPECIALISTA',
      secciones: [
        {
          titulo: { es: '3.1 · GDS-15 — Escala de Depresión Geriátrica de Yesavage', en: '3.1 · GDS-15 — Yesavage Geriatric Depression Scale' },
          nota: {
            // Verbatim de p.2, y=60.00 y y=44.30. Faltaban «De 5 a 7 minutos»
            // —el único tiempo que el cuadernillo publica para esta escala— y
            // la regla del asterisco, que es la que explica de dónde sale el
            // puntaje.
            es: 'Quince preguntas de sí o no, referidas a la última semana. De 5 a 7 minutos. El sistema puntúa solo: la respuesta marcada con asterisco suma 1 punto.',
            en: 'Fifteen yes/no questions about the last week. Five to seven minutes. The system scores it on its own: the answer marked with an asterisk adds 1 point.',
          },
          escala: 'GDS_15',
        },
        {
          titulo: { es: '3.2 · Tamizaje de seguridad (obligatorio en cada visita)', en: '3.2 · Safety screening (mandatory at every visit)' },
          tipoSeccion: 'TAMIZAJE_SEGURIDAD',
          reactivos: [
            {
              id: 'PSI-SEG-01',
              tipo: 'OPTION_SINGLE',
              texto: {
                es: 'En las últimas dos semanas, ¿ha sentido que ya no vale la pena seguir?',
                en: 'In the last two weeks, have you felt that it is no longer worth going on?',
              },
              // Verificado por coordenadas de glifo en 03_03 p.4 (y=3840): el
              // cuadernillo imprime «No · A veces · Sí, con frecuencia» SIN
              // dígitos, mientras que PSI-SOL-01/02/03 en la misma página sí
              // los imprime («Casi nunca 1 · Algunas veces 2 · Muchas veces 3»).
              // La ausencia es deliberada, y con claves numéricas la pantalla
              // mostraba «No 0 · A veces 1 · Sí, con frecuencia 2», insinuando
              // una gradación de riesgo suicida que Dirección no publicó — en
              // el único bloque que dispara alerta roja en el momento.
              opciones: [
                op('NO', 'No', 'No'),
                op('A_VECES', 'A veces', 'Sometimes'),
                op('SI_FRECUENTE', 'Sí, con frecuencia', 'Yes, often'),
              ],
            },
            {
              id: 'PSI-SEG-02',
              tipo: 'OPTION_SINGLE',
              texto: {
                es: '¿Ha pensado en hacerse daño o en que sería mejor no despertar?',
                en: 'Have you thought about harming yourself, or that it would be better not to wake up?',
              },
              // 03_03 p.5 (y=3961): «No · Sí», sin dígitos. La regla publicada
              // es binaria: «PROTOCOLO AUTOMÁTICO SI PSI-SEG-02 O PSI-SEG-03
              // SON AFIRMATIVOS» (p.5, y=4130).
              opciones: [op('NO', 'No', 'No'), op('SI', 'Sí', 'Yes')],
            },
            {
              id: 'PSI-SEG-03',
              tipo: 'OPTION_SINGLE',
              texto: { es: 'Si contestó que sí: ¿ha pensado en cómo lo haría?', en: 'If yes: have you thought about how?' },
              // 03_03 p.5 (y=4062): «No · Sí · No aplica», sin dígitos.
              opciones: [op('NO', 'No', 'No'), op('SI', 'Sí', 'Yes'), op('NO_APLICA', 'No aplica', 'Not applicable')],
            },
          ],
        },
        {
          titulo: { es: '3.3 · Calidad de vida y soledad', en: '3.3 · Quality of life and loneliness' },
          aviso: {
            es: 'El WHOQOL-BREF que el cuadernillo pide en las semanas 2, 8 y 14 requiere permiso de la OMS y no está incorporado. La escala breve de bienestar de las visitas intermedias tampoco está definida: ambas están solicitadas a Dirección y Legal.',
            en: 'The WHOQOL-BREF the booklet requires on weeks 2, 8 and 14 needs WHO permission and is not included. The brief wellbeing scale for intermediate visits is also undefined: both are requested from Direction and Legal.',
          },
          escala: 'SOLEDAD',
        },
        {
          titulo: { es: '3.4 · Entrevista dirigida (4 minutos)', en: '3.4 · Directed interview (4 minutes)' },
          reactivos: [
            {
              id: 'PSI-ENT-01',
              tipo: 'QUOTE',
              texto: {
                es: 'Si tuviera que describir su ánimo de esta semana en una palabra, ¿cuál sería?',
                en: 'If you had to describe your mood this week in one word, what would it be?',
              },
              ayuda: { es: 'Palabra textual del residente.', en: 'The resident’s verbatim word.' },
              maxLargo: 60,
              filas: 1,
            },
            {
              id: 'PSI-ENT-02',
              tipo: 'OPTION_SINGLE',
              texto: { es: '¿Cómo ha dormido?', en: 'How have you been sleeping?' },
              opciones: [
                op('BIEN', 'Bien', 'Well'),
                op('CUESTA_DORMIRSE', 'Le cuesta dormirse', 'Difficulty falling asleep'),
                op('DESPIERTA_NOCHE', 'Se despierta en la noche', 'Wakes during the night'),
                op('DESPIERTA_TEMPRANO', 'Se despierta muy temprano', 'Wakes very early'),
                op('DUERME_DIA', 'Duerme de día', 'Sleeps during the day'),
              ],
            },
            {
              id: 'PSI-ENT-03',
              tipo: 'TEXT',
              texto: { es: '¿Qué es lo que más disfruta ahora?', en: 'What do you most enjoy now?' },
              filas: 2,
              maxLargo: 300,
            },
            {
              id: 'PSI-ENT-04',
              tipo: 'CHIP_MULTI',
              texto: { es: '¿Con quién habló o a quién vio en estas semanas?', en: 'Who did you speak to or see in these weeks?' },
              opciones: [
                op('FAMILIA_PRESENCIAL', 'Familia presencial', 'Family in person'),
                op('VIDEOLLAMADA', 'Videollamada', 'Video call'),
                op('LLAMADA', 'Llamada', 'Phone call'),
                op('OTRO_RESIDENTE', 'Otro residente', 'Another resident'),
                { ...op('NADIE', 'Nadie fuera del personal', 'Nobody outside the staff'), exclusivo: true },
],
            },
            {
              id: 'PSI-ENT-05',
              tipo: 'CHIP_MULTI',
              texto: { es: '¿Qué le preocupa hoy?', en: 'What worries you today?' },
              ayuda: {
                es: '«Un pendiente sin resolver» existe por un hallazgo real: una residente reportó estrés por una cirugía pospuesta, apareció en la nota de nutrición y nunca llegó a psicología.',
                en: '"An unresolved matter" exists because of a real finding: a resident reported stress about a postponed surgery, it appeared in the nutrition note and never reached psychology.',
              },
              opciones: [
                op('SALUD', 'Su salud', 'Their health'),
                op('FAMILIA', 'Su familia', 'Their family'),
                op('DINERO', 'El dinero', 'Money'),
                op('ESTANCIA', 'Su estancia aquí', 'Their stay here'),
                op('PENDIENTE', 'Un pendiente sin resolver', 'An unresolved matter'),
                { ...op('NADA', 'Nada en particular', 'Nothing in particular'), exclusivo: true },
],
            },
            {
              id: 'PSI-ENT-05b', nuestro: ['id'],
              tipo: 'TEXT',
              texto: { es: 'Detalle', en: 'Detail' },
              filas: 2,
              maxLargo: 300,
            },
            {
              id: 'PSI-ENT-06',
              tipo: 'OPTION_SINGLE',
              texto: { es: 'Pérdidas o duelos', en: 'Losses or bereavement' },
              opciones: [
                op('SIN_DUELO', 'Sin duelo activo', 'No active grief'),
                op('RECIENTE', 'Duelo reciente, menos de 6 meses', 'Recent grief, under 6 months'),
                op('ANTIGUO_NO_ELABORADO', 'Duelo antiguo no elaborado', 'Old unresolved grief'),
                op('MULTIPLES', 'Duelos múltiples', 'Multiple losses'),
              ],
            },
            {
              id: 'PSI-ENT-06b', nuestro: ['id'],
              tipo: 'TEXT',
              texto: { es: '¿A quién perdió y cuándo?', en: 'Whom did they lose, and when?' },
              // The cuadernillo prints «¿A quién perdió y cuándo?» under the four
              // options, so it follows ANY loss — reciente, antiguo no elaborado
              // or múltiples. Gating it on «reciente» alone hid the question for
              // exactly the two kinds of grief most likely to need it.
              muestraSiDistinto: { campo: 'PSI-ENT-06', de: 'SIN_DUELO' },
              filas: 2,
              maxLargo: 300,
            },
            {
              id: 'PSI-ENT-07',
              tipo: 'OPTION_SINGLE',
              texto: { es: '¿Siente que aquí es útil, que sirve para algo?', en: 'Do you feel useful here, that you are good for something?' },
              opciones: [
                op('SI_CLARAMENTE', 'Sí, claramente', 'Yes, clearly'),
                op('A_VECES', 'A veces', 'Sometimes'),
                op('YA_NO', 'Ya no', 'Not any more'),
                op('NUNCA_LO_HA_PENSADO', 'Nunca lo ha pensado', 'Never thought about it'),
              ],
            },
          ],
        },
      ],
    },

    {
      n: 4,
      clave: 'CONDICIONALES',
      // «Bloque 4 · Condicionales», tal cual (p.7, y=651.00). Cada cuadernillo
      // titula el suyo: F-01 imprime «Escalas condicionales (sólo si se activa
      // el disparador)» y F-02 «Condicionales». Escribir aquí el título de otro
      // formato es reescribir el documento.
      titulo: { es: 'Condicionales', en: 'Conditionals' },
      minutos: [0, 5],
      llenaPor: 'ESPECIALISTA',
      nota: {
        es: 'Se despliegan solas. No se pueden saltar si se activan.',
        en: 'They unfold on their own. They cannot be skipped once activated.',
      },
      avisoParcial: {
        es: 'Los módulos que el cuadernillo despliega aquí — valoración ampliada, acompañamiento tanatológico, inventario neuropsiquiátrico, escala de Zarit, higiene del sueño — no están definidos como instrumentos. Zarit además requiere una opinión de privacidad: es un dato del familiar, no del residente. Todos están en la Solicitud de Definiciones.',
        en: 'The modules the booklet unfolds here are not defined as instruments. Zarit additionally needs a privacy opinion: it is data about the family member, not the resident. All are in the Solicitud de Definiciones.',
      },
      condicionales: [],
      condicionalesPendientes: [
        { disparo: { es: 'GDS-15 ≥ 10', en: 'GDS-15 ≥ 10' }, abre: { es: 'Valoración ampliada + interconsulta a médico para revisión de antidepresivo', en: 'Extended assessment + consult to a physician for antidepressant review' } },
        { disparo: { es: 'Duelo reciente o no elaborado', en: 'Recent or unresolved grief' }, abre: { es: 'Módulo de acompañamiento tanatológico con plan de sesiones', en: 'Thanatological accompaniment module with a session plan' } },
        { disparo: { es: 'Agitación, deambulación o agresividad reportada', en: 'Reported agitation, wandering or aggression' }, abre: { es: 'Inventario neuropsiquiátrico breve + análisis funcional de la conducta', en: 'Brief neuropsychiatric inventory + functional behaviour analysis' } },
        { disparo: { es: 'Soledad ≥ 6', en: 'Loneliness ≥ 6' }, abre: { es: 'Plan de vinculación y actividad significativa con Gerontología', en: 'Bonding and meaningful-activity plan with Gerontology' } },
        { disparo: { es: 'Insomnio', en: 'Insomnia' }, abre: { es: 'Higiene del sueño + revisión de fármacos con el médico familiar', en: 'Sleep hygiene + drug review with the family physician' } },
        { disparo: { es: 'Sobrecarga referida por el cuidador familiar', en: 'Caregiver burden reported by the family' }, abre: { es: 'Escala de Zarit e intervención dirigida a la familia', en: 'Zarit scale and family-directed intervention' } },
      ],
    },

    {
      n: 5,
      clave: 'JUICIO',
      titulo: { es: 'Juicio clínico y meta del ciclo', en: 'Clinical judgement and cycle goal' },
      minutos: 3,
      llenaPor: 'ESPECIALISTA',
      reactivos: [
        {
          id: 'PSI-JUI-01',
          tipo: 'OPTION_SINGLE',
          texto: { es: 'Clasificación de riesgo emocional del periodo', en: 'Emotional risk classification for the period' },
          opciones: [
            op('VERDE', 'Verde — estable', 'Green — stable'),
            op('AMARILLO', 'Amarillo — vigilancia activa', 'Amber — active monitoring'),
            op('ROJO', 'Rojo — intervención inmediata', 'Red — immediate intervention'),
          ],
        },
        {
          id: 'PSI-JUI-02',
          tipo: 'CHIP_MULTI',
          texto: { es: 'Enfoque terapéutico del ciclo', en: 'Therapeutic focus for the cycle' },
          opciones: [
            op('DUELO', 'Duelo y tanatología', 'Grief and thanatology'),
            op('ADAPTACION', 'Adaptación institucional', 'Institutional adaptation'),
            op('ACTIVACION', 'Activación conductual', 'Behavioural activation'),
            op('ANSIEDAD', 'Manejo de ansiedad', 'Anxiety management'),
            op('COGNITIVA', 'Estimulación cognitiva', 'Cognitive stimulation'),
            op('AVANZADA', 'Acompañamiento en enfermedad avanzada', 'Accompaniment in advanced illness'),
          ],
        },
        {
          id: 'PSI-JUI-03',
          tipo: 'META',
          texto: { es: 'Meta del ciclo, medible y con fecha', en: 'Cycle goal, measurable and dated' },
          ayuda: {
            es: 'El sistema no acepta metas como «dar continuidad a la brevedad». Exige indicador, valor y semana. Ejemplo correcto: «GDS-15 de 9 a 7 o menos en la semana 14, con 8 sesiones individuales completadas».',
            en: 'The system does not accept goals such as "continue as soon as possible". It requires indicator, value and week.',
          },
          pendiente: {
            es: 'La lista cerrada de indicadores por especialidad está solicitada a Dirección.',
            en: 'The closed list of indicators per specialty is requested from Direction.',
          },
        },
      ],
    },

    {
      n: 6,
      clave: 'PLAN',
      // Las líneas de este plan que el cuadernillo dirige a enfermería o que
      // llevan día, hora y acompañante — es decir, las que alguien ejecuta:
      //   PSI-PLAN-02 «Actividad significativa prescrita (día, hora y
      //     acompañante son obligatorios)»
      //   PSI-PLAN-03 «Plan de conexión familiar»
      //   PSI-PLAN-05 «Qué debe reportar enfermería a diario sobre este residente»
      // NO genera tarjeta PSI-PLAN-04: es un «guion breve para enfermería: qué
      // decir y qué evitar», una guía de conducta, no una tarea con ejecución
      // que se pueda marcar.
      generaTarjetas: [
        {
          desde: 'PSI-PLAN-02',
          obligatoria: true,
          detalle: [{ campo: 'PSI-PLAN-02b' }, { campo: 'PSI-PLAN-02c' }],
        },
        { desde: 'PSI-PLAN-03', porOpcion: true, detalle: [{ campo: 'PSI-PLAN-03b' }] },
        {
          desde: 'PSI-PLAN-05',
          porOpcion: true,
          cadencia: { es: 'a diario', en: 'daily' },
        },
      ],
      titulo: { es: 'Plan ejecutable', en: 'Executable plan' },
      minutos: [8, 10],
      llenaPor: 'ESPECIALISTA',
      nota: {
        es: 'Cada línea se convierte en una tarjeta de enfermería con responsable y frecuencia.',
        en: 'Every line becomes a nursing card with an owner and a frequency.',
      },
      // El aviso anterior decía que las tarjetas de enfermería «NO se generan en
      // esta etapa» — y este mismo bloque las genera, con su botón «Generar
      // tarjetas de enfermería» y su motor `generaTarjetas` de arriba. Era un
      // resto de cuando no existía el motor, y contradecía a la vez a la
      // pantalla y al Manual, que publica para el bloque 6 «Se convierte en
      // tarjetas de enfermería · Cada línea genera una tarea con responsable y
      // frecuencia» (§3, p.5, y=240.80 y y=227.30).
      //
      // Lo que sí sigue pendiente lo declara TarjetasDelPlan por su cuenta: este
      // cuadernillo no publica señales de alarma para sus líneas de plan.
      avisoParcial: {
        es: 'El catálogo institucional de protocolos está solicitado a Dirección Clínica: las tarjetas se generan con la redacción de cada línea del plan, no con un protocolo codificado.',
        en: 'The institutional protocol catalog is requested from the Clinical Director: cards are generated from the wording of each plan line, not from a coded protocol.',
      },
      reactivos: [
        {
          id: 'PSI-PLAN-01',
          tipo: 'OPTION_SINGLE',
          texto: { es: 'Terapia individual', en: 'Individual therapy' },
          opciones: [
            op('SEMANAL', 'Semanal', 'Weekly'),
            op('CADA_2_SEMANAS', 'Cada 2 semanas', 'Every 2 weeks'),
            op('CADA_3_SEMANAS', 'Cada 3 semanas', 'Every 3 weeks'),
            op('NO_INDICADA', 'No indicada en este ciclo', 'Not indicated this cycle'),
          ],
        },
        {
          id: 'PSI-PLAN-01b', nuestro: ['id'],
          tipo: 'NUMBER',
          texto: { es: 'Número de sesiones comprometidas en el ciclo', en: 'Sessions committed in the cycle' },
          unidad: 'sesiones',
          rango: [0, 16],
          paso: 1,
        },
        // «Actividad significativa prescrita (día, hora y acompañante son
        // obligatorios)». It was missing from this list entirely — the plan
        // jumped from PSI-PLAN-01b to PSI-PLAN-03 — which is worse than a
        // declared gap: nothing on screen said the reactivo existed.
        {
          id: 'PSI-PLAN-02',
          tipo: 'TEXT',
          texto: { es: 'Actividad significativa prescrita', en: 'Prescribed meaningful activity' },
          obligatorio: true,
          filas: 1,
          ayuda: { es: 'Día, hora y acompañante son obligatorios.', en: 'Day, time and companion are mandatory.' },
        },
        {
          id: 'PSI-PLAN-02b',
          tipo: 'TEXT',
          texto: { es: 'Día y hora', en: 'Day and time' },
          obligatorio: true,
          filas: 1,
          nuestro: ['id'],
        },
        {
          id: 'PSI-PLAN-02c',
          tipo: 'TEXT',
          texto: { es: 'Quién acompaña', en: 'Who accompanies' },
          obligatorio: true,
          filas: 1,
          nuestro: ['id'],
        },
        {
          id: 'PSI-PLAN-03',
          tipo: 'CHIP_MULTI',
          texto: { es: 'Plan de conexión familiar', en: 'Family connection plan' },
          opciones: [
            op('VIDEO_SEMANAL', 'Videollamada semanal', 'Weekly video call'),
            op('VIDEO_QUINCENAL', 'Videollamada quincenal', 'Fortnightly video call'),
            op('LLAMADA_DIARIA', 'Llamada diaria breve', 'Brief daily call'),
            op('VISITA_MENSUAL', 'Visita presencial mensual', 'Monthly in-person visit'),
            op('CARTA_AUDIO', 'Carta o audio grabado', 'Letter or recorded audio'),
          ],
        },
        {
          // «Con quién y quién lo agenda:» — p.8, y=420.00, impreso debajo de
          // las cinco opciones de PSI-PLAN-03 y encima del enunciado de
          // PSI-PLAN-04. Sin él, la tarjeta de enfermería dice «videollamada
          // semanal» y no dice con quién ni de quién es agendarla, que es
          // justamente lo que hace ejecutable la línea del plan.
          //
          // Sólo el identificador es nuestro: el cuadernillo numera el reactivo
          // padre y deja este campo sin clave, igual que PSI-PLAN-02b/02c.
          id: 'PSI-PLAN-03b',
          tipo: 'TEXT',
          texto: { es: 'Con quién y quién lo agenda', en: 'With whom, and who schedules it' },
          filas: 1,
          nuestro: ['id'],
        },
        {
          // El cuadernillo publica el enunciado y, debajo, TRES campos con su
          // rótulo: «Situación:» (p.8, y=352.50), «Qué hacer:» (y=333.80) y
          // «Qué evitar:» (y=315.00). Estaba como una sola caja de tres
          // renglones sin rótulos, así que el guion que enfermería lee a las
          // 3 de la mañana dependía de que el psicólogo se acordara de escribir
          // las tres partes y de rotularlas él mismo.
          //
          // El enunciado padre queda como encabezado del grupo; los tres hijos
          // llevan ✚ sólo en el identificador, porque el rótulo es del
          // cuadernillo y la clave no.
          id: 'PSI-PLAN-04',
          tipo: 'ENUNCIADO',
          texto: {
            es: 'Guion breve para enfermería: qué decir y qué evitar ante una conducta concreta',
            en: 'Brief script for nursing: what to say and what to avoid for a specific behaviour',
          },
        },
        {
          id: 'PSI-PLAN-04b',
          tipo: 'TEXT',
          texto: { es: 'Situación', en: 'Situation' },
          filas: 1,
          maxLargo: 250,
          nuestro: ['id'],
        },
        {
          id: 'PSI-PLAN-04c',
          tipo: 'TEXT',
          texto: { es: 'Qué hacer', en: 'What to do' },
          filas: 2,
          maxLargo: 250,
          nuestro: ['id'],
        },
        {
          id: 'PSI-PLAN-04d',
          tipo: 'TEXT',
          texto: { es: 'Qué evitar', en: 'What to avoid' },
          filas: 2,
          maxLargo: 250,
          nuestro: ['id'],
        },
        {
          id: 'PSI-PLAN-05',
          tipo: 'CHIP_MULTI',
          texto: { es: 'Qué debe reportar enfermería a diario sobre este residente', en: 'What nursing must report daily about this resident' },
          opciones: [
            op('ANIMO', 'Ánimo observado', 'Observed mood'),
            op('LLANTO', 'Llanto', 'Crying'),
            op('AISLAMIENTO', 'Aislamiento', 'Withdrawal'),
            op('SUENO', 'Sueño', 'Sleep'),
            op('RECHAZO', 'Rechazo de actividades', 'Refusal of activities'),
            op('AGITACION', 'Agitación', 'Agitation'),
            { ...op('NADA', 'Nada en particular', 'Nothing in particular'), exclusivo: true },
],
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
          id: 'PSI-ALERT-01',
          tipo: 'OPTION_SINGLE',
          texto: { es: 'Nivel de alerta que deja este residente para el equipo', en: 'Alert level this resident leaves for the team' },
          opciones: [
            op('VERDE', 'Verde — sin cambios, continuar', 'Green — no changes, continue'),
            op('AMARILLO', 'Amarillo — vigilar, revisar en Morning Briefing', 'Amber — monitor, review at Morning Briefing'),
            op('ROJO', 'Rojo — acción en menos de 24 h', 'Red — action within 24 h'),
          ],
        },
        {
          id: 'PSI-ALERT-02',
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
          id: 'PSI-ALERT-03',
          tipo: 'OPTION_SINGLE',
          texto: {
            es: '¿Este hallazgo obliga a adelantar la valoración de otro especialista?',
            en: 'Does this finding force bringing forward another specialist’s assessment?',
          },
          opciones: [op('NO', 'No', 'No'), op('SI', 'Sí', 'Yes')],
        },
        {
          id: 'PSI-ALERT-03b', nuestro: ['id'],
          tipo: 'TEXT',
          texto: { es: '¿Cuál y para cuándo?', en: 'Which one and by when?' },
          muestraSi: { campo: 'PSI-ALERT-03', igual: 'SI' },
          filas: 2,
          maxLargo: 300,
        },
              {
          id: 'PSI-CIERRE-01',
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
