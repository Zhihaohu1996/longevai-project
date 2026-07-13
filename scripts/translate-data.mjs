import fs from 'fs'
import path from 'path'

// ============================================================
// COMPREHENSIVE ENGLISH → SPANISH TRANSLATION MAP
// For mock data strings NOT wrapped in t({})
// ============================================================

const TRANSLATIONS = {
  // --- Medical Conditions ---
  'Diabetes T2': 'Diabetes T2',
  'Diabetes T1': 'Diabetes T1',
  'Hypertension': 'Hipertensión',
  'Hypertension controlled': 'Hipertensión controlada',
  'Depression': 'Depresión',
  'Depression severe': 'Depresión severa',
  'Osteoarthritis': 'Osteoartritis',
  'Osteoporosis': 'Osteoporosis',
  'Dysphagia': 'Disfagia',
  'Chronic pain': 'Dolor crónico',
  'COPD': 'EPOC',
  'Mild cognitive decline': 'Deterioro cognitivo leve',
  'Mild cognitive impairment': 'Deterioro cognitivo leve',
  'Anxiety': 'Ansiedad',
  'Insomnia': 'Insomnio',
  'Dyslipidemia': 'Dislipidemia',
  'Parkinson': 'Parkinson',
  "Parkinson's": 'Parkinson',
  "Parkinson (early)": 'Parkinson (temprano)',
  'Anemia': 'Anemia',
  'Arthritis': 'Artritis',
  'Heart failure (stable)': 'Insuficiencia cardíaca (estable)',
  'Dementia early': 'Demencia temprana',
  'Dementia (moderate)': 'Demencia (moderada)',
  'Falls risk': 'Riesgo de caídas',
  'Obesity': 'Obesidad',
  'Diabetes T2 controlled': 'Diabetes T2 controlada',

  // --- Status Labels ---
  'Stable': 'Estable',
  'stable': 'estable',
  'Active': 'Activo',
  'active': 'activo',
  'Monitor': 'Monitoreo',
  'monitor': 'monitoreo',
  'Critical': 'Crítico',
  'critical': 'crítico',
  'Available': 'Disponible',
  'In session': 'En sesión',
  'On visit': 'En visita',
  'Completed': 'Completado',
  'completed': 'completado',
  'Pending': 'Pendiente',
  'pending': 'pendiente',
  'overdue': 'vencido',
  'Overdue': 'Vencido',
  'current': 'actual',
  'urgent': 'urgente',
  'ready': 'listo',
  'draft': 'borrador',

  // --- Day Names ---
  'Monday': 'Lunes',
  'Tuesday': 'Martes',
  'Wednesday': 'Miércoles',
  'Thursday': 'Jueves',
  'Friday': 'Viernes',
  'Saturday': 'Sábado',
  'Sunday': 'Domingo',

  // --- Meal Types ---
  'Breakfast': 'Desayuno',
  'Lunch': 'Almuerzo',
  'Dinner': 'Cena',
  'Afternoon Snack': 'Colación',
  'Snack': 'Colación',

  // --- Nutritional Tags ---
  'Low GI': 'Bajo IG',
  'Diabetes-safe': 'Apto para diabetes',
  'High protein': 'Alto en proteína',
  'Low carb': 'Bajo en carbohidratos',
  'Mediterranean': 'Mediterráneo',
  'Anti-inflammatory': 'Antiinflamatorio',
  'Lactose-free': 'Sin lactosa',
  'Gluten-free': 'Sin gluten',
  'High calorie': 'Alto en calorías',
  'Fortified': 'Fortificado',
  'Omega-3': 'Omega-3',
  'Low sodium': 'Bajo en sodio',
  'Soft texture': 'Textura suave',
  'Heart-healthy': 'Cardio-saludable',
  'Dairy-free': 'Sin lácteos',
  'Low fat': 'Bajo en grasa',
  'Iron-rich': 'Rico en hierro',
  'High fiber': 'Alto en fibra',
  'Calcium-rich': 'Rico en calcio',
  'Vitamin D': 'Vitamina D',
  'Potassium-rich': 'Rico en potasio',

  // --- Eaten Status ---
  'Full': 'Completo',
  'Partial': 'Parcial',
  'Refused': 'Rechazado',
  'N/A': 'N/A',

  // --- Kitchen Status ---
  'Queued': 'En cola',
  'Prep': 'Preparación',
  'Cooking': 'Cocinando',
  'Plating': 'Emplatando',
  'Served': 'Servido',

  // --- Dimensions ---
  'Physical': 'Físico',
  'Psychological': 'Psicológico',
  'Social': 'Social',
  'Environmental': 'Ambiental',
  'Functional': 'Funcional',
  'Nutritional': 'Nutricional',
  'Emotional': 'Emocional',
  'Engagement': 'Participación',
  'Safety': 'Seguridad',
  'Clinical': 'Clínico',
  'Nutrition': 'Nutrición',

  // --- Phases ---
  'Assessment': 'Evaluación',
  'Foundation': 'Fundación',
  'Intensive': 'Intensivo',
  'Maintenance': 'Mantenimiento',
  'Risk Assessment': 'Evaluación de Riesgo',
  'Active Training': 'Entrenamiento Activo',
  'Monitoring': 'Monitoreo',
  'Baseline': 'Línea Base',
  'Diet Adjust': 'Ajuste Dietético',
  'Supplement': 'Suplementación',
  'Sustain': 'Sostenimiento',
  'Screening': 'Detección',
  'Intervention': 'Intervención',
  'Follow-up': 'Seguimiento',
  'Titration': 'Titulación',
  'Stabilize': 'Estabilización',
  'Maintain': 'Mantenimiento',

  // --- Report Sections ---
  'Executive Overview': 'Resumen Ejecutivo',
  'KPI Analysis': 'Análisis de KPIs',
  'Resident Outcomes': 'Resultados de Residentes',
  'Financial Summary': 'Resumen Financiero',
  'AI Recommendations': 'Recomendaciones IA',
  'Alert Summary': 'Resumen de Alertas',
  'Assessment Status': 'Estado de Evaluaciones',
  'Risk Changes': 'Cambios de Riesgo',
  'Staff Performance': 'Desempeño de Personal',
  'Clinical Timeline': 'Línea de Tiempo Clínica',
  'Score Evolution': 'Evolución de Puntuación',
  'Intervention Log': 'Registro de Intervenciones',
  'Predictive Outlook': 'Perspectiva Predictiva',
  'Compliance Summary': 'Resumen de Cumplimiento',
  'Gap Analysis': 'Análisis de Brechas',
  'Specialist Metrics': 'Métricas de Especialistas',
  'Action Items': 'Acciones Pendientes',
  'Health Overview': 'Resumen de Salud',
  'Progress': 'Progreso',
  'Upcoming Events': 'Próximos Eventos',
  'Photos & Activities': 'Fotos y Actividades',

  // --- Report Types ---
  'Quarterly': 'Trimestral',
  'Weekly': 'Semanal',
  'Individual': 'Individual',
  'Audit': 'Auditoría',
  'Family': 'Familia',

  // --- Chart/Data labels ---
  'Admissions': 'Admisiones',
  'Discharges': 'Altas',
  'Incidents': 'Incidentes',
  'Wellbeing': 'Bienestar',
  'Adherence': 'Adherencia',
  'Medication': 'Medicación',
  'Dietary': 'Dietético',
  'Exercise': 'Ejercicio',
  'Social Activities': 'Actividades Sociales',
  'Sleep Hygiene': 'Higiene del Sueño',

  // --- Specialist Roles ---
  'Gerontologist': 'Gerontólogo',
  'Geriatrician': 'Geriatra',
  'Psychologist': 'Psicólogo',
  'Nutritionist': 'Nutriólogo',
  'Physiotherapist': 'Fisioterapeuta',
  'Family Medicine': 'Medicina Familiar',
  'Head Nurse': 'Jefa de Enfermería',
  'Head Chef': 'Chef Principal',
  'Nursing Lead': 'Líder de Enfermería',

  // --- Common UI labels ---
  'Resolve': 'Resolver',
  'Room': 'Hab.',
  'Score': 'Puntuación',
  'Multiple': 'Múltiple',
  'Low': 'Bajo',
  'Medium': 'Medio',
  'High': 'Alto',
  'Very High': 'Muy Alto',

  // --- Activity Names ---
  'Garden Club': 'Club de Jardinería',
  'Music Therapy': 'Musicoterapia',
  'Art Workshop': 'Taller de Arte',
  'Cooking Class': 'Clase de Cocina',
  'Birthday Celebration': 'Celebración de Cumpleaños',
  'Chair Yoga': 'Yoga en Silla',
  'Story Circle': 'Círculo de Historias',
  'Movie Night': 'Noche de Cine',

  // --- Priority ---
  'High Priority': 'Alta Prioridad',

  // --- Profile fields (PsychologistDashboard) ---
  'Clinical Psychologist -- Thanatology Specialist': 'Psicóloga Clínica -- Especialista en Tanatología',
  'Geropsychology, Grief & End-of-Life Counseling': 'Gerontopsicología, Duelo y Consejería de Fin de Vida',
  'Ph.D. Clinical Psychology, UNAM; M.A. Thanatology, ITESM': 'Doctorado en Psicología Clínica, UNAM; Maestría en Tanatología, ITESM',
  'Board Certified Geropsychologist, Certified Thanatologist (ALAF)': 'Gerontopsicóloga Certificada, Tanatóloga Certificada (ALAF)',
  'Specialist in emotional wellbeing for older adults. Focus areas include grief processing, end-of-life counseling, depression management, and quality-of-life optimization within residential care settings.': 'Especialista en bienestar emocional para adultos mayores. Áreas de enfoque: procesamiento del duelo, consejería de fin de vida, manejo de depresión y optimización de calidad de vida en entornos de cuidado residencial.',

  // --- Finance categories ---
  'Resident Fees': 'Cuotas de Residentes',
  'Government Subsidies': 'Subsidios Gubernamentales',
  'Donations': 'Donaciones',
  'Other Income': 'Otros Ingresos',
  'Staffing': 'Personal',
  'Medical Supplies': 'Suministros Médicos',
  'Food & Kitchen': 'Alimentos y Cocina',
  'Utilities': 'Servicios',
  'Maintenance': 'Mantenimiento',
  'Insurance': 'Seguros',
  'Technology': 'Tecnología',
  'Administration': 'Administración',
}

// ============================================================
// LONG CLINICAL NARRATIVES TRANSLATION MAP
// ============================================================
const LONG_TRANSLATIONS = new Map([
  // --- ExecutiveDashboard staff status ---
  ['Cocinando', 'Cocinando'],

  // --- Common phrases in data ---
  ['Dose maintained', 'Dosis mantenida'],
  ['No incidents', 'Sin incidentes'],
  ['hours ago', 'horas atrás'],
  ['1 day ago', 'hace 1 día'],
  ['days ago', 'días atrás'],

  // --- Inventory items ---
  ['Chicken breast', 'Pechuga de pollo'],
  ['Salmon fillet', 'Filete de salmón'],
  ['Brown rice', 'Arroz integral'],
  ['Fresh vegetables (mixed)', 'Verduras frescas (mixtas)'],
  ['Olive oil', 'Aceite de oliva'],
  ['Whole wheat bread', 'Pan integral'],
  ['Greek yogurt', 'Yogur griego'],
  ['Fresh fruit (seasonal)', 'Fruta fresca (de temporada)'],
  ['Eggs (organic)', 'Huevos (orgánicos)'],
  ['Milk (whole)', 'Leche (entera)'],
  ['Ground turkey', 'Pavo molido'],
  ['Sweet potatoes', 'Camote'],
  ['Quinoa', 'Quinoa'],
  ['Almonds', 'Almendras'],
  ['Spinach', 'Espinacas'],
  ['Canned tuna', 'Atún enlatado'],
  ['Oat milk', 'Leche de avena'],
  ['Cheese (assorted)', 'Queso (surtido)'],
  ['Lentils', 'Lentejas'],
  ['Coconut oil', 'Aceite de coco'],
])

// ============================================================
// DISH NAME TRANSLATIONS (for ChefDashboard & NutritionistDashboard)
// ============================================================
const DISH_TRANSLATIONS = {
  // Breakfast dishes
  'Oatmeal with cinnamon & walnuts': 'Avena con canela y nueces',
  'Oatmeal with berries': 'Avena con frutos rojos',
  'Oat milk porridge + banana': 'Gachas de avena con leche + plátano',
  'Oat porridge + berries': 'Gachas de avena + frutos rojos',
  'Greek yogurt + chia seeds': 'Yogur griego + semillas de chía',
  'Avocado toast (dairy-free bread)': 'Tostada de aguacate (pan sin lácteos)',
  'Avocado toast (half)': 'Tostada de aguacate (media)',
  'Avocado toast + poached egg': 'Tostada de aguacate + huevo poché',
  'Egg white omelet + spinach': 'Omelet de claras + espinacas',
  'Egg white omelette + mushrooms': 'Omelet de claras + champiñones',
  'Scrambled eggs + turkey bacon': 'Huevos revueltos + tocino de pavo',
  'Scrambled eggs + whole wheat toast': 'Huevos revueltos + pan integral',
  'Soft scrambled eggs + toast': 'Huevos revueltos suaves + tostada',
  'Poached eggs + grilled tomato': 'Huevos poché + tomate a la plancha',
  'Fruit smoothie + granola': 'Smoothie de frutas + granola',
  'Rice porridge + cinnamon': 'Arroz con leche + canela',
  'Buckwheat pancakes + fruit': 'Panqueques de trigo sarraceno + fruta',
  'French toast + berries': 'Tostadas francesas + frutos rojos',
  'Banana pancakes (gluten-free)': 'Panqueques de plátano (sin gluten)',
  'Whole grain toast + almond butter': 'Tostada integral + mantequilla de almendra',

  // Lunch dishes
  'Grilled chicken with quinoa & steamed broccoli': 'Pollo a la plancha con quinoa y brócoli al vapor',
  'Grilled chicken with quinoa': 'Pollo a la plancha con quinoa',
  'Grilled chicken souvlaki + salad': 'Souvlaki de pollo a la plancha + ensalada',
  'Grilled fish + steamed vegetables': 'Pescado a la plancha + verduras al vapor',
  'Grilled sole + lemon zucchini': 'Lenguado a la plancha + calabacín al limón',
  'Baked salmon with mashed sweet potato': 'Salmón al horno con puré de camote',
  'Baked cod with roasted vegetables': 'Bacalao al horno con verduras asadas',
  'Herb-crusted chicken with roasted vegetables': 'Pollo con hierbas y verduras asadas',
  'Herb roasted chicken + potatoes': 'Pollo asado con hierbas + papas',
  'Pasta primavera (dairy-free sauce)': 'Pasta primavera (salsa sin lácteos)',
  'Gluten-free turkey wrap with salad': 'Wrap de pavo sin gluten con ensalada',
  'Lentil and vegetable soup': 'Sopa de lentejas y verduras',
  'Lentil soup + whole wheat roll': 'Sopa de lentejas + pan integral',
  'Turkey wrap + side salad': 'Wrap de pavo + ensalada',
  'Turkey meatballs + brown rice': 'Albóndigas de pavo + arroz integral',
  'Lamb chops + roasted veg': 'Chuletas de cordero + verduras asadas',
  'Chicken stir-fry + brown rice': 'Salteado de pollo + arroz integral',
  'Beef stew + sweet potato mash': 'Estofado de res + puré de camote',
  'Stuffed bell peppers (turkey)': 'Pimientos rellenos (pavo)',
  'Vegetable paella': 'Paella de verduras',
  'Mediterranean salad + chickpeas': 'Ensalada mediterránea + garbanzos',
  'Chicken Caesar salad (mod.)': 'Ensalada César de pollo (mod.)',
  'Tuna salad + crackers': 'Ensalada de atún + galletas',
  'Bean and vegetable stew': 'Guiso de frijoles y verduras',
  'Minestrone soup + bread': 'Sopa minestrone + pan',

  // Dinner dishes
  'Grilled chicken breast with vegetables': 'Pechuga de pollo a la plancha con verduras',
  'Steamed fish + vegetables': 'Pescado al vapor + verduras',
  'Steamed fish + sweet potato': 'Pescado al vapor + camote',
  'Chicken soup + crackers': 'Sopa de pollo + galletas',
  'Light chicken broth + vegetables': 'Caldo de pollo ligero + verduras',
  'Vegetable cream soup + toast': 'Crema de verduras + tostada',
  'Cream of mushroom soup': 'Crema de champiñones',
  'Cream of broccoli soup': 'Crema de brócoli',
  'Pumpkin cream soup': 'Crema de calabaza',
  'Tomato basil soup + grilled cheese': 'Sopa de tomate y albahaca + queso a la plancha',
  'Light pasta + olive oil + garlic': 'Pasta ligera + aceite de oliva + ajo',
  'Baked potato + cottage cheese': 'Papa al horno + requesón',
  'Quinoa bowl + roasted vegetables': 'Bowl de quinoa + verduras asadas',
  'Salmon + asparagus': 'Salmón + espárragos',
  'Grilled tofu + brown rice': 'Tofu a la plancha + arroz integral',
  'Turkey + mashed potatoes': 'Pavo + puré de papas',
  'Omelet + side salad': 'Omelet + ensalada',
  'Rice + beans + avocado': 'Arroz + frijoles + aguacate',
  'Sweet potato hash + egg': 'Hash de camote + huevo',
  'Vegetable risotto': 'Risotto de verduras',

  // Snack items
  'Apple + almond butter': 'Manzana + mantequilla de almendra',
  'Mixed nuts': 'Frutos secos mixtos',
  'Rice cakes + hummus': 'Tortitas de arroz + hummus',
  'Fruit cup': 'Copa de frutas',
  'Trail mix': 'Mix de frutos secos',
  'Yogurt + berries': 'Yogur + frutos rojos',
  'Cheese + crackers': 'Queso + galletas',
  'Banana + peanut butter': 'Plátano + crema de cacahuate',
  'Protein smoothie': 'Smoothie de proteína',
  'Veggie sticks + guacamole': 'Palitos de verduras + guacamole',
  'Dark chocolate + almonds': 'Chocolate oscuro + almendras',
  'Cottage cheese + fruit': 'Requesón + fruta',
  'Gelatin + whipped cream': 'Gelatina + crema batida',
  'Oat cookies (sugar-free)': 'Galletas de avena (sin azúcar)',
  'Chia pudding': 'Pudín de chía',
  'Fruit smoothie': 'Smoothie de frutas',
  'Granola bar': 'Barra de granola',
  'Hard-boiled egg': 'Huevo duro',
  'Sliced fruit + yogurt': 'Fruta en rodajas + yogur',
  'Herbal tea + biscuits': 'Té herbal + galletas',
}

// Merge all translations
const ALL_TRANSLATIONS = { ...TRANSLATIONS, ...DISH_TRANSLATIONS }
for (const [k, v] of LONG_TRANSLATIONS) {
  ALL_TRANSLATIONS[k] = v
}

// ============================================================
// PROCESS FILES
// ============================================================

function translateFile(fp) {
  let code = fs.readFileSync(fp, 'utf8')
  let changeCount = 0

  // Sort keys by length (longest first) to avoid partial replacements
  const sortedKeys = Object.keys(ALL_TRANSLATIONS).sort((a, b) => b.length - a.length)

  for (const eng of sortedKeys) {
    const esp = ALL_TRANSLATIONS[eng]
    if (eng === esp) continue // Skip if same

    // Only replace when it's a standalone string value (in quotes, not inside t({}))
    // Match: 'English' or "English" but NOT inside t({ ... })
    // We look for patterns like: property: 'English' or 'English' in arrays
    
    // Pattern 1: Single-quoted string
    const sq = `'${eng}'`
    const sqReplace = `'${esp}'`
    
    // Pattern 2: Double-quoted string  
    const dq = `"${eng}"`
    const dqReplace = `"${esp}"`

    // Only replace if NOT already inside a t({ }) call
    // Simple approach: replace all occurrences, but check context
    if (code.includes(sq)) {
      // Check each occurrence is not inside t({...})
      let idx = 0
      while ((idx = code.indexOf(sq, idx)) !== -1) {
        // Check if this is inside a t({ ... }) by looking backwards for t({
        const before = code.substring(Math.max(0, idx - 200), idx)
        const isInsideT = /t\(\{[^}]*$/.test(before)
        
        if (!isInsideT) {
          code = code.substring(0, idx) + sqReplace + code.substring(idx + sq.length)
          changeCount++
        }
        idx += sqReplace.length
      }
    }
    
    if (code.includes(dq)) {
      let idx = 0
      while ((idx = code.indexOf(dq, idx)) !== -1) {
        const before = code.substring(Math.max(0, idx - 200), idx)
        const isInsideT = /t\(\{[^}]*$/.test(before)
        
        if (!isInsideT) {
          code = code.substring(0, idx) + dqReplace + code.substring(idx + dq.length)
          changeCount++
        }
        idx += dqReplace.length
      }
    }
  }

  if (changeCount > 0) {
    fs.writeFileSync(fp, code)
    console.log(`${fp}: ${changeCount} translations applied`)
  }
  return changeCount
}

const dirs = ['src/pages', 'src/components']
let totalChanges = 0

for (const dir of dirs) {
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.jsx'))
  for (const file of files) {
    const fp = path.join(dir, file)
    totalChanges += translateFile(fp)
  }
}

console.log(`\nTotal: ${totalChanges} translations applied`)
