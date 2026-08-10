/**
 * F-02 · Nutrición — «Estado nutricional, masa muscular y deglución».
 *
 * Cadencia: semanas 2, 8 y 14 del ciclo, con monitoreo diario de charola por
 * enfermería. Duración: 15 minutos de valoración + 15 minutos de diseño de plan.
 *
 * Es el más largo de los cinco formatos y el único cuyo Bloque 1 publica, para
 * cada fila, la condición de alerta automática. Esa columna se transcribe: sin
 * ella el bloque parece informativo, y en realidad es la mitad del motor de
 * vigilancia nutricional.
 *
 * Tres escalas completas viven en el catálogo y no aquí (MNA-SF, SARC-F,
 * EAT-10). MNA-SF está transcrita pese a la marca de Nestlé porque el
 * cuadernillo publica su contenido operativo; lo que falta es la autorización
 * para usarla, no el instrumento — ver src/scales/definitions/mna-sf.js.
 *
 * Dos reglas de este formato son operativas, no dietéticas, y el cuadernillo
 * insiste en ellas con casos reales:
 *  · NUT-ENT-02, cualquier respuesta distinta de la primera genera interconsulta
 *    odontológica («una residente que "ya no puede masticar carne" pidió dieta
 *    vegana; el problema real era dental y nunca se escaló»).
 *  · NUT-ENT-04, «para no molestar al personal» genera una tarea para el
 *    supervisor de enfermería, no una recomendación dietética.
 *
 * ⚠ PROVISIONAL.
 */

const op = (valor, es, en) => ({ valor, label: { es, en } })

export const F02 = {
  clave: 'F-02',
  version: 'v0-provisional',
  provisional: true,
  titulo: { es: 'Nutrición', en: 'Nutrition' },
  subtitulo: { es: 'Estado nutricional, masa muscular y deglución', en: 'Nutritional status, muscle mass and swallowing' },
  duracion: { es: '15 min de valoración + 15 min de diseño de plan', en: '15 min assessment + 15 min plan design' },
  cadencia: {
    semanas: [2, 8, 14],
    nota: {
      es: 'semanas 2, 8 y 14 · monitoreo diario de charola por enfermería',
      en: 'weeks 2, 8 and 14 · daily tray monitoring by nursing',
    },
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

    /* ── 1 ─────────────────────────────────────────────────────────────── */
    {
      n: 1,
      clave: 'CONTEXTO',
      titulo: { es: 'Contexto precargado (sólo lectura)', en: 'Preloaded context (read-only)' },
      minutos: 0,
      llenaPor: 'SISTEMA',
      soloLectura: true,
      nota: {
        es: 'Ejemplo real del expediente actual: en el informe de julio del Sr. Gustavo aparece «FEMENINO de 66 años» cuando su VGI del 4 de mayo lo identifica como masculino. Con el sexo precargado desde el Módulo 1, ese error deja de ser posible.',
        en: 'A real case from the current record: Mr Gustavo’s July report reads "FEMALE, 66" while his 4 May VGI identifies him as male. With sex preloaded from Module 1 that error stops being possible.',
      },
      filas: [
        {
          dato: { es: 'Curva de peso de 6 meses', en: '6-month weight curve' },
          vivo: 'PESO',
          fuente: { es: 'Enfermería (mensual)', en: 'Nursing (monthly)' },
          alertaSi: { es: 'Pérdida mayor a 5 % en 3 meses o 10 % en 6 meses', en: 'Loss greater than 5 % in 3 months or 10 % in 6 months' },
          disponible: 'PARCIAL',
          falta: {
            es: 'El peso se registra como signo vital, pero no hay talla en el modelo, así que el IMC sólo se calcula con la talla capturada en este formato',
            en: 'Weight is recorded as a vital sign, but height is not modelled, so BMI is computed only from the height captured in this form',
          },
        },
        {
          dato: { es: 'Porcentaje de charola consumido', en: 'Percentage of tray consumed' },
          vivo: 'CHAROLA',
          fuente: { es: 'Enfermería, cada tiempo de comida', en: 'Nursing, at every meal' },
          alertaSi: { es: 'Promedio semanal menor a 75 %', en: 'Weekly average under 75 %' },
          disponible: true,
        },
        {
          dato: { es: 'Líquidos ingeridos al día', en: 'Daily fluid intake' },
          fuente: { es: 'Enfermería', en: 'Nursing' },
          alertaSi: { es: 'Menos de 1 200 ml al día', en: 'Under 1,200 ml a day' },
          vivo: 'LIQUIDOS_DIA',
          disponible: 'PARCIAL',
          falta: { es: 'Requiere la captura por turno de F-06 (ENF-DIA)', en: 'Requires the F-06 per-shift capture (ENF-DIA)' },
        },
        {
          dato: { es: 'Patrón intestinal', en: 'Bowel pattern' },
          fuente: { es: 'Enfermería', en: 'Nursing' },
          alertaSi: { es: 'Más de 3 días sin evacuar', en: 'More than 3 days without a bowel movement' },
          vivo: 'PATRON_INTESTINAL',
          disponible: 'PARCIAL',
          falta: { es: 'Requiere la captura por turno de F-06 (ENF-DIA)', en: 'Requires the F-06 per-shift capture (ENF-DIA)' },
        },
        {
          dato: { es: 'Diagnósticos y restricciones activas', en: 'Diagnoses and active restrictions' },
          fuente: { es: 'Módulo 1 y VGI', en: 'Module 1 and the VGI' },
          alertaSi: { es: 'Cambio desde la última visita', en: 'Change since the last visit' },
          disponible: 'PARCIAL',
          falta: {
            es: 'Las restricciones existen en el Módulo 7; el corte «cambio desde la última visita» depende de persistir las valoraciones',
            en: 'Restrictions exist in Module 7; the "change since the last visit" cut-off depends on persisting assessments',
          },
        },
        {
          dato: { es: 'Estado dental y prótesis', en: 'Dental status and dentures' },
          fuente: { es: 'VGI / odontología', en: 'VGI / dentistry' },
          alertaSi: { es: 'Piezas rotas o prótesis mal ajustada', en: 'Broken teeth or ill-fitting dentures' },
          disponible: false,
          falta: { es: 'No hay módulo de odontología', en: 'There is no dentistry module' },
        },
        {
          dato: { es: 'Eventos: caída, cirugía, hospitalización', en: 'Events: fall, surgery, hospitalisation' },
          vivo: 'EVENTOS',
          // The kinds this row names, so the resolver can say which of them the
          // event model can actually tell apart.
          tipos: ['caida', 'cirugia', 'hospitalizacion'],
          fuente: { es: 'Registro de eventos', en: 'Event registry' },
          alertaSi: { es: 'Cualquier evento en el periodo', en: 'Any event within the period' },
          disponible: true,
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
          es: 'Pendiente de la VGI firmada (semana 1). El Cuadro de Prioridades ya existe en F-05, pero su catálogo cerrado de problemas y el semáforo automático siguen solicitados a Geriatría y a Dirección.',
          en: 'Pending the signed VGI (week 1). The Cuadro de Prioridades exists in F-05, but its closed problem catalog and automatic traffic light are still requested from Geriatrics and Direction.',
        },
      },
    },

    /* ── 3 ─────────────────────────────────────────────────────────────── */
    {
      n: 3,
      clave: 'BATERIA',
      titulo: { es: 'Batería núcleo', en: 'Core battery' },
      // 8-10, no 10-12: es el valor de la columna «Min» de la anatomía
      // publicada (Manual §3, p.5, fila «3 · Batería núcleo», celda en x≈344 —
      // el «8-» se recupera de la corrida que el extractor desprende). Ese es
      // el único minutaje por bloque que publica documento alguno, y los siete
      // bloques de F-01 y F-03 ya lo respetan.
      minutos: [8, 10],
      llenaPor: 'ESPECIALISTA',
      secciones: [
        {
          titulo: { es: '3.1 · Antropometría', en: '3.1 · Anthropometry' },
          tipoSeccion: 'ANTROPOMETRIA',
          reactivos: [
            {
              id: 'NUT-ANT-01',
              tipo: 'OPTION_SINGLE',
              texto: { es: 'Método de obtención del peso', en: 'How the weight was obtained' },
              obligatorio: true,
              opciones: [
                op('BASCULA_PIE', 'Báscula de pie', 'Standing scale'),
                op('BASCULA_SILLA', 'Báscula de silla', 'Chair scale'),
                op('BASCULA_CAMA', 'Báscula de cama', 'Bed scale'),
                op('FORMULA', 'Estimado por fórmula', 'Estimated by formula'),
              ],
              ayuda: {
                es: 'Campo obligatorio. Si es estimado, el sistema marca el dato con un asterisco en todas las gráficas y advierte que puede variar entre 2 y 5 kg, para que no se interprete como cambio real.',
                en: 'Mandatory field. If estimated, the system marks the value with an asterisk on every chart and warns it may vary by 2 to 5 kg, so it is not read as a real change.',
              },
            },
            // El cuadernillo lista estas cuatro medidas sin identificador propio.
            // Los ids son nuestros, derivados de NUT-ANT-01, para que el dato
            // tenga nombre de campo — ✚ marcado como añadido nuestro.
            // Rango publicado — Manual §2.2, hallazgo 3: «Validación de rango:
            // un peso fuera de 25-200 kg no se puede guardar». Sólo el id es nuestro.
            { id: 'NUT-ANT-01a', nuestro: ['id'], tipo: 'NUMBER', texto: { es: 'Peso', en: 'Weight' }, unidad: 'kg', rango: [25, 200], paso: 0.1 },
            { id: 'NUT-ANT-01b', nuestro: ['id', 'rango'], tipo: 'NUMBER', texto: { es: 'Talla', en: 'Height' }, unidad: 'm', rango: [1.1, 2.2], paso: 0.01 },
            {
              id: 'NUT-ANT-01c', nuestro: ['id', 'rango'],
              tipo: 'NUMBER',
              texto: { es: 'Circunferencia de pantorrilla, pierna dominante', en: 'Calf circumference, dominant leg' },
              unidad: 'cm',
              rango: [15, 70],
              paso: 0.1,
              // Manual §2.2, hallazgo 6: «Una pantorrilla pasa de 29 a 34 cm en un
              // mes, sin nota que lo explique» → «Cambio mayor a 2 cm en un mes
              // exige confirmar la medición y responder si hay edema». The
              // threshold is published; the previous measurement is not stored
              // by the platform (VitalType has no calf circumference), so the
              // warning cannot fire yet — said on screen rather than silently.
              cambioImplausible: { delta: 2, ventanaMeses: 1 },
              faltaPrevio: {
                es: 'La regla publicada — cambio mayor a 2 cm en un mes exige confirmar la medición y responder si hay edema — no se puede evaluar: la plataforma no guarda la circunferencia de pantorrilla, así que no hay medición previa contra la cual comparar.',
                en: 'The published rule — a change over 2 cm in a month requires confirming the reading and answering about oedema — cannot be evaluated: the platform does not store calf circumference, so there is no previous measurement to compare against.',
              },
            },
            { id: 'NUT-ANT-01d', nuestro: ['id', 'rango'], tipo: 'NUMBER', texto: { es: 'Circunferencia de brazo', en: 'Arm circumference' }, unidad: 'cm', rango: [10, 60], paso: 0.1 },
            {
              id: 'NUT-ANT-02',
              tipo: 'OPTION_SINGLE',
              texto: { es: 'Interpretación de la circunferencia de pantorrilla', en: 'Interpretation of the calf circumference' },
              opciones: [
                op('ACEPTABLE', 'Igual o mayor a 31 cm — masa muscular aceptable', '31 cm or more — acceptable muscle mass'),
                op('BAJA', 'Menor a 31 cm — señal de masa muscular baja', 'Under 31 cm — sign of low muscle mass'),
                op('NO_MEDIBLE', 'No medible', 'Not measurable'),
              ],
            },
            {
              id: 'NUT-ANT-03',
              tipo: 'OPTION_SINGLE',
              texto: { es: '¿Hay edema que pueda alterar la medición?', en: 'Is there oedema that could alter the measurement?' },
              opciones: [
                op('NO', 'No', 'No'),
                op('PANTORRILLA', 'Sí, en pantorrilla', 'Yes, in the calf'),
                op('GENERALIZADO', 'Sí, generalizado', 'Yes, generalised'),
              ],
              ayuda: {
                es: 'Pregunta añadida por un hallazgo real: en abril se registró pantorrilla de 35 cm con la anotación «hinchada» y luego 31 cm en mayo. Sin este campo, el sistema leería una pérdida de 4 cm de músculo que nunca ocurrió.',
                en: 'Added because of a real finding: a 35 cm calf was recorded in April annotated "swollen", then 31 cm in May. Without this field the system would read a 4 cm muscle loss that never happened.',
              },
            },
          ],
        },
        {
          titulo: { es: '3.2 · MNA-SF — Cribado nutricional (0 a 14 puntos)', en: '3.2 · MNA-SF — Nutritional screening (0 to 14 points)' },
          nota: {
            es: 'Contenido operativo de los seis dominios del instrumento. La redacción literal debe tomarse del formato oficial del MNA®; ver nota de licencia en el manual.',
            en: 'Operational content of the instrument’s six domains. The literal wording must be taken from the official MNA® form; see the licence note in the manual.',
          },
          escala: 'MNA_SF',
        },
        {
          titulo: { es: '3.3 · SARC-F — Cribado de sarcopenia (0 a 10 puntos)', en: '3.3 · SARC-F — Sarcopenia screening (0 to 10 points)' },
          nota: {
            es: 'Cinco preguntas, menos de 2 minutos. Detecta la pérdida de músculo que el peso solo no muestra.',
            en: 'Five questions, under 2 minutes. It detects the muscle loss that weight alone does not show.',
          },
          escala: 'SARC_F',
        },
        {
          titulo: { es: '3.4 · EAT-10 — Cribado de disfagia (0 a 40 puntos)', en: '3.4 · EAT-10 — Dysphagia screening (0 to 40 points)' },
          nota: {
            es: 'Se aplica siempre en la valoración basal y en el cierre; en las intermedias sólo si hay disparador. Cada reactivo: 0 = ningún problema, 4 = problema serio.',
            en: 'Always applied at the baseline and closing assessments; at intermediate ones only if a trigger fires. Each item: 0 = no problem, 4 = serious problem.',
          },
          escala: 'EAT_10',
        },
        {
          titulo: { es: '3.5 · Entrevista dirigida (4 minutos)', en: '3.5 · Directed interview (4 minutes)' },
          reactivos: [
            {
              id: 'NUT-ENT-01',
              tipo: 'OPTION_SINGLE',
              texto: { es: 'Comparado con hace 3 meses, ¿cómo está su apetito?', en: 'Compared with 3 months ago, how is your appetite?' },
              opciones: [
                op('MEJOR', 'Mejor', 'Better'),
                op('IGUAL', 'Igual', 'The same'),
                op('POCO_MENOS', 'Un poco menos', 'A little less'),
                op('MUCHO_MENOS', 'Mucho menos', 'Much less'),
              ],
            },
            {
              id: 'NUT-ENT-02',
              tipo: 'OPTION_SINGLE',
              texto: { es: '¿Puede masticar sin molestia?', en: 'Can you chew without discomfort?' },
              opciones: [
                op('SIN_PROBLEMA', 'Sin problema', 'No problem'),
                op('CARNE', 'Le cuesta la carne', 'Meat is difficult'),
                op('CASI_TODO', 'Le cuesta casi todo', 'Almost everything is difficult'),
                op('PROTESIS_LASTIMA', 'Usa prótesis y le lastima', 'Wears dentures and they hurt'),
                op('SIN_PIEZAS', 'No tiene piezas suficientes', 'Does not have enough teeth'),
              ],
              ayuda: {
                es: 'Si marca cualquier opción distinta de la primera, el sistema genera automáticamente una interconsulta a odontología y propone ajuste de textura. En el expediente actual, una residente que «ya no puede masticar carne» pidió dieta vegana; el problema real era dental y nunca se escaló.',
                en: 'Any option other than the first automatically generates a dentistry referral and proposes a texture adjustment. In the current record, a resident who "can no longer chew meat" asked for a vegan diet; the real problem was dental and was never escalated.',
              },
              disparaTarea: {
                cuandoDistintoDe: 'SIN_PROBLEMA',
                titulo: { es: 'Interconsulta a odontología y propuesta de ajuste de textura', en: 'Dentistry referral and proposed texture adjustment' },
                destino: { es: 'Odontología', en: 'Dentistry' },
              },
            },
            {
              id: 'NUT-ENT-03',
              tipo: 'OPTION_SINGLE',
              texto: { es: '¿Cuántos vasos de líquido toma al día?', en: 'How many glasses of liquid do you drink a day?' },
              opciones: [
                op('MENOS_3', 'Menos de 3', 'Fewer than 3'),
                op('3_5', 'De 3 a 5', '3 to 5'),
                op('6_8', 'De 6 a 8', '6 to 8'),
                op('MAS_8', 'Más de 8', 'More than 8'),
              ],
            },
            {
              id: 'NUT-ENT-04',
              tipo: 'OPTION_SINGLE',
              texto: { es: 'Si toma poco líquido, ¿por qué?', en: 'If you drink little, why?' },
              opciones: [
                op('SIN_SED', 'No le da sed', 'Not thirsty'),
                op('NO_IR_BANO', 'Para no ir al baño', 'To avoid going to the toilet'),
                op('NO_MOLESTAR', 'Para no molestar al personal', 'To avoid bothering the staff'),
                op('CUESTA_TRAGAR', 'Le cuesta tragar', 'Swallowing is difficult'),
                op('NO_APLICA', 'No aplica', 'Not applicable'),
              ],
              ayuda: {
                es: 'La opción «para no molestar al personal» es un hallazgo real y NO es un problema nutricional: es operativo. Al marcarla, el sistema genera una tarea para el supervisor de enfermería, no sólo una recomendación dietética.',
                en: '"To avoid bothering the staff" is a real finding and is NOT a nutritional problem: it is operational. Selecting it generates a task for the nursing supervisor, not only a dietary recommendation.',
              },
              disparaTarea: {
                cuandoIgual: 'NO_MOLESTAR',
                titulo: { es: 'Tarea para el supervisor de enfermería — el residente restringe líquidos por no molestar', en: 'Task for the nursing supervisor — the resident restricts fluids so as not to bother staff' },
                destino: { es: 'Supervisión de enfermería', en: 'Nursing supervision' },
              },
            },
            {
              id: 'NUT-ENT-05',
              tipo: 'OPTION_SINGLE',
              texto: { es: '¿Cómo va del estreñimiento?', en: 'How is your constipation?' },
              opciones: [
                op('SIN_PROBLEMA', 'Sin problema', 'No problem'),
                op('OCASIONAL', 'Ocasional', 'Occasional'),
                op('FRECUENTE', 'Frecuente', 'Frequent'),
                op('LAXANTE', 'Usa laxante', 'Uses a laxative'),
              ],
            },
            {
              id: 'NUT-ENT-06',
              tipo: 'QUOTE',
              texto: { es: '¿Qué le gustaría comer que hoy no le sirven?', en: 'What would you like to eat that you are not served today?' },
              ayuda: { es: 'En sus palabras.', en: 'In their own words.' },
            },
            {
              id: 'NUT-ENT-07',
              tipo: 'OPTION_SINGLE',
              texto: { es: 'Clasificación de la petición del residente', en: 'Classification of the resident’s request' },
              opciones: [
                op('AUTORIZA', 'Compatible con el plan, se autoriza', 'Compatible with the plan, authorised'),
                op('AUTORIZA_PARCIAL', 'Compatible con ajuste, se autoriza parcialmente', 'Compatible with an adjustment, partially authorised'),
                op('CONTRAINDICADA', 'Contraindicada clínicamente', 'Clinically contraindicated'),
                op('VALORACION_MEDICA', 'Requiere valoración médica', 'Requires medical assessment'),
              ],
            },
            {
              id: 'NUT-ENT-07b', nuestro: ['id'],
              tipo: 'TEXT',
              texto: { es: 'Motivo clínico de la respuesta', en: 'Clinical reason for the decision' },
              muestraSiEnConjunto: { campo: 'NUT-ENT-07', en: ['CONTRAINDICADA', 'VALORACION_MEDICA'] },
              obligatorio: true,
              filas: 2,
              ayuda: {
                es: 'Obligatorio si se niega. Este campo sustituye a las notas de opinión. En un expediente clínico que la familia puede solicitar conforme a la NOM-004-SSA3-2012, la razón debe ser clínica y verificable, no un juicio sobre el residente. Frases como «es meramente un capricho» no deben existir en el expediente: lo correcto es registrar el motivo clínico y la decisión informada del residente.',
                en: 'Mandatory if the request is denied. This field replaces opinion notes. In a clinical record the family may request under NOM-004-SSA3-2012, the reason must be clinical and verifiable, not a judgement about the resident. Phrases such as "it is merely a whim" must not exist in the record: what belongs there is the clinical reason and the resident’s informed decision.',
              },
            },
          ],
        },
      ],
    },

    /* ── 4 ─────────────────────────────────────────────────────────────── */
    {
      n: 4,
      clave: 'CONDICIONALES',
      titulo: { es: 'Condicionales', en: 'Conditionals' },
      minutos: [0, 5],
      llenaPor: 'ESPECIALISTA',
      nota: {
        es: 'Se despliegan solas cuando el Bloque 3 las dispara. Una vez abiertas no se pueden saltar.',
        en: 'They unfold on their own when Block 3 triggers them. Once open they cannot be skipped.',
      },
      condicionales: [],
      // Las seis reglas están publicadas; ninguna se puede construir todavía
      // porque cada una abre un subformato o protocolo que el cuadernillo no
      // desarrolla. Se listan con su disparador para que el vacío sea visible.
      condicionalesPendientes: [
        {
          disparo: { es: 'EAT-10 igual o mayor a 3', en: 'EAT-10 3 or more' },
          abre: { es: 'Protocolo de disfagia: prueba de deglución, textura IDDSI, postura segura, derivación', en: 'Dysphagia protocol: swallow test, IDDSI texture, safe posture, referral' },
        },
        {
          disparo: { es: 'MNA-SF igual o menor a 11', en: 'MNA-SF 11 or less' },
          abre: { es: 'Recordatorio de 24 horas, cálculo de kcal/kg y g de proteína/kg, plan de densificación', en: '24-hour recall, kcal/kg and protein g/kg calculation, densification plan' },
        },
        {
          disparo: { es: 'SARC-F igual o mayor a 4', en: 'SARC-F 4 or more' },
          abre: { es: 'Plan proteico distribuido, 25 a 30 g por comida, coordinación obligatoria con fisioterapia', en: 'Distributed protein plan, 25 to 30 g per meal, mandatory coordination with physiotherapy' },
        },
        {
          disparo: { es: 'Pérdida de peso mayor a 5 % en 3 meses', en: 'Weight loss greater than 5 % in 3 months' },
          abre: { es: 'Alerta roja, revisión médica en menos de 72 horas, búsqueda de causa', en: 'Red alert, medical review within 72 hours, search for the cause' },
        },
        {
          disparo: { es: 'Diabetes, ERC, herida o úlcera', en: 'Diabetes, CKD, wound or ulcer' },
          abre: { es: 'Subformato de dieta terapéutica específica', en: 'Specific therapeutic-diet subform' },
        },
        {
          disparo: { es: 'Post-fractura o post-cirugía', en: 'Post-fracture or post-surgery' },
          abre: { es: 'Protocolo de recuperación: proteína, vitamina D, coordinación con fisio', en: 'Recovery protocol: protein, vitamin D, coordination with physio' },
        },
      ],
      avisoParcial: {
        es: 'Caso real que justifica la cuarta regla: una residente perdió 7 kg en dos meses (más del 10 % de su peso) y la nota lo describió como evolución positiva. Con esta regla el sistema habría abierto alerta roja de forma automática. Los disparadores de MNA-SF, SARC-F y EAT-10 ya funcionan y se muestran arriba; lo que falta es el subformato que cada uno abre, porque el cuadernillo nombra el protocolo pero no publica su contenido.',
        en: 'The real case behind the fourth rule: a resident lost 7 kg in two months (over 10 % of her weight) and the note described it as positive progress. With this rule the system would have opened a red alert automatically. The MNA-SF, SARC-F and EAT-10 triggers already work and are shown above; what is missing is the subform each one opens, because the booklet names the protocol without publishing its content.',
      },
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
          id: 'NUT-JUI-01',
          tipo: 'OPTION_SINGLE',
          texto: { es: 'Diagnóstico nutricional', en: 'Nutritional diagnosis' },
          opciones: [
            op('NORMAL', 'Estado nutricional normal', 'Normal nutritional status'),
            op('RIESGO', 'Riesgo de desnutrición', 'At risk of malnutrition'),
            op('DESNUTRICION', 'Desnutrición', 'Malnutrition'),
            op('SOBREPESO_BAJA_MASA', 'Sobrepeso con baja masa muscular', 'Overweight with low muscle mass'),
            op('OBESIDAD_SARCOPENICA', 'Obesidad sarcopénica', 'Sarcopenic obesity'),
          ],
        },
        {
          id: 'NUT-JUI-02', nuestro: ['rango'],
          tipo: 'NUMBER',
          texto: { es: 'Requerimiento de energía', en: 'Energy requirement' },
          unidad: 'kcal/día',
          rango: [500, 4000],
          paso: 10,
          nota: {
            es: 'El cuadernillo marca los tres requerimientos como «calculados por el sistema», pero no publica la fórmula ni el factor de actividad. Se capturan a mano y el cálculo queda solicitado a Dirección Clínica.',
            en: 'The booklet marks the three requirements as "calculated by the system" but publishes neither the formula nor the activity factor. They are captured by hand and the calculation is requested from Clinical Direction.',
          },
        },
        { id: 'NUT-JUI-02b', nuestro: ['id', 'rango'], tipo: 'NUMBER', texto: { es: 'Requerimiento de proteína', en: 'Protein requirement' }, unidad: 'g/día', rango: [10, 250], paso: 1 },
        { id: 'NUT-JUI-02c', nuestro: ['id', 'rango'], tipo: 'NUMBER', texto: { es: 'Requerimiento de proteína por kilo', en: 'Protein requirement per kilo' }, unidad: 'g/kg/día', rango: [0.4, 3], paso: 0.1 },
        { id: 'NUT-JUI-02d', nuestro: ['id', 'rango'], tipo: 'NUMBER', texto: { es: 'Requerimiento de líquidos', en: 'Fluid requirement' }, unidad: 'ml/día', rango: [500, 4000], paso: 50 },
        {
          id: 'NUT-JUI-03',
          tipo: 'META',
          texto: { es: 'Meta del ciclo, medible y con fecha', en: 'Cycle goal, measurable and dated' },
        },
      ],
    },

    /* ── 6 ─────────────────────────────────────────────────────────────── */
    {
      n: 6,
      clave: 'PLAN',
      // «Cada línea del plan se convierte en una tarjeta» (Manual §6). Las que
      // el cuadernillo dirige explícitamente a enfermería:
      //   NUT-PLAN-05b «Forma de registro de los líquidos» — vaso marcado,
      //     ofrecer en cada ronda, recordatorio vespertino, registro por turno
      //   NUT-PLAN-07 «Registro que se pide a enfermería en cada tiempo de comida»
      // NO genera tarjeta NUT-PLAN-06: el cuadernillo la llama «tarjeta de
      // charola … lo que ve cocina y enfermería JUNTO AL PLATO» — es
      // informativa, no una tarea que se marque Hecho / No hecho.
      generaTarjetas: [
        {
          desde: 'NUT-PLAN-05b',
          porOpcion: true,
          detalle: [{ campo: 'NUT-PLAN-05', etiqueta: { es: 'Meta del día', en: 'Daily goal' }, unidad: 'ml' }],
        },
        {
          desde: 'NUT-PLAN-07',
          porOpcion: true,
          cadencia: { es: 'en cada tiempo de comida', en: 'at every meal' },
        },
      ],
      titulo: { es: 'Plan ejecutable', en: 'Executable plan' },
      minutos: [8, 10],
      llenaPor: 'ESPECIALISTA',
      reactivos: [
        {
          id: 'NUT-PLAN-01',
          tipo: 'OPTION_SINGLE',
          texto: { es: 'Textura de los alimentos (escala IDDSI)', en: 'Food texture (IDDSI scale)' },
          // 02_02 p.9 imprime el nivel IDDSI junto a cada opción («…tamaño
          // bocado 6 · …y húmedo 5 · Puré 4»): el número es contenido
          // publicado, no una clave de máquina.
          puntuado: true,
          opciones: [
            op(7, 'Normal', 'Regular'),
            op(6, 'Suave y tamaño bocado', 'Soft and bite-sized'),
            op(5, 'Picado y húmedo', 'Minced and moist'),
            op(4, 'Puré', 'Pureed'),
            op(3, 'Licuado', 'Liquidised'),
          ],
        },
        {
          id: 'NUT-PLAN-02',
          tipo: 'OPTION_SINGLE',
          texto: { es: 'Textura de los líquidos', en: 'Drink thickness' },
          // Los cinco niveles IDDSI se imprimen, igual que en NUT-PLAN-01: p.9,
          // y=570.00 «Normal 0 · Ligeramente espeso 1 · Poco espeso 2 ·
          // Moderadamente espeso 3» y y=540.75 «Extremadamente espeso 4».
          //
          // Un comentario anterior afirmaba que este reactivo «no imprime
          // ninguno». Salía de leer la línea sin recuperar los glifos que el
          // extractor desprende al pie de la página: el «0» de «Normal» es uno
          // de ellos, y aparece en el content-stream justo entre «Normal» y la
          // «L» —también desprendida— de «Ligeramente». Con el nivel oculto, la
          // pantalla mandaba a cocina «poco espeso» sin el número IDDSI, que es
          // el que la cocina prepara y el único común a todo el gremio.
          puntuado: true,
          opciones: [
            op(0, 'Normal', 'Thin'),
            op(1, 'Ligeramente espeso', 'Slightly thick'),
            op(2, 'Poco espeso', 'Mildly thick'),
            op(3, 'Moderadamente espeso', 'Moderately thick'),
            op(4, 'Extremadamente espeso', 'Extremely thick'),
          ],
        },
        {
          id: 'NUT-PLAN-03',
          tipo: 'CHIP_MULTI',
          texto: { es: 'Ajustes al menú', en: 'Menu adjustments' },
          ayuda: { es: 'Se envían al motor MRP del Módulo 7 y a cocina.', en: 'Sent to the Module 7 MRP engine and to the kitchen.' },
          opciones: [
            op('REDUCIR_GUARNICION', 'Reducir porción de guarnición', 'Reduce the side portion'),
            op('AUMENTAR_PROTEINA', 'Aumentar proteína', 'Increase protein'),
            op('COLACION_MATUTINA', 'Colación matutina', 'Morning snack'),
            op('COLACION_VESPERTINA', 'Colación vespertina', 'Afternoon snack'),
            op('FRACCIONAR_5', 'Fraccionar en 5 tiempos', 'Split into 5 meals'),
            op('DENSIFICAR', 'Densificar preparaciones', 'Densify preparations'),
            op('VARIAR_RECETARIO', 'Variar recetario', 'Vary the recipe book'),
          ],
        },
        { id: 'NUT-PLAN-04', tipo: 'TEXT', texto: { es: 'Suplemento indicado — producto y presentación', en: 'Supplement indicated — product and presentation' }, filas: 1 },
        {
          id: 'NUT-PLAN-04b', nuestro: ['id', 'frases'],
          tipo: 'TEXT',
          texto: { es: 'Horario exacto del suplemento', en: 'Exact supplement schedule' },
          obligatorio: true,
          filas: 1,
          frasesSugeridas: [
            { es: '10:30 y 16:00, separado de la comida principal', en: '10:30 and 16:00, apart from the main meal' },
            { es: '11:00, dos horas antes de la comida', en: '11:00, two hours before lunch' },
            { es: '20:30, después de la cena', en: '20:30, after dinner' },
          ],
          ayuda: {
            es: 'El sistema no acepta «con las comidas». Si el suplemento se da junto a la comida, desplaza la ingesta en lugar de sumarse a ella. El horario es campo obligatorio.',
            en: 'The system does not accept "with meals". A supplement given alongside the meal displaces intake instead of adding to it. The schedule is a mandatory field.',
          },
          rechaza: {
            patron: 'con las comidas|con la comida|with meals',
            motivo: {
              es: 'El sistema no acepta «con las comidas»: hay que escribir la hora exacta.',
              en: 'The system does not accept "with meals": an exact time is required.',
            },
          },
        },
        { id: 'NUT-PLAN-05', nuestro: ['rango'], tipo: 'NUMBER', texto: { es: 'Meta de líquidos al día', en: 'Daily fluid target' }, unidad: 'ml', rango: [300, 4000], paso: 50 },
        {
          id: 'NUT-PLAN-05b', nuestro: ['id'],
          tipo: 'CHIP_MULTI',
          texto: { es: 'Forma de registro de los líquidos', en: 'How fluids are recorded' },
          opciones: [
            op('VASO_MARCADO', 'Vaso marcado en la mesa de noche', 'Marked glass on the bedside table'),
            op('CADA_RONDA', 'Ofrecer en cada ronda', 'Offer at every round'),
            op('RECORDATORIO_VESPERTINO', 'Recordatorio en turno vespertino', 'Reminder on the afternoon shift'),
            op('REGISTRO_ENFERMERIA', 'Registro por enfermería en cada tiempo', 'Nursing record at every meal'),
          ],
        },
        {
          id: 'NUT-PLAN-06',
          tipo: 'TEXT',
          texto: { es: 'Tarjeta de charola — texto que ve cocina y enfermería junto al plato', en: 'Tray card — the text the kitchen and nursing see beside the plate' },
          filas: 2,
        },
        {
          id: 'NUT-PLAN-06b', nuestro: ['id'],
          tipo: 'CHIP_MULTI',
          texto: { es: 'Qué muestra la tarjeta de charola', en: 'What the tray card shows' },
          opciones: [
            op('ALERGIAS', 'Alergias visibles', 'Visible allergies'),
            op('TEXTURA', 'Textura', 'Texture'),
            op('RESTRICCION', 'Restricción activa', 'Active restriction'),
            op('APOYO_COMER', 'Apoyo para comer', 'Help with eating'),
            op('SUPERVISION_ATRAGANTAMIENTO', 'Supervisión de atragantamiento', 'Choking supervision'),
          ],
        },
        {
          id: 'NUT-PLAN-07',
          tipo: 'CHIP_MULTI',
          texto: { es: 'Registro que se pide a enfermería en cada tiempo de comida', en: 'What nursing is asked to record at every meal' },
          opciones: [
            op('PORCENTAJE', 'Porcentaje consumido', 'Percentage consumed'),
            op('LIQUIDOS', 'Líquidos', 'Fluids'),
            op('RECHAZO', 'Rechazo y motivo', 'Refusal and reason'),
            op('TOS_VOZ_HUMEDA', 'Tos o voz húmeda', 'Cough or wet voice'),
            op('TIEMPO', 'Tiempo que tardó', 'Time taken'),
          ],
        },
      ],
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
          id: 'NUT-ALERT-01',
          tipo: 'OPTION_SINGLE',
          texto: { es: 'Nivel de alerta que deja este residente para el equipo', en: 'Alert level this resident leaves for the team' },
          opciones: [
            op('VERDE', 'Verde — sin cambios, continuar', 'Green — no changes, continue'),
            op('AMARILLO', 'Amarillo — vigilar, revisar en Morning Briefing', 'Amber — monitor, review at the Morning Briefing'),
            op('ROJO', 'Rojo — acción en menos de 24 h', 'Red — action within 24 h'),
          ],
        },
        {
          id: 'NUT-ALERT-02',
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
          id: 'NUT-ALERT-03',
          tipo: 'OPTION_SINGLE',
          texto: { es: '¿Este hallazgo obliga a adelantar la valoración de otro especialista?', en: 'Does this finding require bringing forward another specialist’s assessment?' },
          opciones: [op('NO', 'No', 'No'), op('SI', 'Sí', 'Yes')],
        },
        {
          id: 'NUT-ALERT-03b', nuestro: ['id', 'frases'],
          tipo: 'TEXT',
          texto: { es: '¿Cuál y para cuándo?', en: 'Which one and by when?' },
          muestraSi: { campo: 'NUT-ALERT-03', igual: 'SI' },
          frasesSugeridas: [
            { es: 'Fisioterapia, dentro de 72 horas', en: 'Physiotherapy, within 72 hours' },
            { es: 'Médico familiar, en menos de 24 horas', en: 'Family physician, within 24 hours' },
            { es: 'Odontología, en la semana en curso', en: 'Dentistry, within the current week' },
          ],
        },
        {
          id: 'NUT-CIERRE-01',
          tipo: 'FECHA_DERIVADA',
          texto: { es: 'Fecha de la próxima visita programada', en: 'Date of the next scheduled visit' },
          bloqueado: {
            motivo: {
              es: 'El cuadernillo la marca «autocalculada por el sistema». Depende del calendario maestro del ciclo, y para nutrición la decisión pendiente 1 sigue abierta: cada 6 semanas no cabe en múltiplos exactos de 16, y el Manual §11 propone cada 8. Ver Manual §11 y §12.1.',
              en: 'The booklet marks it "auto-calculated by the system". It depends on the master cycle calendar, and for nutrition pending decision 1 is still open: every 6 weeks does not fit exact multiples of 16, and Manual §11 proposes every 8. See Manual §11 and §12.1.',
            },
          },
        },
      ],
      firma: {
        campos: { es: 'Nombre y cédula · sello / validación digital LongevAI · timestamp automático', en: 'Name and licence · LongevAI digital seal / validation · automatic timestamp' },
        pendiente: {
          es: 'La firma no está habilitada. Falta que Dirección y Legal definan si exige cédula profesional capturada y si un formato firmado puede enmendarse.',
          en: 'Signing is not enabled. Direction and Legal have yet to define whether it requires a captured professional licence number and whether a signed form may be amended.',
        },
      },
    },
  ],
}
