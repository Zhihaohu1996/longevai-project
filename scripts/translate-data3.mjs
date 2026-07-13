import fs from 'fs'
import path from 'path'

// ============================================================
// PASS 3: Exhaustive translation of ALL remaining English strings
// Direct replacement (not wrapping in t({}))
// ============================================================

const T = [
  // ==================== LONG CLINICAL NARRATIVES ====================
  
  // -- Alerts.jsx --
  ['Mobility score dropped 15pts in 72hrs. TUG test: 18s (was 12s). Balance assessment needed immediately.', 'Puntuación de movilidad cayó 15pts en 72hrs. Prueba TUG: 18s (era 12s). Evaluación de equilibrio necesaria inmediatamente.'],
  ['Social domain score dropped from 68 to 52 (-16pts). Correlates with reduced group activity participation.', 'Dominio social cayó de 68 a 52 (-16pts). Se correlaciona con reducción en participación de actividades grupales.'],
  ['Quarterly protocol compliance review scheduled. Current adherence: 91%. Target: 95%.', 'Revisión trimestral de cumplimiento de protocolos programada. Adherencia actual: 91%. Meta: 95%.'],
  
  // -- ChefDashboard.jsx --
  ['Standard', 'Estándar'],
  ['Pureed', 'En puré'],
  ['Soft-Mechanical', 'Mecánica Suave'],
  ['Diabetic Low-GI', 'Diabética Bajo IG'],
  ['Dairy-Free', 'Sin Lácteos'],
  ['Gluten-Free, Egg-Free', 'Sin Gluten, Sin Huevo'],
  ['Gluten-Free', 'Sin Gluten'],
  ['Egg-Free', 'Sin Huevo'],
  ['Renal-Friendly', 'Adaptada para Riñón'],
  ['Cardiac Low-Sodium', 'Cardíaca Baja en Sodio'],
  ['High-Protein Enriched', 'Enriquecida Alta en Proteína'],
  ['Anti-inflammatory Mediterranean', 'Mediterránea Antiinflamatoria'],
  ['Calorie-Controlled', 'Calorías Controladas'],
  ['Texture-modified, swallow-safe meals required', 'Comidas con textura modificada y seguras para tragar requeridas'],
  ['Strict glucose index control', 'Control estricto de índice glucémico'],
  ['Complete dairy elimination', 'Eliminación completa de lácteos'],
  ['Celiac + egg allergy protocol', 'Protocolo de celíaquía + alergia al huevo'],
  ['Potassium/phosphorus-restricted', 'Restricción de potasio/fósforo'],
  ['Sodium restricted cardiac diet', 'Dieta cardíaca con restricción de sodio'],
  ['Post-surgical recovery nutrition', 'Nutrición para recuperación post-quirúrgica'],
  ['Anti-inflammatory focus', 'Enfoque antiinflamatorio'],
  ['Weight management program', 'Programa de control de peso'],
  ['No restrictions -- standard balanced diet', 'Sin restricciones -- dieta balanceada estándar'],

  // Chef data names
  ['Maria Silva', 'María Silva'],
  ['Roberto Diaz', 'Roberto Díaz'],
  ['Fernando Lopez', 'Fernando López'],
  ['Ana Ruiz', 'Ana Ruiz'],
  ['Carmen Vega', 'Carmen Vega'],
  ['Luis Moreno', 'Luis Moreno'],
  ['Pedro Santos', 'Pedro Santos'],
  ['Isabel Torres', 'Isabel Torres'],
  ['Jose Garcia', 'José García'],
  ['Lucia Fernandez', 'Lucía Fernández'],
  ['Miguel Angel', 'Miguel Ángel'],

  // Chef - Supplier names
  ['Valle Fresh Farms', 'Valle Fresh Farms'],
  ['Pacific Seafood Co', 'Pacific Seafood Co'],
  ['Heritage Grains', 'Heritage Grains'],
  ['Local Organic Produce', 'Local Organic Produce'],
  ['Mountain Dairy Co-op', 'Mountain Dairy Co-op'],
  ['Green Valley Oils', 'Green Valley Oils'],

  // -- ExecutiveDashboard.jsx --
  ['Resident fees ($168,400), Government subsidies ($22,600), Activity programs ($6,200), Other ($4,800)', 'Cuotas de residentes ($168,400), Subsidios gubernamentales ($22,600), Programas de actividades ($6,200), Otros ($4,800)'],
  ['Revenue has grown steadily at ~2% MoM. Q1 FY2026 revenue exceeded forecast by 1.8%. Government subsidies remained stable.', 'Los ingresos han crecido constantemente ~2% MoM. Ingresos T1 FY2026 superaron pronóstico en 1.8%. Subsidios gubernamentales estables.'],
  ['Clinical ($42.50), Nutrition ($18.20), Therapy ($14.50), Admin ($21.80), Facilities ($24.30)', 'Clínico ($42.50), Nutrición ($18.20), Terapia ($14.50), Admin ($21.80), Instalaciones ($24.30)'],
  ['Revenue: $202,000 | Costs: $175,000 | Operating profit: $27,000', 'Ingresos: $202,000 | Costos: $175,000 | Utilidad operativa: $27,000'],
  ['Occupancy trending up from 85% in Oct. Two new admissions will push to 97.5% if confirmed. Waitlist: 3 families.', 'Ocupación en tendencia alcista desde 85% en Oct. Dos nuevas admisiones llevarán a 97.5% si se confirman. Lista de espera: 3 familias.'],
  ['Operating cash: $84,500 | Receivables: $18,200 | Payables: $12,400 | Reserve fund: $45,000', 'Efectivo operativo: $84,500 | Por cobrar: $18,200 | Por pagar: $12,400 | Fondo de reserva: $45,000'],
  ['Cash position improving. All receivables current (<30 days). Reserve fund at 3.2 months of operating costs.', 'Posición de efectivo mejorando. Todas las cuentas por cobrar al día (<30 días). Fondo de reserva a 3.2 meses de costos operativos.'],
  ['Total billed: $207,800 | Collected: $202,000 | Outstanding: $5,800 (2 families >30 days)', 'Total facturado: $207,800 | Cobrado: $202,000 | Pendiente: $5,800 (2 familias >30 días)'],
  ['Collection rate improving. Two outstanding accounts being followed up. Payment plan offered to Family Salazar.', 'Tasa de cobro mejorando. Dos cuentas pendientes en seguimiento. Plan de pago ofrecido a Familia Salazar.'],

  // -- FamilyDoctorDashboard --
  ['Urinalysis positive for E. coli. 3-day course prescribed. Symptoms resolved by Mar 18. Follow-up urinalysis: negative.', 'Urianálisis positivo para E. coli. Tratamiento de 3 días prescrito. Síntomas resueltos para Mar 18. Urianálisis de seguimiento: negativo.'],
  ['GDS improved from 14 to 10, then worsened to 12. Dose increase to 75mg being evaluated in coordination with Dr. Vargas.', 'GDS mejoró de 14 a 10, luego empeoró a 12. Aumento de dosis a 75mg siendo evaluado en coordinación con Dr. Vargas.'],
  ['Pain management essential for mobility and mood. Serotonin syndrome screening weekly -- no symptoms.', 'Manejo del dolor esencial para movilidad y ánimo. Tamizaje semanal de síndrome serotoninérgico -- sin síntomas.'],
  ['Standard post-fracture supplementation. Bone density scan scheduled for 6-month follow-up.', 'Suplementación estándar post-fractura. Densitometría ósea programada para seguimiento a 6 meses.'],
  ['High cardiovascular risk profile. Cholesterol panel pending at W4. Weight management program initiated.', 'Perfil de alto riesgo cardiovascular. Panel de colesterol pendiente en S4. Programa de control de peso iniciado.'],
  ['Dose maintained at 10mg', 'Dosis mantenida en 10mg'],
  ['Started 500mg 2x/day (3 days)', 'Iniciado 500mg 2x/día (3 días)'],
  ['Serotonin syndrome screening weekly -- no symptoms', 'Tamizaje semanal de síndrome serotoninérgico -- sin síntomas'],
  ['Maria Silva: Sertraline + Tramadol -- serotonin monitoring active', 'María Silva: Sertralina + Tramadol -- monitoreo de serotonina activo'],

  // -- FamilyPortal.jsx --
  ['Eleanor completed 4 out of 5 scheduled walking sessions this week. Her grip strength improved to 18kg (up from 15kg). Blood pressure has been stable at 128/78 on average.', 'Eleanor completó 4 de 5 sesiones de caminata programadas esta semana. Su fuerza de agarre mejoró a 18kg (desde 15kg). La presión arterial ha estado estable en 128/78 promedio.'],
  ['Maria Elena Rodriguez', 'María Elena Rodríguez'],
  ['Primary family contact for Eleanor Rodriguez (Room 104). Engaged in care decisions, monthly reviews, and daily update notifications.', 'Contacto familiar principal para Eleanor Rodríguez (Hab. 104). Involucrada en decisiones de cuidado, revisiones mensuales y notificaciones de actualizaciones diarias.'],
  ['Eleanor participated in the music therapy session on Tuesday and was singing along to her favorite songs. Staff noted she seemed particularly happy afterward and chatted with two other residents.', 'Eleanor participó en la sesión de musicoterapia el martes y cantó sus canciones favoritas. El personal notó que parecía particularmente feliz después y conversó con otros dos residentes.'],
  ['Laughed out loud during the comedy movie screening on Wednesday evening.', 'Rió a carcajadas durante la proyección de comedia el miércoles por la noche.'],
  ['Encourage garden club participation -- Eleanor finds it very rewarding.', 'Fomentar participación en club de jardinería -- Eleanor lo encuentra muy gratificante.'],
  ['The nutritionist suggests introducing more Mediterranean-style dishes which Eleanor enjoys.', 'La nutrióloga sugiere introducir más platillos estilo mediterráneo que Eleanor disfruta.'],
  ['Planting new spring flowers with the activity group. Eleanor planted marigolds and sunflowers.', 'Plantando nuevas flores de primavera con el grupo de actividades. Eleanor plantó claveles y girasoles.'],
  ['Singing familiar songs from her youth. Beautiful engagement and visible joy throughout the session.', 'Cantando canciones familiares de su juventud. Hermosa participación y alegría visible durante toda la sesión.'],
  ['Painting watercolors with fellow residents. Eleanor created a beautiful landscape.', 'Pintando acuarelas con otros residentes. Eleanor creó un hermoso paisaje.'],
  ['Fernando birthday party. Eleanor helped organize decorations and made a card.', 'Fiesta de cumpleaños de Fernando. Eleanor ayudó a organizar decoraciones e hizo una tarjeta.'],
  ['Made empanadas with the chef. Eleanor rolled the dough and chose the filling.', 'Hizo empanadas con el chef. Eleanor estiró la masa y eligió el relleno.'],
  ['Watched a classic film with popcorn. Laughed and chatted with neighbors.', 'Vio una película clásica con palomitas. Rió y conversó con vecinos.'],
  ['Gentle stretching and breathing exercises. Eleanor reported feeling relaxed afterward.', 'Estiramientos suaves y ejercicios de respiración. Eleanor reportó sentirse relajada después.'],
  ['Shared memories from her childhood. Other residents were fascinated by her stories.', 'Compartió recuerdos de su infancia. Otros residentes estaban fascinados con sus historias.'],
  ['Brought photos from Easter. Eleanor was very happy.', 'Trajo fotos de Pascua. Eleanor estaba muy feliz.'],
  ['Celebrated Fernando birthday together. Shared cake.', 'Celebraron el cumpleaños de Fernando juntos. Compartieron pastel.'],
  ['Video call from abroad. Eleanor showed her garden work.', 'Videollamada desde el extranjero. Eleanor mostró su trabajo en el jardín.'],
  ['Quiet walk through the garden. Stopped to admire the new flowers.', 'Paseo tranquilo por el jardín. Se detuvo a admirar las nuevas flores.'],
  ['Birthday celebration. Fernando was emotional but happy. They brought his favorite book.', 'Celebración de cumpleaños. Fernando estaba emotivo pero feliz. Trajeron su libro favorito.'],
  ['Regular visit. Played chess together. Fernando seemed in good spirits.', 'Visita regular. Jugaron ajedrez juntos. Fernando parecía de buen ánimo.'],
  ['Please avoid bringing sugary snacks. Diabetic-friendly treats are welcome.', 'Por favor evitar traer golosinas azucaradas. Golosinas aptas para diabéticos son bienvenidas.'],
  ['Won two chess matches on Thursday', 'Ganó dos partidas de ajedrez el jueves'],
  ['Attended only 3 of 7 scheduled activities. However, he showed genuine interest in chess and asked to join the weekly tournament.', 'Asistió solo a 3 de 7 actividades programadas. Sin embargo, mostró interés genuino en ajedrez y pidió unirse al torneo semanal.'],
  ['No incidents. Sleep averages 7 hours. Medication adherence is 100%. Room environment is comfortable and personalized.', 'Sin incidentes. Sueño promedio de 7 horas. Adherencia a medicación al 100%. Ambiente de habitación cómodo y personalizado.'],
  ['Continue chess club -- Fernando finds genuine enjoyment and purpose in it.', 'Continuar club de ajedrez -- Fernando encuentra disfrute genuino y propósito en él.'],

  // -- FinanceDashboard.jsx --
  ['Food price increases (+$800). Special dietary requirements for new admissions (+$500).', 'Incremento en precios de alimentos (+$800). Requerimientos dietéticos especiales para nuevas admisiones (+$500).'],
  ['Emergency plumbing repair ($800). Scheduled elevator maintenance ($400 over estimate).', 'Reparación de plomería de emergencia ($800). Mantenimiento programado de elevador ($400 sobre presupuesto).'],
  ['Best performing cycle. Integrated care coordination reduced incidents by 33%. Family satisfaction reached 92%.', 'Mejor ciclo de rendimiento. Coordinación de cuidado integrado redujo incidentes en 33%. Satisfacción familiar alcanzó 92%.'],

  // -- GeriatricianDashboard.jsx --
  ['Gerontólogo', 'Gerontólogo'],
  ['Geriatra', 'Geriatra'],
  ['Building A, Office 201', 'Edificio A, Consultorio 201'],

  // -- GerontologistDashboard.jsx --
  ['Well-controlled diabetes. Occasional balance issues. Family engaged.', 'Diabetes bien controlada. Problemas ocasionales de equilibrio. Familia involucrada.'],
  ['Progressive frailty. Increased fall incidents. Cognitive decline noted.', 'Fragilidad progresiva. Incidentes de caída incrementados. Deterioro cognitivo notado.'],
  ['Stable overall. Good social engagement. Diet adherence excellent.', 'Estable en general. Buena participación social. Adherencia dietética excelente.'],
  ['Recovering from respiratory episode. Monitoring closely.', 'Recuperándose de episodio respiratorio. Monitoreo cercano.'],
  ['New admission. Assessment phase. Family integration in process.', 'Nueva admisión. Fase de evaluación. Integración familiar en proceso.'],
  ['Good progress in therapy. WHOQOL scores improving.', 'Buen progreso en terapia. Puntuaciones WHOQOL mejorando.'],
  ['Stable condition. Medication optimized. Regular exercise maintained.', 'Condición estable. Medicación optimizada. Ejercicio regular mantenido.'],
  ['Cognitive decline accelerating. Specialist review requested.', 'Deterioro cognitivo acelerándose. Revisión de especialista solicitada.'],

  // -- NursingDashboard.jsx --
  ['Morning vitals stable. BP 130/82. Glucose fasting: 88.', 'Signos vitales matutinos estables. PA 130/82. Glucosa en ayunas: 88.'],
  ['Mild headache reported. Paracetamol given. Resolved.', 'Cefalea leve reportada. Paracetamol administrado. Resuelta.'],
  ['Appetite good. Full breakfast consumed.', 'Apetito bueno. Desayuno completo consumido.'],
  ['Slept well. No nighttime events.', 'Durmió bien. Sin eventos nocturnos.'],

  // -- NutritionistDashboard.jsx --
  ['Nutritionist -- Dietary Planning & Monitoring', 'Nutrióloga -- Planificación Dietética y Monitoreo'],
  ['Clinical Nutrition, Geriatric Dietary Planning', 'Nutrición Clínica, Planificación Dietética Geriátrica'],
  ['Building B, Office 105', 'Edificio B, Consultorio 105'],
  ['BSc Nutrition (Universidad de Barcelona); MSc Clinical Dietetics', 'Lic. en Nutrición (Universidad de Barcelona); Maestría en Dietética Clínica'],
  ['Certified Dietitian-Nutritionist, Geriatric Nutrition Specialist', 'Nutrióloga-Dietista Certificada, Especialista en Nutrición Geriátrica'],

  // -- PhysiotherapistDashboard.jsx --
  ['Physiotherapist -- Mobility & Rehabilitation', 'Fisioterapeuta -- Movilidad y Rehabilitación'],
  ['Geriatric Physiotherapy, Falls Prevention', 'Fisioterapia Geriátrica, Prevención de Caídas'],
  ['Building A, Rehab Center', 'Edificio A, Centro de Rehabilitación'],
  ['BSc Physiotherapy (Universidad Complutense); MSc Geriatric Rehab', 'Lic. en Fisioterapia (Universidad Complutense); Maestría en Rehabilitación Geriátrica'],
  ['Certified Geriatric Physiotherapist, Falls Prevention Specialist', 'Fisioterapeuta Geriátrico Certificado, Especialista en Prevención de Caídas'],

  // -- PsychologistDashboard.jsx --
  ['Risk Level', 'Nivel de Riesgo'],
  ['low', 'bajo'],
  ['moderate', 'moderado'],
  ['high', 'alto'],

  // -- Common short labels still in English --
  ['Specialist in emotional wellbeing for older adults', 'Especialista en bienestar emocional para adultos mayores'],
  ['Focus areas include grief processing', 'Áreas de enfoque incluyen procesamiento del duelo'],
  ['Resolve', 'Resolver'],
  ['No incidents', 'Sin incidentes'],
  ['No changes needed at this time', 'Sin cambios necesarios en este momento'],
  ['Dose maintained', 'Dosis mantenida'],
  ['Continue current', 'Continuar actual'],
  ['Well tolerated', 'Bien tolerado'],
  ['Discontinued', 'Descontinuado'],
  ['Review pending', 'Revisión pendiente'],
  ['Protocol active', 'Protocolo activo'],
  ['Under review', 'En revisión'],
  ['Submitted', 'Enviado'],
  ['In Progress', 'En Progreso'],
  ['Target:', 'Meta:'],
  ['Current:', 'Actual:'],
  ['Previous:', 'Anterior:'],
  ['Trend:', 'Tendencia:'],
  ['Status:', 'Estado:'],
  ['Note:', 'Nota:'],
  ['Notes:', 'Notas:'],
  ['Source:', 'Fuente:'],
  ['Priority:', 'Prioridad:'],
  ['Assigned:', 'Asignado:'],
  ['Duration:', 'Duración:'],
  ['Frequency:', 'Frecuencia:'],
  ['Progress:', 'Progreso:'],
  ['Category:', 'Categoría:'],
  ['Type:', 'Tipo:'],
  ['Date:', 'Fecha:'],
  ['Time:', 'Hora:'],
  ['Severity:', 'Severidad:'],
  ['Location:', 'Ubicación:'],
  ['Response:', 'Respuesta:'],
  ['Outcome:', 'Resultado:'],
  ['Next:', 'Siguiente:'],
  ['Goal:', 'Objetivo:'],
  ['Improving', 'Mejorando'],
  ['Declining', 'En declive'],
  ['No Change', 'Sin cambio'],
  ['Immediate', 'Inmediato'],
  ['Scheduled', 'Programado'],
  ['Deferred', 'Diferido'],
  ['Total', 'Total'],
  ['Today', 'Hoy'],
  ['Yesterday', 'Ayer'],
  ['This week', 'Esta semana'],
  ['Last week', 'Semana pasada'],
  ['This month', 'Este mes'],
  ['Daily', 'Diario'],
  ['Not started', 'No iniciado'],
  ['In progress', 'En progreso'],
  ['On hold', 'En espera'],
  ['Approved', 'Aprobado'],
  ['Rejected', 'Rechazado'],
  ['Archived', 'Archivado'],
]

// Sort by length (longest first)
T.sort((a, b) => b[0].length - a[0].length)

function translateFile(fp) {
  let code = fs.readFileSync(fp, 'utf8')
  let count = 0

  for (const [eng, esp] of T) {
    if (eng === esp) continue
    
    // Replace in single quotes
    const sq = `'${eng}'`
    const sqR = `'${esp}'`
    while (code.includes(sq)) { code = code.replace(sq, sqR); count++ }
    
    // Replace in double quotes
    const dq = `"${eng}"`
    const dqR = `"${esp}"`
    while (code.includes(dq)) { code = code.replace(dq, dqR); count++ }
    
    // Replace in backticks
    const bt = `\`${eng}\``
    const btR = `\`${esp}\``
    while (code.includes(bt)) { code = code.replace(bt, btR); count++ }
  }

  if (count > 0) {
    fs.writeFileSync(fp, code)
    console.log(`${fp}: ${count} translations`)
  }
  return count
}

const dirs = ['src/pages', 'src/components']
let total = 0
for (const dir of dirs) {
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.jsx'))) {
    total += translateFile(path.join(dir, file))
  }
}
console.log(`\nTotal: ${total} translations applied`)
