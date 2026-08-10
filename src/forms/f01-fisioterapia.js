/**
 * F-01 · Fisioterapia — «Equilibrio, movilidad y autonomía».
 *
 * Cadencia: semanas 2, 6, 10 y 14 del ciclo. Duración: 15 minutos de valoración
 * + 15 minutos de diseño de plan.
 *
 * The form is a list of the seven blocks the Manual §3 fixes, in the order it
 * fixes them — "el especialista aprende una sola pantalla, no cinco. El orden
 * nunca cambia". A block either embeds a scale from the catalog (`escala`) or
 * carries standalone reactivos; blocks the specialist does not fill declare
 * `soloLectura`.
 *
 * `bloqueado` marks what we deliberately did not build and why, so the gap is
 * visible on screen rather than silently absent. Those entries are the ones
 * listed in the Solicitud de Definiciones sent to Dirección.
 *
 * ⚠ PROVISIONAL wording throughout — see src/scales/definitions/sppb.js.
 */

const op = (valor, es, en) => ({ valor, label: { es, en } })

export const F01 = {
  clave: 'F-01',
  version: 'v0-provisional',
  provisional: true,
  titulo: { es: 'Fisioterapia', en: 'Physiotherapy' },
  subtitulo: { es: 'Equilibrio, movilidad y autonomía', en: 'Balance, mobility and autonomy' },
  duracion: { es: '15 min de valoración + 15 min de diseño de plan', en: '15 min assessment + 15 min plan design' },
  cadencia: { semanas: [2, 6, 10, 14], nota: { es: 'cada 4 semanas', en: 'every 4 weeks' } },

  bloques: [
    /* ── 0 ─────────────────────────────────────────────────────────────── */
    {
      n: 0,
      clave: 'IDENTIFICACION',
      titulo: { es: 'Identificación (autollenado por el sistema)', en: 'Identification (auto-filled by the system)' },
      minutos: 0,
      llenaPor: 'SISTEMA',
      soloLectura: true,
      nota: {
        es: 'Autollenado por el sistema. Timestamp automático.',
        en: 'Auto-filled by the system. Automatic timestamp.',
      },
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

    /* ── 1 ─────────────────────────────────────────────────────────────── */
    {
      n: 1,
      clave: 'CONTEXTO',
      titulo: { es: 'Contexto precargado (sólo lectura, 0 minutos)', en: 'Preloaded context (read-only, 0 minutes)' },
      minutos: 0,
      llenaPor: 'SISTEMA',
      soloLectura: true,
      nota: {
        es: 'El fisioterapeuta NO captura nada de este bloque. Lo lee. Aquí está el ahorro de tiempo del modelo.',
        en: 'The physiotherapist captures nothing here. They read it. This is where the model’s time saving lives.',
      },
      // Every row the cuadernillo lists, with where it comes from and whether
      // that source exists in the platform today.
      filas: [
        {
          dato: { es: 'Caídas desde la última visita', en: 'Falls since the last visit' },
          vivo: 'CAIDAS',
          fuente: { es: 'Registro de eventos de enfermería', en: 'Nursing event registry' },
          disponible: true,
        },
        {
          dato: { es: 'Índice de Barthel actual y cambio', en: 'Current Barthel index and change' },
          vivo: 'BARTHEL',
          fuente: { es: 'Enfermería (mensual)', en: 'Nursing (monthly)' },
          disponible: true,
        },
        {
          dato: { es: 'Adherencia al plan anterior', en: 'Adherence to the previous plan' },
          vivo: 'ADHERENCIA',
          fuente: { es: 'Tarjetas de enfermería', en: 'Nursing cards' },
          // El aviso anterior decía «Requiere el motor de planes (F-06)», y era
          // falso por partida doble: el motor de planes de este formato está en
          // ESTE formato —el Bloque 6, PlanEjecutable— y funciona; y las
          // tarjetas que genera ya llegan hasta aquí, que es de donde el
          // resolvedor ADHERENCIA saca «% de sesiones ejecutadas». La fila
          // llevaba meses anunciando como pendiente algo que hacía.
          //
          // Lo que sí sigue pendiente lo dice el resolvedor cuando toca: que el
          // plan haya generado tarjetas y enfermería aún no las marque.
          disponible: 'PARCIAL',
          falta: {
            es: 'Cuenta las marcas de este dispositivo: sin backend, la adherencia es la de las tarjetas guardadas aquí',
            en: 'Counts the marks on this device: without a backend, adherence is that of the cards stored here',
          },
        },
        {
          dato: { es: 'Auxiliar de marcha en uso', en: 'Walking aid in use' },
          fuente: { es: 'Expediente', en: 'Record' },
          disponible: false,
          falta: { es: 'Campo no modelado', en: 'Field not modelled' },
        },
        {
          dato: { es: 'Dolor reportado en la semana', en: 'Pain reported this week' },
          fuente: { es: 'Bitácora de enfermería', en: 'Nursing log' },
          // La bitácora es F-06, que captura ENF-DIA-05 «Dolor observado o
          // referido» en cada turno. El cuadernillo publica cómo se presenta:
          // «Promedio 0-10».
          vivo: 'DOLOR_SEMANA',
          disponible: 'PARCIAL',
          falta: {
            es: 'Requiere la captura por turno de F-06 (ENF-DIA-05)',
            en: 'Requires the F-06 per-shift capture (ENF-DIA-05)',
          },
        },
        {
          dato: { es: 'Fármacos que afectan la marcha', en: 'Drugs affecting gait' },
          vivo: 'MEDICACION_SIN_CLASIFICAR',
          fuente: { es: 'Módulo de medicación', en: 'Medication module' },
          disponible: 'PARCIAL',
          falta: {
            es: 'Existe la lista de medicación, falta la clasificación «afecta la marcha»',
            en: 'The medication list exists; the "affects gait" classification does not',
          },
        },
        {
          dato: { es: 'Resultados previos de esta escala', en: 'Previous results of this scale' },
          fuente: { es: 'Histórico LongevAI', en: 'LongevAI history' },
          disponible: false,
          // Verified against the schema: AssessmentType has no SPPB value, so
          // the platform cannot hold a previous SPPB result. The row spent
          // weeks marked "available" reading a key the API can never send.
          falta: {
            es: 'La plataforma no persiste resultados de SPPB (el modelo de valoraciones no tiene ese tipo). Requiere la persistencia de valoraciones de la Etapa 3+.',
            en: 'The platform does not persist SPPB results (the assessment model has no such type). Needs the Stage 3+ assessment persistence.',
          },
        },
      ],
    },

    /* ── 2 ─────────────────────────────────────────────────────────────── */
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

    /* ── 3 ─────────────────────────────────────────────────────────────── */
    {
      n: 3,
      clave: 'BATERIA',
      titulo: { es: 'Batería núcleo (siempre se aplica)', en: 'Core battery (always applied)' },
      minutos: [8, 10],
      llenaPor: 'ESPECIALISTA',
      secciones: [
        { titulo: { es: '3.1 · SPPB — Batería Corta de Desempeño Físico (0 a 12 puntos)', en: '3.1 · SPPB — Short Physical Performance Battery (0 to 12 points)' }, escala: 'SPPB' },
        {
          titulo: { es: '3.2 · Fuerza de prensión con dinamómetro', en: '3.2 · Grip strength with dynamometer' },
          aviso: {
            es: 'Requiere un dinamómetro calibrado. Adquisición solicitada a Operaciones; sin él, el dominio de sarcopenia queda «no medible» con su motivo registrado.',
            en: 'Requires a calibrated dynamometer. Purchase requested from Operations; without one the sarcopenia domain stays "not measurable" with its reason recorded.',
          },
          reactivos: [
            {
              id: 'FIS-PREN-01a', nuestro: ['id', 'rango'],
              tipo: 'NUMBER',
              texto: { es: 'Fuerza de prensión — mano derecha (mejor de dos intentos)', en: 'Grip strength — right hand (better of two attempts)' },
              unidad: 'kg',
              rango: [0, 100],
              paso: 0.5,
            },
            {
              id: 'FIS-PREN-01b', nuestro: ['id', 'rango'],
              tipo: 'NUMBER',
              texto: { es: 'Fuerza de prensión — mano izquierda (mejor de dos intentos)', en: 'Grip strength — left hand (better of two attempts)' },
              unidad: 'kg',
              rango: [0, 100],
              paso: 0.5,
            },
            {
              id: 'FIS-PREN-01c', nuestro: ['id'],
              tipo: 'OPTION_SINGLE',
              texto: { es: 'Interpretación', en: 'Interpretation' },
              opciones: [
                op('NORMAL', 'Normal', 'Normal'),
                op('DEBILIDAD', 'Debilidad (hombre menos de 27 kg / mujer menos de 16 kg)', 'Weakness (man under 27 kg / woman under 16 kg)'),
                op('NO_APLICABLE', 'No aplicable', 'Not applicable'),
              ],
            },
          ],
        },
        {
          titulo: { es: '3.3 · Entrevista dirigida de autonomía y confianza (4 minutos)', en: '3.3 · Directed autonomy and confidence interview (4 minutes)' },
          nota: {
            es: 'Seis preguntas fijas, siempre en el mismo orden. Capturan lo que ninguna medición cronometrada detecta.',
            en: 'Six fixed questions, always in the same order. They capture what no timed measurement detects.',
          },
          reactivos: [
            {
              id: 'FIS-ENT-01',
              tipo: 'OPTION_SINGLE',
              texto: {
                es: '¿Ha sentido que se le va el cuerpo, se marea o se le nubla la vista al pararse?',
                en: 'Have you felt faint, dizzy or had blurred vision on standing up?',
              },
              opciones: [op('NUNCA', 'Nunca', 'Never'), op('ALGUNA_VEZ', 'Alguna vez', 'Sometimes'), op('CASI_SIEMPRE', 'Casi siempre', 'Almost always'), op('TODOS_LOS_DIAS', 'Todos los días', 'Every day')],
            },
            {
              id: 'FIS-ENT-02',
              tipo: 'OPTION_SINGLE',
              texto: {
                es: '¿Ha dejado de hacer algo que antes sí hacía, por miedo a caerse?',
                en: 'Have you stopped doing something you used to do, for fear of falling?',
              },
              opciones: [op('NO', 'No', 'No'), op('SI', 'Sí', 'Yes')],
            },
            {
              id: 'FIS-ENT-02b', nuestro: ['id'],
              tipo: 'TEXT',
              texto: { es: '¿Qué dejó de hacer?', en: 'What did you stop doing?' },
              muestraSi: { campo: 'FIS-ENT-02', igual: 'SI' },
              filas: 2,
              maxLargo: 300,
            },
            {
              id: 'FIS-ENT-03',
              tipo: 'OPTION_SINGLE',
              texto: {
                es: 'Dentro de su cuarto, ¿necesita apoyarse en muebles o paredes para desplazarse?',
                en: 'Inside your room, do you need to lean on furniture or walls to move around?',
              },
              opciones: [
                op('NO_SE_APOYA', 'No se apoya', 'Does not lean'),
                op('A_VECES', 'Se apoya de vez en cuando', 'Leans occasionally'),
                op('SIEMPRE', 'Se apoya siempre', 'Always leans'),
                op('NO_SE_DESPLAZA', 'No se desplaza solo', 'Does not move unaided'),
              ],
            },
            {
              id: 'FIS-ENT-04',
              tipo: 'OPTION_SINGLE',
              texto: {
                es: '¿Puede levantarse de la cama y de la silla sin ayuda de otra persona?',
                en: 'Can you get up from bed and chair without another person’s help?',
              },
              opciones: [
                op('SIN_AYUDA', 'Sin ayuda', 'Unaided'),
                op('SUPERVISION', 'Con supervisión', 'With supervision'),
                op('UNA_PERSONA', 'Con ayuda de una persona', 'With one person’s help'),
                op('DOS_O_GRUA', 'Con ayuda de dos personas o grúa', 'With two people or a hoist'),
              ],
            },
            {
              id: 'FIS-ENT-05',
              tipo: 'SCALE_0_10',
              texto: {
                es: 'Cuando camina o se mueve, ¿le duele algo? Marque la intensidad de hoy.',
                en: 'When walking or moving, does anything hurt? Mark today’s intensity.',
              },
            },
            {
              // The cuadernillo prints this one as «¿Dónde le duele? (mapa
              // corporal tocable en el iPad)» with six options on one row and a
              // blank «Lado y detalle:» line underneath. The six are published
              // and transcribed verbatim; what is NOT published is the control
              // that would replace them — see `bloqueado` below.
              id: 'FIS-ENT-05b',
              tipo: 'BODY_MAP',
              texto: { es: '¿Dónde le duele?', en: 'Where does it hurt?' },
              opciones: [
                op('CADERA', 'Cadera', 'Hip'),
                op('RODILLA', 'Rodilla', 'Knee'),
                op('ESPALDA_BAJA', 'Espalda baja', 'Lower back'),
                op('HOMBRO', 'Hombro', 'Shoulder'),
                op('PIE', 'Pie', 'Foot'),
                op('OTRO', 'Otro', 'Other'),
              ],
              // The option labels are the booklet's. Their machine keys are
              // ours: the Guía general fixes only the reactivo identifier as the
              // database field name, and says nothing about option-level claves.
              nuestro: ['clavesDeOpcion'],
              bloqueado: {
                motivo: {
                  es: 'El cuadernillo publica estas seis opciones y una línea libre «Lado y detalle:». El Manual §4, en cambio, define el control como «Silueta tocable, marca el punto y el lado» — y la silueta no está publicada en ningún documento: no hay figura, ni vistas, ni zonas, ni enumeración de lado. Los dos documentos no coinciden en cómo se captura el lado, y esa contradicción la resuelve Dirección Clínica, no ingeniería.',
                  en: 'The booklet publishes these six options and a free «Lado y detalle:» line. Manual §4 instead defines the control as «Silueta tocable, marca el punto y el lado» — and the silhouette is published nowhere: no figure, no views, no zones, no side enumeration. The two documents do not agree on how the side is captured, and that contradiction is Clinical Direction’s to settle, not engineering’s.',
                },
              },
            },
            {
              id: 'FIS-ENT-06',
              tipo: 'QUOTE',
              texto: { es: '¿Qué actividad le gustaría volver a hacer?', en: 'What activity would you like to do again?' },
              ayuda: {
                es: 'Campo de meta significativa. Es el que más predice la adherencia al plan. Se guarda como cita textual y se muestra en el informe a la familia.',
                en: 'Meaningful-goal field. It best predicts adherence to the plan. Stored verbatim and shown in the family report.',
              },
              maxLargo: 300,
            },
          ],
        },
      ],
    },

    /* ── 4 ─────────────────────────────────────────────────────────────── */
    {
      n: 4,
      clave: 'CONDICIONALES',
      titulo: { es: 'Escalas condicionales (sólo si se activa el disparador)', en: 'Conditional scales (only if the trigger fires)' },
      minutos: [0, 5],
      llenaPor: 'ESPECIALISTA',
      nota: {
        es: 'Se despliegan solas. No se pueden saltar si se activan.',
        en: 'They unfold on their own. They cannot be skipped once activated.',
      },
      // F-01 publishes FIVE triggers for this block. Two are built below; the
      // other three, and the second half of the first one, are declared here so
      // the omission is visible on screen instead of looking like the booklet
      // only ever had two.
      condicionalesPendientes: [
        {
          disparo: { es: 'SPPB ≤ 6 o hubo al menos una caída en el ciclo', en: 'SPPB ≤ 6 or at least one fall in the cycle' },
          abre: { es: 'Tinetti POMA completo (28 puntos) — la mitad «SPPB ≤ 6» ya funciona; la mitad «al menos una caída» necesita unir el registro de eventos de enfermería al ciclo', en: 'Full Tinetti POMA (28 points) — the "SPPB ≤ 6" half already works; the "at least one fall" half needs the nursing event registry joined to the cycle' },
        },
        {
          disparo: { es: 'SARC-F ≥ 4 en el formato de nutrición', en: 'SARC-F ≥ 4 in the nutrition form' },
          abre: { es: 'Prueba de silla de 30 segundos (3 min) — el cuadernillo nombra la prueba pero no publica sus reactivos ni su puntuación', en: '30-second chair-stand test (3 min) — the booklet names the test but publishes neither its items nor its scoring' },
        },
        {
          disparo: { es: 'No deambula o usa silla de ruedas permanente', en: 'Does not ambulate, or uses a wheelchair permanently' },
          abre: { es: 'Módulo de sedestación, transferencias y riesgo de úlcera (5 min) — depende de la escala institucional única de riesgo de úlceras por presión, decisión pendiente 7 (Enfermería)', en: 'Seating, transfers and ulcer-risk module (5 min) — depends on the single institutional pressure-ulcer risk scale, pending decision 7 (Nursing)' },
        },
        {
          disparo: { es: 'Dolor ≥ 4/10 al moverse', en: 'Pain ≥ 4/10 on movement' },
          abre: { es: 'Exploración articular dirigida + aviso al médico familiar (3 min) — la exploración necesita el mapa corporal, cuyo control no está publicado (ver FIS-ENT-05b)', en: 'Directed joint examination + notice to the family physician (3 min) — the examination needs the body map, whose control is not published (see FIS-ENT-05b)' },
        },
      ],
      condicionales: [
        {
          escala: 'TINETTI_POMA',
          // La escala se publica en DOS secciones numeradas, y sus dos títulos
          // los declara ahora la propia definición (`gruposPublicados`), que es
          // donde el Manual §5 dice que vive todo lo de una escala: «cada
          // escala se define en la base maestra… nunca escrito dentro del
          // código de la pantalla». El rótulo de la sección condicional queda
          // como el del instrumento; los encabezados 4.1 y 4.2 los pinta
          // ScaleForm con su subtotal publicado.
          titulo: { es: 'Tinetti POMA completo (28 puntos)', en: 'Full Tinetti POMA (28 points)' },
          // «SPPB ≤ 6 o hubo al menos una caída en el ciclo» — both halves, as
          // the cuadernillo prints them. The fall half reads the nursing event
          // registry inside the resident's active cycle; a resident with a
          // normal SPPB who fell during the cycle still gets Tinetti.
          disparador: {
            o: [
              {
                escala: 'SPPB',
                sobre: 'total',
                op: 'lte',
                valor: 6,
                motivo: { es: 'SPPB ≤ 6', en: 'SPPB ≤ 6' },
              },
              {
                contexto: 'CAIDA_EN_CICLO',
                motivo: {
                  es: 'Al menos una caída en el ciclo',
                  en: 'At least one fall in the cycle',
                },
                sinDatos: {
                  es: '«Al menos una caída en el ciclo» no se puede evaluar: hace falta un ciclo activo y el registro de eventos de enfermería de este residente.',
                  en: '"At least one fall in the cycle" cannot be evaluated: it needs an active cycle and this resident’s nursing event registry.',
                },
              },
            ],
          },
          motivo: { es: 'SPPB ≤ 6 o al menos una caída en el ciclo', en: 'SPPB ≤ 6 or at least one fall in the cycle' },
        },
        {
          escala: 'FES_I',
          // Verbatim de p.8, y=346.50.
          titulo: { es: '4.3 · FES-I corta — Preocupación por caerse (7 reactivos)', en: '4.3 · Short FES-I — Concern about falling (7 items)' },
          disparador: { campo: 'FIS-ENT-02', igual: 'SI' },
          motivo: { es: 'Miedo a caerse (FIS-ENT-02 = Sí)', en: 'Fear of falling (FIS-ENT-02 = Yes)' },
        },
      ],
    },

    /* ── 5 ─────────────────────────────────────────────────────────────── */
    {
      n: 5,
      clave: 'JUICIO',
      titulo: { es: 'Juicio clínico y meta del ciclo', en: 'Clinical judgement and cycle goal' },
      minutos: 3,
      llenaPor: 'ESPECIALISTA',
      reactivos: [
        {
          id: 'FIS-JUI-01',
          tipo: 'TEXT',
          texto: { es: 'Interpretación funcional', en: 'Functional interpretation' },
          frasesSugeridas: [
            { es: 'Mejoría sostenida', en: 'Sustained improvement' },
            { es: 'Estable', en: 'Stable' },
            { es: 'Deterioro leve', en: 'Mild deterioration' },
            { es: 'Deterioro significativo', en: 'Significant deterioration' },
            { es: 'Primera valoración', en: 'First assessment' },
          ],
        },
        {
          id: 'FIS-JUI-02',
          tipo: 'META',
          texto: { es: 'Meta del ciclo, medible y con fecha', en: 'Cycle goal, measurable and dated' },
          ayuda: {
            // Los TRES ejemplos que imprime el cuadernillo (01_01 p.9, y=8436
            // y y=8454). Faltaba el de bipedestación, que es justamente el que
            // muestra una meta funcional y no un puntaje.
            es: 'El sistema obliga a que la meta contenga indicador + valor objetivo + semana. Ejemplos precargados: «SPPB de 5 a 7 en la semana 14» · «Bipedestación asistida en barras paralelas en la semana 6» · «Cero caídas durante el ciclo».',
            en: 'The system requires the goal to contain indicator + target value + week. Preloaded examples: «SPPB from 5 to 7 by week 14» · «Assisted standing in parallel bars by week 6» · «Zero falls during the cycle».',
          },
          pendiente: {
            es: 'La lista cerrada de indicadores por especialidad está solicitada a Dirección; por ahora el indicador es texto libre y la validación sólo exige los tres campos.',
            en: 'The closed list of indicators per specialty is requested from Direction; for now the indicator is free text and validation only requires the three fields.',
          },
        },
        {
          id: 'FIS-JUI-03',
          tipo: 'OPTION_SINGLE',
          texto: { es: 'Pronóstico funcional', en: 'Functional prognosis' },
          opciones: [
            op('FAVORABLE', 'Favorable', 'Favourable'),
            op('RESERVADO', 'Reservado', 'Guarded'),
            op('DESFAVORABLE', 'Desfavorable', 'Unfavourable'),
            op('MANTENIMIENTO', 'Enfoque de mantenimiento, no de recuperación', 'Maintenance focus, not recovery'),
          ],
        },
      ],
    },

    /* ── 6 ─────────────────────────────────────────────────────────────── */
    {
      n: 6,
      clave: 'PLAN',
      // El cuadernillo lo titula «Bloque 6 · Plan ejecutable (se convierte en
      // tarjetas de enfermería)» (01_01 p.10, y=8763). El paréntesis es lo que
      // le dice al fisioterapeuta que lo que escriba aquí sale de su pantalla y
      // llega a enfermería — se había perdido.
      titulo: {
        es: 'Plan ejecutable (se convierte en tarjetas de enfermería)',
        en: 'Executable plan (it becomes nursing cards)',
      },
      minutos: [8, 10],
      llenaPor: 'ESPECIALISTA',
      nota: {
        es: 'Cada línea se convierte en una tarjeta de enfermería con responsable y frecuencia.',
        en: 'Every line becomes a nursing card with an owner and a frequency.',
      },
      // The previous aviso here claimed the FIS-PLAN-01 base protocol was
      // "requested from the Clinical Director" — a false blocker: F-01 page 10
      // publishes the four-stratum table in full, and it now lives in
      // src/components/forms/planes.js. What IS still missing is only the
      // 15-second video catalog.
      tipoSeccion: 'PLAN_EJECUTABLE',
      avisoParcial: {
        es: 'El catálogo institucional de videos de 15 segundos no existe todavía: está solicitado a Dirección Clínica. Cada tarjeta muestra el hueco del video con ese motivo.',
        en: 'The institutional 15-second video catalog does not exist yet: it is requested from the Clinical Director. Each card shows the video slot with that reason.',
      },
      reactivos: [
        {
          id: 'FIS-PLAN-02',
          tipo: 'CHIP_MULTI',
          texto: { es: 'Ejercicios seleccionados', en: 'Selected exercises' },
          ayuda: { es: 'Catálogo institucional — cada uno con video de 15 segundos', en: 'Institutional catalog — each with a 15-second video' },
          opciones: [
            op('SENTARSE_PARARSE', 'Sentarse-pararse', 'Sit-to-stand'),
            op('BANDA_PIERNAS', 'Banda elástica en piernas', 'Leg resistance band'),
            op('MARCHA_PASILLO', 'Marcha en pasillo', 'Corridor walking'),
            op('EQUILIBRIO_TANDEM', 'Equilibrio en tándem', 'Tandem balance'),
            op('ELEVACION_TALONES', 'Elevación de talones', 'Heel raises'),
            op('TRANSFERENCIAS', 'Transferencias', 'Transfers'),
            op('MOVILIDAD_HOMBRO_IZQ', 'Movilidad de hombro izquierdo', 'Left shoulder mobility'),
            op('OTRO', 'Otro', 'Other'),
          ],
        },
        {
          id: 'FIS-PLAN-04',
          tipo: 'CHIP_MULTI',
          texto: {
            es: 'Señales de alarma para que enfermería suspenda la sesión',
            en: 'Alarm signals for nursing to suspend the session',
          },
          opciones: [
            op('DOLOR_TORACICO', 'Dolor torácico', 'Chest pain'),
            op('FALTA_AIRE', 'Falta de aire', 'Shortness of breath'),
            op('MAREO', 'Mareo', 'Dizziness'),
            op('DOLOR_MAYOR_5', 'Dolor mayor a 5/10', 'Pain over 5/10'),
            op('PALIDEZ_SUDORACION', 'Palidez o sudoración', 'Pallor or sweating'),
            op('NEGATIVA', 'Negativa del residente', 'Resident refusal'),
          ],
        },
        {
          id: 'FIS-PLAN-05',
          tipo: 'CHIP_MULTI',
          texto: {
            es: 'Auxiliar de marcha indicado y adecuaciones del entorno',
            en: 'Indicated walking aid and environmental adaptations',
          },
          opciones: [
            { ...op('SIN_CAMBIOS', 'Sin cambios', 'No changes'), exclusivo: true },
            op('ANDADERA', 'Andadera', 'Walker'),
            op('BASTON_CUADRUPLE', 'Bastón cuádruple', 'Quad cane'),
            op('SILLA_RUEDAS', 'Silla de ruedas', 'Wheelchair'),
            op('BARANDAL', 'Barandal', 'Handrail'),
            op('ANTIDERRAPANTE', 'Antiderrapante', 'Non-slip surface'),
            op('ALTURA_CAMA', 'Altura de cama', 'Bed height'),
            op('ILUMINACION_NOCTURNA', 'Iluminación nocturna', 'Night lighting'),
          ],
        },
        {
          id: 'FIS-PLAN-06',
          tipo: 'TEXT',
          texto: { es: 'Indicación específica para el turno nocturno', en: 'Specific instruction for the night shift' },
          filas: 2,
          maxLargo: 300,
        },
      ],
    },

    /* ── 7 ─────────────────────────────────────────────────────────────── */
    {
      n: 7,
      clave: 'ALERTAS_FIRMA',
      titulo: { es: 'Alertas, firma y siguiente cita', en: 'Alerts, signature and next appointment' },
      minutos: 2,
      llenaPor: 'ESPECIALISTA',
      nota: { es: 'Sin firma, la visita no cuenta como cumplida.', en: 'Without a signature the visit does not count as complete.' },
      reactivos: [
        {
          id: 'FIS-ALERT-01',
          tipo: 'OPTION_SINGLE',
          texto: { es: 'Nivel de alerta que deja este residente para el equipo', en: 'Alert level this resident leaves for the team' },
          opciones: [
            op('VERDE', 'Verde — sin cambios, continuar', 'Green — no changes, continue'),
            op('AMARILLO', 'Amarillo — vigilar, revisar en Morning Briefing', 'Amber — monitor, review at Morning Briefing'),
            op('ROJO', 'Rojo — acción en menos de 24 h', 'Red — action within 24 h'),
          ],
        },
        {
          id: 'FIS-ALERT-02',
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
          id: 'FIS-ALERT-03',
          tipo: 'OPTION_SINGLE',
          texto: {
            es: '¿Este hallazgo obliga a adelantar la valoración de otro especialista?',
            en: 'Does this finding force bringing forward another specialist’s assessment?',
          },
          opciones: [op('NO', 'No', 'No'), op('SI', 'Sí', 'Yes')],
        },
        {
          id: 'FIS-ALERT-03b', nuestro: ['id'],
          tipo: 'TEXT',
          texto: { es: '¿Cuál y para cuándo?', en: 'Which one and by when?' },
          muestraSi: { campo: 'FIS-ALERT-03', igual: 'SI' },
          filas: 2,
          maxLargo: 300,
        },
              {
          id: 'FIS-CIERRE-01',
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
          es: 'La forma que debe tomar la firma bajo la NOM-004-SSA3-2012 — nombre y cédula con sello interno, firma electrónica de tercero, o firma manuscrita escaneada — está solicitada a Legal. El botón existe pero no produce todavía ningún efecto legal.',
          en: 'The form the signature must take under NOM-004-SSA3-2012 is requested from Legal. The button exists but produces no legal effect yet.',
        },
      },
    },
  ],
}
