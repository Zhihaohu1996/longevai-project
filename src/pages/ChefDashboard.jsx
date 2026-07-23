import { useState, useEffect } from 'react'
import DashboardShell from '../components/DashboardShell'
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    Cell, Legend, LineChart, Line, ReferenceLine
} from 'recharts'
import {
    UtensilsCrossed, Package, AlertTriangle, Star, Receipt,
    Circle, CheckCircle2, Clock, X, ChevronRight, ChevronDown,
    FileText, Send, Plus, ShieldCheck, Flame, Thermometer,
    TrendingUp, TrendingDown, DollarSign, Truck, Scale,
    Timer, ArrowRight, Eye, Clipboard, ShoppingCart, Trash2,
    ThumbsUp, ThumbsDown, Minus as MinusIcon, Info,
    ClipboardList, BarChart3,
    Milk, Fish, Nut, Egg, Leaf, Heart, Users,
    Layers, Percent,
    CalendarDays, UserCircle, Briefcase, GraduationCap, Mail, Phone,
    Building2, Globe, Pencil, Save, Activity
} from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { flags } from '../lib/config'
import ServiceTodayPanel from '../components/ServiceTodayPanel'
import ShoppingListPanel from '../components/ShoppingListPanel'
import InventoryPanel from '../components/InventoryPanel'

/* ================================================================
   DISPLAY LABEL MAPS
   Keys stay language-neutral (used in logic / lookups / charts);
   the visible label is resolved at render with the reactive hook `t`.
   ================================================================ */
const ALLERGEN_LABELS = {
    Dairy: { es: 'Lácteos', en: 'Dairy' },
    Nuts: { es: 'Frutos secos', en: 'Nuts' },
    'Tree nuts': { es: 'Frutos secos de árbol', en: 'Tree nuts' },
    Shellfish: { es: 'Mariscos', en: 'Shellfish' },
    Gluten: { es: 'Gluten', en: 'Gluten' },
    Eggs: { es: 'Huevo', en: 'Eggs' },
    Soy: { es: 'Soya', en: 'Soy' },
}
const TEXTURE_LABELS = {
    Normal: { es: 'Normal', en: 'Normal' },
    Soft: { es: 'Suave', en: 'Soft' },
    'En puré': { es: 'En puré', en: 'Pureed' },
}
const CATEGORY_LABELS = {
    Protein: { es: 'Proteína', en: 'Protein' },
    Grains: { es: 'Granos', en: 'Grains' },
    Produce: { es: 'Verduras y frutas', en: 'Produce' },
    Oils: { es: 'Aceites', en: 'Oils' },
    'Dairy Alt.': { es: 'Alt. lácteos', en: 'Dairy Alt.' },
    Bakery: { es: 'Panadería', en: 'Bakery' },
    Supplements: { es: 'Suplementos', en: 'Supplements' },
}
const UNIT_LABELS = {
    kg: { es: 'kg', en: 'kg' },
    L: { es: 'L', en: 'L' },
    pcs: { es: 'pzas', en: 'pcs' },
    loaves: { es: 'barras', en: 'loaves' },
}
const RISK_LABELS = {
    high: { es: 'Alto', en: 'High' },
    medium: { es: 'Medio', en: 'Medium' },
    low: { es: 'Bajo', en: 'Low' },
}
const DAY_LABELS = {
    Mon: { es: 'Lun', en: 'Mon' },
    Tue: { es: 'Mar', en: 'Tue' },
    Wed: { es: 'Mié', en: 'Wed' },
    Thu: { es: 'Jue', en: 'Thu' },
    Fri: { es: 'Vie', en: 'Fri' },
    Sat: { es: 'Sáb', en: 'Sat' },
    Sun: { es: 'Dom', en: 'Sun' },
}
const WEEK_LABELS = {
    W1: { es: 'S1', en: 'W1' },
    W2: { es: 'S2', en: 'W2' },
    W3: { es: 'S3', en: 'W3' },
    W4: { es: 'S4', en: 'W4' },
    W5: { es: 'S5', en: 'W5' },
}


/* ================================================================
   SERVICE COUNTDOWN TIMER HOOK
   ================================================================ */
function useCountdown(targetHour, targetMin) {
    const { t } = useLanguage()
    const [timeLeft, setTimeLeft] = useState('')
    const [urgency, setUrgency] = useState('normal')
    useEffect(() => {
        const calc = () => {
            const now = new Date()
            const target = new Date()
            target.setHours(targetHour, targetMin, 0, 0)
            const diff = target - now
            if (diff <= 0) {
                setTimeLeft(t({ es: 'EN SERVICIO', en: 'SERVICE NOW' }))
                setUrgency('past')
                return
            }
            const h = Math.floor(diff / 3600000)
            const m = Math.floor((diff % 3600000) / 60000)
            const s = Math.floor((diff % 60000) / 1000)
            setTimeLeft(h + 'h ' + String(m).padStart(2, '0') + 'm ' + String(s).padStart(2, '0') + 's')
            if (diff < 1800000) setUrgency('critical')
            else if (diff < 3600000) setUrgency('warning')
            else setUrgency('normal')
        }
        calc()
        const id = setInterval(calc, 1000)
        return () => clearInterval(id)
    }, [targetHour, targetMin, t])
    return { timeLeft, urgency }
}

/* ================================================================
   ALLERGEN ICON MAP
   ================================================================ */
const ALLERGEN_ICONS = {
    Dairy: Milk,
    Nuts: Nut,
    'Tree nuts': Nut,
    Shellfish: Fish,
    Gluten: Leaf,
    Eggs: Egg,
    Soy: Leaf,
}

/* ================================================================
   MEAL SERVICE DATA (Kanban-style)
   ================================================================ */
const MEAL_SERVICES = [
    { id: 'breakfast', label: { es: 'Desayuno', en: 'Breakfast' }, time: '08:00', targetHour: 8, targetMin: 0 },
    { id: 'lunch', label: { es: 'Almuerzo', en: 'Lunch' }, time: '12:30', targetHour: 12, targetMin: 30 },
    { id: 'snack', label: { es: 'Colación', en: 'Afternoon Snack' }, time: '16:00', targetHour: 16, targetMin: 0 },
    { id: 'dinner', label: { es: 'Cena', en: 'Dinner' }, time: '19:00', targetHour: 19, targetMin: 0 },
]

/* ================================================================
   PER-RESIDENT SERVICE DATA
   ================================================================ */
const RESIDENTS = [
    { id: 1, name: 'Elena Rodriguez', room: '101', age: 78, conditions: [{ es: 'Hipertensión', en: 'Hypertension' }, { es: 'Diabetes tipo 2', en: 'Type 2 diabetes' }], allergens: [], dietType: { es: 'Apta para diabéticos', en: 'Diabetic-friendly' }, texture: 'Normal', portionSize: 'Estándar' },
    { id: 2, name: 'Carlos Mendez', room: '102', age: 82, conditions: [{ es: 'Osteoartritis', en: 'Osteoarthritis' }], allergens: ['Dairy'], dietType: { es: 'Antiinflamatoria', en: 'Anti-inflammatory' }, texture: 'Normal', portionSize: 'Estándar' },
    { id: 3, name: 'María Silva', room: '103', age: 85, conditions: [{ es: 'Depresión', en: 'Depression' }, { es: 'Dolor crónico', en: 'Chronic pain' }], allergens: [], dietType: { es: 'Enriquecida alta en calorías', en: 'High-calorie fortified' }, texture: 'Soft', portionSize: 'Small' },
    { id: 4, name: 'Roberto Díaz', room: '106', age: 77, conditions: [{ es: 'Hipertensión', en: 'Hypertension' }, { es: 'Obesidad', en: 'Obesity' }], allergens: ['Shellfish'], dietType: { es: 'Calorías controladas', en: 'Calorie-controlled' }, texture: 'Normal', portionSize: 'Estándar' },
    { id: 5, name: 'Jorge Navarro', room: '104', age: 80, conditions: [{ es: 'Insuficiencia cardiaca', en: 'Heart failure' }], allergens: [], dietType: { es: 'Baja en sodio', en: 'Low-sodium' }, texture: 'Normal', portionSize: 'Large' },
    { id: 6, name: 'Ana Torres', room: '105', age: 74, conditions: [{ es: 'Enfermedad celíaca', en: 'Celiac disease' }], allergens: ['Gluten', 'Nuts'], dietType: { es: 'Sin gluten', en: 'Gluten-free' }, texture: 'Normal', portionSize: 'Estándar' },
    { id: 7, name: 'Isabel Moreno', room: '107', age: 88, conditions: [{ es: 'Disfagia', en: 'Dysphagia' }], allergens: [], dietType: { es: 'En puré enriquecida', en: 'Pureed-fortified' }, texture: 'En puré', portionSize: 'Estándar' },
    { id: 8, name: 'Fernando López', room: '108', age: 76, conditions: [{ es: 'Diabetes tipo 2', en: 'Type 2 diabetes' }], allergens: ['Eggs'], dietType: { es: 'Apta para diabéticos', en: 'Diabetic-friendly' }, texture: 'Normal', portionSize: 'Estándar' },
]

/* ================================================================
   TODAY'S MEAL PLANS (Kanban Cards)
   ================================================================ */
const TODAYS_MEALS = {
    breakfast: [
        { residentId: 1, dish: { es: 'Avena con canela y nueces', en: 'Oatmeal with cinnamon and walnuts' }, calories: 320, protein: 12, notes: { es: 'Sin azúcar añadida. Endulzada con estevia.', en: 'No added sugar. Sweetened with stevia.' }, status: 'served' },
        { residentId: 2, dish: { es: 'Tostada de aguacate (pan sin lácteos)', en: 'Avocado toast (dairy-free bread)' }, calories: 350, protein: 10, notes: { es: 'Margarina sin lácteos. Aguacate extra.', en: 'Dairy-free margarine. Extra avocado.' }, status: 'served' },
        { residentId: 3, dish: { es: 'Bowl de smoothie enriquecido', en: 'Fortified smoothie bowl' }, calories: 420, protein: 18, notes: { es: 'Agregar proteína en polvo. Solo frutas suaves.', en: 'Add protein powder. Soft fruits only.' }, status: 'served' },
        { residentId: 4, dish: { es: 'Omelette de claras con verduras', en: 'Egg white omelette with vegetables' }, calories: 280, protein: 22, notes: { es: 'Sin aceite. Verduras cocidas al vapor.', en: 'No oil. Steam-cooked vegetables.' }, status: 'served' },
        { residentId: 5, dish: { es: 'Granola baja en sodio con fruta', en: 'Low-sodium granola with fruit' }, calories: 310, protein: 8, notes: { es: 'Sin sal añadida. Frutos rojos frescos.', en: 'No added salt. Fresh berries.' }, status: 'served' },
        { residentId: 6, dish: { es: 'Hot cakes sin gluten con frutos rojos', en: 'Gluten-free pancakes with berries' }, calories: 340, protein: 9, notes: { es: 'Base de harina de arroz. Sin toppings de frutos secos.', en: 'Rice flour base. No nut toppings.' }, status: 'served' },
        { residentId: 7, dish: { es: 'Compota de fruta en puré con yogur', en: 'Pureed fruit compote with yogurt' }, calories: 290, protein: 14, notes: { es: 'Consistencia suave. Espesada.', en: 'Smooth consistency. Thickened.' }, status: 'served' },
        { residentId: 8, dish: { es: 'Tostada integral con pavo', en: 'Whole grain toast with turkey' }, calories: 300, protein: 16, notes: { es: 'Pan sin huevo. Rebanadas de pavo.', en: 'Egg-free bread. Turkey slices.' }, status: 'served' },
    ],
    lunch: [
        { residentId: 1, dish: { es: 'Pollo a la plancha con quinoa y brócoli al vapor', en: 'Grilled chicken with quinoa and steamed broccoli' }, calories: 480, protein: 38, notes: { es: 'Bajo índice glucémico. Sin guarniciones con almidón.', en: 'Low glycemic. No starchy sides.' }, status: 'plating' },
        { residentId: 2, dish: { es: 'Pasta primavera (salsa sin lácteos)', en: 'Pasta primavera (dairy-free sauce)' }, calories: 420, protein: 14, notes: { es: 'Base de aceite de oliva. Sin parmesano.', en: 'Olive oil base. No parmesan.' }, status: 'cooking' },
        { residentId: 3, dish: { es: 'Salmón al horno con puré de camote', en: 'Baked salmon with sweet potato purée' }, calories: 520, protein: 32, notes: { es: 'Salmón cocido suave. Mantequilla extra en el puré.', en: 'Softly cooked salmon. Extra butter in the purée.' }, status: 'cooking' },
        { residentId: 4, dish: { es: 'Risotto de verduras (sin mariscos)', en: 'Vegetable risotto (no shellfish)' }, calories: 380, protein: 12, notes: { es: 'Porción controlada. Verduras extra.', en: 'Controlled portion. Extra vegetables.' }, status: 'prep' },
        { residentId: 5, dish: { es: 'Pollo con hierbas y verduras asadas', en: 'Herb chicken with roasted vegetables' }, calories: 450, protein: 35, notes: { es: 'Sin sal en el sazón. Solo hierbas.', en: 'No salt in seasoning. Herbs only.' }, status: 'prep' },
        { residentId: 6, dish: { es: 'Wrap de pavo sin gluten con ensalada', en: 'Gluten-free turkey wrap with salad' }, calories: 390, protein: 28, notes: { es: 'Tortilla de maíz. Sin crutones.', en: 'Corn tortilla. No croutons.' }, status: 'prep' },
        { residentId: 7, dish: { es: 'Guisado de pollo y verduras en puré', en: 'Pureed chicken & vegetable stew' }, calories: 400, protein: 30, notes: { es: 'Licuado suave. Fortificado con crema.', en: 'Smoothly blended. Fortified with cream.' }, status: 'cooking' },
        { residentId: 8, dish: { es: 'Guisado de lentejas con arroz integral', en: 'Lentil stew with brown rice' }, calories: 440, protein: 20, notes: { es: 'Sin huevo. Sin pasta al huevo.', en: 'Egg-free. No egg noodles.' }, status: 'prep' },
    ],
    snack: [
        { residentId: 1, dish: { es: 'Gelatina de fruta sin azúcar', en: 'Sugar-free fruit gelatin' }, calories: 80, protein: 2, notes: { es: 'Endulzada con estevia.', en: 'Stevia-sweetened.' }, status: 'queued' },
        { residentId: 2, dish: { es: 'Galletas de arroz con hummus', en: 'Rice crackers with hummus' }, calories: 150, protein: 5, notes: { es: 'Sin lácteos.', en: 'Dairy-free.' }, status: 'queued' },
        { residentId: 3, dish: { es: 'Malteada enriquecida', en: 'Fortified milkshake' }, calories: 280, protein: 15, notes: { es: 'Suplemento alto en calorías.', en: 'High-calorie supplement.' }, status: 'queued' },
        { residentId: 4, dish: { es: 'Bastones de apio con mantequilla de almendra', en: 'Celery sticks with almond butter' }, calories: 120, protein: 4, notes: { es: 'Porción controlada.', en: 'Controlled portion.' }, status: 'queued' },
        { residentId: 5, dish: { es: 'Plato de fruta fresca', en: 'Fresh fruit plate' }, calories: 100, protein: 1, notes: { es: 'Sin frutas enlatadas.', en: 'No canned fruits.' }, status: 'queued' },
        { residentId: 6, dish: { es: 'Galletas de avena sin gluten', en: 'Gluten-free oat cookies' }, calories: 160, protein: 3, notes: { es: 'Avena certificada sin gluten. Sin frutos secos.', en: 'Certified gluten-free oats. No nuts.' }, status: 'queued' },
        { residentId: 7, dish: { es: 'Mousse de fruta en puré', en: 'Pureed fruit mousse' }, calories: 180, protein: 6, notes: { es: 'Textura suave.', en: 'Smooth texture.' }, status: 'queued' },
        { residentId: 8, dish: { es: 'Yogur con granola', en: 'Yogurt with granola' }, calories: 200, protein: 8, notes: { es: 'Granola sin huevo.', en: 'Egg-free granola.' }, status: 'queued' },
    ],
    dinner: [
        { residentId: 1, dish: { es: 'Bacalao al horno con verduras al vapor', en: 'Baked cod with steamed vegetables' }, calories: 380, protein: 32, notes: { es: 'Preparación ligera. Bajo en carbohidratos.', en: 'Light preparation. Low carb.' }, status: 'queued' },
        { residentId: 2, dish: { es: 'Salteado de pollo (salsa de soya, sin lácteos)', en: 'Chicken stir-fry (soy sauce, no dairy)' }, calories: 400, protein: 30, notes: { es: 'Opción con aminos de coco.', en: 'Coconut aminos option.' }, status: 'queued' },
        { residentId: 3, dish: { es: 'Crema de champiñones con pan', en: 'Cream of mushroom soup with bread' }, calories: 450, protein: 12, notes: { es: 'Pan suave. Sopa enriquecida.', en: 'Soft bread. Fortified soup.' }, status: 'queued' },
        { residentId: 4, dish: { es: 'Albóndigas de pavo con fideos de calabacín', en: 'Turkey meatballs with zucchini noodles' }, calories: 360, protein: 28, notes: { es: 'Sin caldo de mariscos.', en: 'No shellfish broth.' }, status: 'queued' },
        { residentId: 5, dish: { es: 'Pescado a la plancha con ensalada de hierbas', en: 'Grilled fish with herb salad' }, calories: 350, protein: 30, notes: { es: 'Aderezo de limón, sin sal.', en: 'Lemon dressing, no salt.' }, status: 'queued' },
        { residentId: 6, dish: { es: 'Pasta sin gluten con salsa de tomate y albahaca', en: 'GF pasta with tomato basil sauce' }, calories: 380, protein: 14, notes: { es: 'Pasta de arroz. Sin frutos secos.', en: 'Rice pasta. No nuts.' }, status: 'queued' },
        { residentId: 7, dish: { es: 'Res en puré con verduras de raíz', en: 'Pureed beef with root vegetables' }, calories: 420, protein: 28, notes: { es: 'Licuado suave. Jugo de carne agregado.', en: 'Smoothly blended. Added meat jus.' }, status: 'queued' },
        { residentId: 8, dish: { es: 'Pechuga de pollo a la plancha con ensalada', en: 'Grilled chicken breast with salad' }, calories: 370, protein: 34, notes: { es: 'Preparación simple. Sin huevo.', en: 'Simple preparation. No eggs.' }, status: 'queued' },
    ],
}

/* ================================================================
   ALLERGEN CONFIRMATIONS
   ================================================================ */
const ALLERGEN_CHECKS = [
    { id: 1, residentId: 2, resident: 'Carlos Mendez', room: '102', allergen: 'Dairy', meal: 'lunch', dish: { es: 'Pasta primavera (salsa sin lácteos)', en: 'Pasta primavera (dairy-free sauce)' }, verification: { es: 'Base de aceite de oliva. Sin parmesano, sin mantequilla, sin crema. Margarina sin lácteos disponible.', en: 'Olive oil base. No parmesan, no butter, no cream. Dairy-free margarine available.' }, crossContamRisk: 'medium', crossContamNote: { es: 'Misma zona de preparación que los platillos con queso', en: 'Same prep area as cheese dishes' }, mitigation: { es: 'Tabla de cortar separada designada. Utensilios lavados entre preparaciones.', en: 'Designated separate cutting board. Utensils washed between prep.' } },
    { id: 2, residentId: 6, resident: 'Ana Torres', room: '105', allergen: 'Gluten', meal: 'lunch', dish: { es: 'Wrap de pavo sin gluten', en: 'Gluten-free turkey wrap' }, verification: { es: 'Tortilla de maíz verificada sin gluten. Sin contacto con harina. Aderezo verificado.', en: 'Corn tortilla verified gluten-free. No flour contact. Dressing verified.' }, crossContamRisk: 'high', crossContamNote: { es: 'Estación de preparación de pan cercana', en: 'Bread prep station nearby' }, mitigation: { es: 'Zona de preparación sin gluten dedicada. Tostador separado. Protocolo de cambio de guantes.', en: 'Dedicated gluten-free prep zone. Separate toaster. Glove-change protocol.' } },
    { id: 3, residentId: 6, resident: 'Ana Torres', room: '105', allergen: 'Nuts', meal: 'lunch', dish: { es: 'Wrap de pavo sin gluten', en: 'Gluten-free turkey wrap' }, verification: { es: 'Sin ingredientes con frutos secos. El aderezo es a base de semillas.', en: 'No nut ingredients. Dressing is seed-based.' }, crossContamRisk: 'low', mitigation: { es: 'Zona libre de frutos secos confirmada.', en: 'Nut-free zone confirmed.' } },
    { id: 4, residentId: 4, resident: 'Roberto Díaz', room: '106', allergen: 'Shellfish', meal: 'lunch', dish: { es: 'Risotto de verduras (sin mariscos)', en: 'Vegetable risotto (no shellfish)' }, verification: { es: 'Se usa caldo de verduras. Sin salsa de pescado. Sin salsa de ostión.', en: 'Vegetable broth used. No fish sauce. No oyster sauce.' }, crossContamRisk: 'low', mitigation: { es: 'Olla separada. Sin cucharones compartidos con platillos de mariscos.', en: 'Separate stockpot. No shared ladles with seafood dishes.' } },
    { id: 5, residentId: 8, resident: 'Fernando López', room: '108', allergen: 'Eggs', meal: 'lunch', dish: { es: 'Guisado de lentejas con arroz integral', en: 'Lentil stew with brown rice' }, verification: { es: 'Sin huevo en la receta. Pan sin huevo confirmado.', en: 'No egg in recipe. Egg-free bread confirmed.' }, crossContamRisk: 'low', mitigation: { es: 'Protocolo estándar.', en: 'Standard protocol.' } },
]

/* ================================================================
   INVENTORY DATA
   ================================================================ */
const INVENTORY_ITEMS = [
    { id: 1, item: { es: 'Pechuga de pollo', en: 'Chicken breast' }, stock: 8, unit: 'kg', threshold: 5, maxCapacity: 15, status: 'adequate', category: 'Protein', supplier: 'Valley Farms', lastDelivery: 'Apr 6', nextDelivery: 'Apr 9', costPerUnit: 8.50 },
    { id: 2, item: { es: 'Filete de salmón', en: 'Salmon fillet' }, stock: 3, unit: 'kg', threshold: 4, maxCapacity: 10, status: 'low', category: 'Protein', supplier: 'Pacific Seafood', lastDelivery: 'Apr 5', nextDelivery: 'Apr 8', costPerUnit: 14.00 },
    { id: 3, item: { es: 'Arroz integral', en: 'Brown rice' }, stock: 12, unit: 'kg', threshold: 5, maxCapacity: 20, status: 'adequate', category: 'Grains', supplier: 'Grain Mills Co.', lastDelivery: 'Apr 3', nextDelivery: 'Apr 10', costPerUnit: 2.80 },
    { id: 4, item: { es: 'Verduras frescas (mixtas)', en: 'Fresh vegetables (mixed)' }, stock: 6, unit: 'kg', threshold: 10, maxCapacity: 25, status: 'low', category: 'Produce', supplier: 'Fresh Farms Co.', lastDelivery: 'Apr 6', nextDelivery: 'Apr 8', costPerUnit: 4.20 },
    { id: 5, item: { es: 'Aceite de oliva', en: 'Olive oil' }, stock: 4, unit: 'L', threshold: 2, maxCapacity: 8, status: 'adequate', category: 'Oils', supplier: 'Mediterranean Imports', lastDelivery: 'Apr 1', nextDelivery: 'Apr 15', costPerUnit: 12.00 },
    { id: 6, item: { es: 'Pasta sin gluten', en: 'Gluten-free pasta' }, stock: 5, unit: 'kg', threshold: 3, maxCapacity: 10, status: 'adequate', category: 'Grains', supplier: 'Specialty Foods', lastDelivery: 'Apr 4', nextDelivery: 'Apr 11', costPerUnit: 6.50 },
    { id: 7, item: { es: 'Leche sin lactosa', en: 'Lactose-free milk' }, stock: 1, unit: 'L', threshold: 4, maxCapacity: 12, status: 'critical', category: 'Dairy Alt.', supplier: 'Valley Dairy', lastDelivery: 'Apr 4', nextDelivery: 'Apr 8', costPerUnit: 3.80 },
    { id: 8, item: { es: 'Huevos', en: 'Eggs' }, stock: 36, unit: 'pcs', threshold: 24, maxCapacity: 60, status: 'adequate', category: 'Protein', supplier: 'Valley Farms', lastDelivery: 'Apr 6', nextDelivery: 'Apr 9', costPerUnit: 0.35 },
    { id: 9, item: { es: 'Pan (trigo)', en: 'Bread (wheat)' }, stock: 5, unit: 'loaves', threshold: 10, maxCapacity: 20, status: 'low', category: 'Bakery', supplier: 'Baker Bros', lastDelivery: 'Apr 7', nextDelivery: 'Apr 8', costPerUnit: 3.50 },
    { id: 10, item: { es: 'Proteína en polvo', en: 'Protein powder' }, stock: 2, unit: 'kg', threshold: 1, maxCapacity: 5, status: 'adequate', category: 'Supplements', supplier: 'Nutrition Plus', lastDelivery: 'Mar 28', nextDelivery: 'Apr 14', costPerUnit: 22.00 },
    { id: 11, item: { es: 'Camote', en: 'Sweet potato' }, stock: 4, unit: 'kg', threshold: 5, maxCapacity: 15, status: 'low', category: 'Produce', supplier: 'Fresh Farms Co.', lastDelivery: 'Apr 5', nextDelivery: 'Apr 8', costPerUnit: 3.00 },
    { id: 12, item: { es: 'Pechuga de pavo', en: 'Turkey breast' }, stock: 6, unit: 'kg', threshold: 4, maxCapacity: 12, status: 'adequate', category: 'Protein', supplier: 'Valley Farms', lastDelivery: 'Apr 6', nextDelivery: 'Apr 9', costPerUnit: 9.20 },
]

/* ================================================================
   MEAL FEEDBACK DATA
   ================================================================ */
const FEEDBACK_DATA = {
    weeklyWaste: [
        { day: 'Mon', wasteKg: 2.1, mealsServed: 24 },
        { day: 'Tue', wasteKg: 1.8, mealsServed: 24 },
        { day: 'Wed', wasteKg: 3.2, mealsServed: 24 },
        { day: 'Thu', wasteKg: 1.5, mealsServed: 24 },
        { day: 'Fri', wasteKg: 2.4, mealsServed: 24 },
        { day: 'Sat', wasteKg: 1.9, mealsServed: 24 },
        { day: 'Sun', wasteKg: 2.0, mealsServed: 24 },
    ],
    dishRatings: [
        { dish: { es: 'Pollo a la plancha con quinoa', en: 'Grilled chicken with quinoa' }, avgRating: 4.2, totalRatings: 12, trend: 'up', category: { es: 'Almuerzo', en: 'Lunch' }, rejection: 5 },
        { dish: { es: 'Salmón al horno con verduras', en: 'Baked salmon with vegetables' }, avgRating: 4.5, totalRatings: 10, trend: 'up', category: { es: 'Almuerzo', en: 'Lunch' }, rejection: 3 },
        { dish: { es: 'Risotto de verduras', en: 'Vegetable risotto' }, avgRating: 3.8, totalRatings: 8, trend: 'stable', category: { es: 'Almuerzo', en: 'Lunch' }, rejection: 12 },
        { dish: { es: 'Guisado de pollo en puré', en: 'Pureed chicken stew' }, avgRating: 3.2, totalRatings: 6, trend: 'down', category: { es: 'Almuerzo', en: 'Lunch' }, rejection: 18 },
        { dish: { es: 'Avena con canela', en: 'Oatmeal with cinnamon' }, avgRating: 3.9, totalRatings: 14, trend: 'stable', category: { es: 'Desayuno', en: 'Breakfast' }, rejection: 8 },
        { dish: { es: 'Crema de champiñones', en: 'Cream of mushroom' }, avgRating: 4.0, totalRatings: 9, trend: 'up', category: { es: 'Cena', en: 'Dinner' }, rejection: 6 },
        { dish: { es: 'Albóndigas de pavo', en: 'Turkey meatballs' }, avgRating: 4.3, totalRatings: 11, trend: 'up', category: { es: 'Cena', en: 'Dinner' }, rejection: 4 },
        { dish: { es: 'Guisado de lentejas', en: 'Lentil stew' }, avgRating: 3.5, totalRatings: 7, trend: 'down', category: { es: 'Cena', en: 'Dinner' }, rejection: 15 },
    ],
    residentFeedback: [
        { residentId: 1, resident: 'Elena Rodriguez', comment: { es: 'Disfrutó el pollo a la plancha. La quinoa estaba bien sazonada.', en: 'Enjoyed the grilled chicken. Quinoa was well-seasoned.' }, meal: { es: 'Almuerzo', en: 'Lunch' }, date: 'Apr 7', sentiment: 'positive' },
        { residentId: 3, resident: 'María Silva', comment: { es: 'El salmón estaba muy seco. Prefería la preparación de ayer.', en: 'Salmon was too dry. Preferred yesterday\'s preparation.' }, meal: { es: 'Almuerzo', en: 'Lunch' }, date: 'Apr 7', sentiment: 'negative' },
        { residentId: 5, resident: 'Jorge Navarro', comment: { es: 'Aprecia las opciones bajas en sodio. Los sabores siguen buenos.', en: 'Appreciates the low-sodium options. Flavors are still good.' }, meal: { es: 'Cena', en: 'Dinner' }, date: 'Apr 7', sentiment: 'positive' },
        { residentId: 7, resident: 'Isabel Moreno', comment: { es: 'El estofado en puré tenía grumos. Necesita licuado más fino.', en: 'The pureed stew had lumps. Needs a finer blend.' }, meal: { es: 'Almuerzo', en: 'Lunch' }, date: 'Apr 7', sentiment: 'negative' },
        { residentId: 2, resident: 'Carlos Mendez', comment: { es: 'La pasta estuvo bien, pero le gustaría más variedad en las salsas.', en: 'Pasta was fine but would like more variety in sauces.' }, meal: { es: 'Almuerzo', en: 'Lunch' }, date: 'Apr 6', sentiment: 'neutral' },
        { residentId: 4, resident: 'Roberto Díaz', comment: { es: 'Le gustaron mucho las albóndigas de pavo. Gran sazón.', en: 'Really liked the turkey meatballs. Great seasoning.' }, meal: { es: 'Cena', en: 'Dinner' }, date: 'Apr 6', sentiment: 'positive' },
    ],
}

/* ================================================================
   PURCHASE LOG DATA
   ================================================================ */
const PURCHASE_LOG = [
    { id: 1, date: 'Apr 7', supplier: 'Fresh Farms Co.', items: [{ name: { es: 'Verduras mixtas', en: 'Mixed vegetables' }, qty: '12 kg', cost: 50.40 }, { name: { es: 'Camote', en: 'Sweet potato' }, qty: '5 kg', cost: 15.00 }, { name: { es: 'Frutos rojos', en: 'Berries' }, qty: '3 kg', cost: 24.00 }], totalCost: 89.40, orderMatch: true, qualityScore: 4, deliveryOnTime: true, invoiceRef: 'FF-2026-0407' },
    { id: 2, date: 'Apr 6', supplier: 'Valley Farms', items: [{ name: { es: 'Pechuga de pollo', en: 'Chicken breast' }, qty: '10 kg', cost: 85.00 }, { name: { es: 'Pechuga de pavo', en: 'Turkey breast' }, qty: '6 kg', cost: 55.20 }, { name: { es: 'Huevos', en: 'Eggs' }, qty: { es: '60 pzas', en: '60 pcs' }, cost: 21.00 }], totalCost: 161.20, orderMatch: true, qualityScore: 5, deliveryOnTime: true, invoiceRef: 'VF-2026-0406' },
    { id: 3, date: 'Apr 5', supplier: 'Pacific Seafood', items: [{ name: { es: 'Filete de salmón', en: 'Salmon fillet' }, qty: '5 kg', cost: 70.00 }, { name: { es: 'Filete de bacalao', en: 'Cod fillet' }, qty: '3 kg', cost: 36.00 }], totalCost: 106.00, orderMatch: false, qualityScore: 3, deliveryOnTime: false, invoiceRef: 'PS-2026-0405' },
    { id: 4, date: 'Apr 4', supplier: 'Valley Dairy', items: [{ name: { es: 'Leche sin lactosa', en: 'Lactose-free milk' }, qty: '6 L', cost: 22.80 }, { name: { es: 'Yogur', en: 'Yogurt' }, qty: { es: '12 pzas', en: '12 pcs' }, cost: 18.00 }], totalCost: 40.80, orderMatch: true, qualityScore: 4, deliveryOnTime: true, invoiceRef: 'VD-2026-0404' },
    { id: 5, date: 'Apr 4', supplier: 'Specialty Foods', items: [{ name: { es: 'Pasta sin gluten', en: 'GF pasta' }, qty: '5 kg', cost: 32.50 }, { name: { es: 'Pan sin gluten', en: 'GF bread' }, qty: { es: '8 barras', en: '8 loaves' }, cost: 28.00 }], totalCost: 60.50, orderMatch: true, qualityScore: 4, deliveryOnTime: true, invoiceRef: 'SF-2026-0404' },
    { id: 6, date: 'Apr 3', supplier: 'Baker Bros', items: [{ name: { es: 'Pan de trigo', en: 'Wheat bread' }, qty: { es: '15 barras', en: '15 loaves' }, cost: 52.50 }, { name: { es: 'Bolillos', en: 'Dinner rolls' }, qty: { es: '40 pzas', en: '40 pcs' }, cost: 20.00 }], totalCost: 72.50, orderMatch: true, qualityScore: 5, deliveryOnTime: true, invoiceRef: 'BB-2026-0403' },
]

const WEEKLY_COST_DATA = [
    { week: 'W1', food: 820, supplies: 120, waste: 45, total: 985 },
    { week: 'W2', food: 780, supplies: 95, waste: 38, total: 913 },
    { week: 'W3', food: 850, supplies: 110, waste: 52, total: 1012 },
    { week: 'W4', food: 790, supplies: 105, waste: 40, total: 935 },
    { week: 'W5', food: 810, supplies: 130, waste: 35, total: 975 },
]

/* ================================================================
   CHEF ALERTS
   ================================================================ */
const CHEF_ALERTS = [
    { id: 1, severity: 'critical', area: { es: 'Inventario', en: 'Inventory' }, message: { es: 'Leche sin lactosa en nivel crítico: solo queda 1 L, el umbral es 4 L', en: 'Lactose-free milk critically low -- only 1L remaining, threshold is 4L' }, time: { es: 'hace 1 h', en: '1h ago' } },
    { id: 2, severity: 'critical', area: { es: 'Alérgenos', en: 'Allergen' }, message: { es: 'Carlos Mendez (lácteos): verificación de alérgenos del almuerzo SIN CONFIRMAR', en: 'Carlos Mendez (Dairy) -- lunch allergen check UNCONFIRMED' }, time: { es: 'hace 30 min', en: '30m ago' } },
    { id: 3, severity: 'warning', area: { es: 'Inventario', en: 'Inventory' }, message: { es: 'Filete de salmón por debajo del umbral: quedan 3 kg (se necesitan 4 kg)', en: 'Salmon fillet below threshold -- 3kg remaining (need 4kg)' }, time: { es: 'hace 2 h', en: '2h ago' } },
    { id: 4, severity: 'warning', area: { es: 'Entregas', en: 'Delivery' }, message: { es: 'La entrega de Pacific Seafood llegó tarde y hubo discrepancia en el pedido el 5 de abr', en: 'Pacific Seafood delivery was late & order mismatch on Apr 5' }, time: { es: 'hace 2 d', en: '2d ago' } },
    { id: 5, severity: 'warning', area: { es: 'Retroalimentación', en: 'Feedback' }, message: { es: 'Tasa de rechazo del guisado de pollo en puré del 18%: revisar la receta', en: 'Pureed chicken stew rejection rate at 18% -- review recipe' }, time: { es: 'hace 1 d', en: '1d ago' } },
    { id: 6, severity: 'info', area: { es: 'Retroalimentación', en: 'Feedback' }, message: { es: 'Albóndigas de pavo calificadas 4.3/5: considerar agregarlas a la rotación semanal', en: 'Turkey meatballs rated 4.3/5 -- consider adding to weekly rotation' }, time: { es: 'hace 1 d', en: '1d ago' } },
    { id: 7, severity: 'info', area: { es: 'Costos', en: 'Cost' }, message: { es: 'Costo semanal de alimentos 3.2% menor vs el promedio del mes pasado', en: 'Weekly food cost down 3.2% vs last month average' }, time: { es: 'hace 1 d', en: '1d ago' } },
]

/* ================================================================
   STATUS STYLING
   ================================================================ */
const STATUS_CONFIG = {
    queued: { label: { es: 'En cola', en: 'Queued' }, color: 'bg-gray-500/10 text-gray-600 border-gray-500/20', dot: 'text-gray-400' },
    prep: { label: { es: 'Preparación', en: 'Prep' }, color: 'bg-blue-500/10 text-blue-700 border-blue-500/20', dot: 'text-blue-500' },
    cooking: { label: { es: 'Cocinando', en: 'Cooking' }, color: 'bg-amber-500/10 text-amber-700 border-amber-500/20', dot: 'text-amber-500' },
    plating: { label: { es: 'Emplatando', en: 'Plating' }, color: 'bg-purple-500/10 text-purple-700 border-purple-500/20', dot: 'text-purple-500' },
    served: { label: { es: 'Servido', en: 'Served' }, color: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20', dot: 'text-emerald-500' },
}

const STOCK_STATUS_CONFIG = {
    adequate: { label: { es: 'Suficiente', en: 'In Stock' }, bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-700', dot: 'text-emerald-500', barColor: '#059669' },
    low: { label: { es: 'Baja', en: 'Low' }, bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-700', dot: 'text-amber-500', barColor: '#d97706' },
    critical: { label: { es: 'Crítico', en: 'Critical' }, bg: 'bg-red-500/10', border: 'border-red-500/20', text: 'text-red-700', dot: 'text-red-500', barColor: '#dc2626' },
}

/* ================================================================
   PROFILE
   ================================================================ */
const PROFILE_STORAGE_KEY = 'longevai-chef-profile'
const DEFAULT_PROFILE = {
    name: 'Chef Marco Pellegrini',
    title: 'Chef Ejecutivo -- Operaciones de Cocina',
    license: 'CHEF-2190-KIT',
    specialization: 'Cocina Geriátrica Terapéutica y Segura para Alérgenos',
    email: 'm.pellegrini@amatistalife.com',
    phone: '+34 611 678 901',
    office: 'Edificio C, Cocina Principal',
    institution: 'Amatista Life -- Centro LongevAi',
    education: 'Diploma en Artes Culinarias (Le Cordon Bleu, Madrid)',
    certifications: 'Seguridad Alimentaria Nivel 4, Certificado en Manejo de Alérgenos',
    bio: 'Más de 20 años en cocinas profesionales. Especializado en soluciones culinarias terapéuticas para residentes geriátricos con necesidades dietéticas complejas, manejo de alérgenos y operaciones de servicio de comidas eficientes en costos.',
    shiftStart: '06:00',
    shiftEnd: '14:30',
    yearsExperience: 20,
    residentsManaged: 10,
}
function loadProfile() {
    try { const d = localStorage.getItem(PROFILE_STORAGE_KEY); return d ? { ...DEFAULT_PROFILE, ...JSON.parse(d) } : DEFAULT_PROFILE } catch { return DEFAULT_PROFILE }
}
function saveProfile(p) { localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(p)) }

/* ================================================================
   MAIN COMPONENT
   ================================================================ */
export default function ChefDashboard() {
  const { t, lang } = useLanguage()
    const [activeSection, setActiveSection] = useState('allergens')
    const [selectedMealService, setSelectedMealService] = useState('lunch')
    const [selectedMealCard, setSelectedMealCard] = useState(null)
    const [selectedInventoryItem, setSelectedInventoryItem] = useState(null)
    const [selectedPurchase, setSelectedPurchase] = useState(null)
    const [selectedFeedbackDish, setSelectedFeedbackDish] = useState(null)
    const [filterStatus, setFilterStatus] = useState('all')

    /* Profile */
    const [profile, setProfile] = useState(() => loadProfile())
    const [editingProfile, setEditingProfile] = useState(false)

    /* Allergen confirmations -- persisted */
    const [allergenConfirms, setAllergenConfirms] = useState(() => {
        try { return JSON.parse(localStorage.getItem('chef_allergen_confirms') || '{}') } catch { return {} }
    })
    /* Meal status overrides -- persisted */
    const [mealStatuses, setMealStatuses] = useState(() => {
        try { return JSON.parse(localStorage.getItem('chef_meal_statuses') || '{}') } catch { return {} }
    })
    /* Kitchen notes */
    const [kitchenNotes, setKitchenNotes] = useState(() => {
        try { return JSON.parse(localStorage.getItem('chef_kitchen_notes') || '{}') } catch { return {} }
    })

    const persistAllergenConfirms = (next) => { setAllergenConfirms(next); localStorage.setItem('chef_allergen_confirms', JSON.stringify(next)) }
    const persistMealStatuses = (next) => { setMealStatuses(next); localStorage.setItem('chef_meal_statuses', JSON.stringify(next)) }
    const persistNotes = (next) => { setKitchenNotes(next); localStorage.setItem('chef_kitchen_notes', JSON.stringify(next)) }

    const handleConfirmAllergen = (checkId) => {
        const next = { ...allergenConfirms, [checkId]: new Date().toLocaleString() }
        persistAllergenConfirms(next)
    }

    const handleUpdateMealStatus = (service, residentId, newStatus) => {
        const key = service + ':' + residentId
        const next = { ...mealStatuses, [key]: newStatus }
        persistMealStatuses(next)
    }

    const handleAddNote = (key, text) => {
        const existing = kitchenNotes[key] || []
        const next = { ...kitchenNotes, [key]: [...existing, { text, timestamp: new Date().toLocaleString() }] }
        persistNotes(next)
    }

    const getMealStatus = (service, residentId, defaultStatus) => {
        const key = service + ':' + residentId
        return mealStatuses[key] || defaultStatus
    }

    /* Derived stats */
    const unconfirmedAllergens = ALLERGEN_CHECKS.filter(c => !allergenConfirms[c.id]).length
    const lowStockCount = INVENTORY_ITEMS.filter(i => i.status !== 'adequate').length
    const currentMeals = TODAYS_MEALS[selectedMealService] || []
    const avgWaste = FEEDBACK_DATA.weeklyWaste.reduce((s, d) => s + d.wasteKg, 0) / FEEDBACK_DATA.weeklyWaste.length

    return (
        <DashboardShell
            roleId="chef"
            roleTag={t({ es: 'Chef — Operaciones diarias de cocina', en: 'Chef — Daily Kitchen Operations' })}
            title={t({ es: 'Centro de comando de cocina', en: 'Kitchen Command Center' })}
            badges={[]}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            notifications={CHEF_ALERTS.map(a => ({ ...a, area: t(a.area), message: t(a.message), time: t(a.time) }))}
        >
            {/* Date Bar + Profile Button */}
            <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-brand-accent" />
                    <span className="text-sm font-semibold text-brand-dark">{new Date().toLocaleDateString(lang === 'es' ? 'es-MX' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
                </div>
                <button onClick={() => setActiveSection('profile')} className="flex items-center gap-1.5 px-2.5 py-1 glass-btn rounded-full">
                    <div className="w-5 h-5 rounded-full bg-brand-primary/10 flex items-center justify-center">
                        <UserCircle className="w-3.5 h-3.5 text-brand-primary" />
                    </div>
                    <span className="text-[11px] font-medium text-brand-dark hidden sm:inline">{profile.name.split(' ').slice(0, 2).join(' ')}</span>
                </button>
            </div>

            {/* Service Countdown Bar */}
            <ServiceCountdownBar />

            {/* ---- SECTION: ALLERGEN ALERTS ---- */}
            {activeSection === 'allergens' && (
                <div className="space-y-6">
                    {flags.api.menu && !flags.demoMode && <ServiceTodayPanel />}
                    {/* Allergen Status Overview */}
                    <div className={`glass-card border-2 p-4 ${unconfirmedAllergens > 0 ? 'border-red-400/40 bg-red-500/10' : 'border-emerald-400/40 bg-emerald-500/10'}`}>
                        <div className="flex items-center gap-2 mb-1">
                            {unconfirmedAllergens > 0 ? (
                                <AlertTriangle className="w-5 h-5 text-red-600" />
                            ) : (
                                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                            )}
                            <h3 className="text-sm font-bold text-brand-dark uppercase tracking-wider">
                                {t({ es: 'Verificación de Alérgenos Pre-Servicio', en: 'Pre-Service Allergen Verification' })}
                            </h3>
                            <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ml-auto ${unconfirmedAllergens > 0 ? 'bg-red-500/15 text-red-700 border border-red-500/25' : 'bg-emerald-500/15 text-emerald-700 border border-emerald-500/25'}`}>
                                {unconfirmedAllergens > 0 ? unconfirmedAllergens + ' ' + t({ es: 'pendientes', en: 'Pending' }) : t({ es: 'Todo verificado', en: 'All Verified' })}
                            </span>
                        </div>
                        <p className="text-xs text-brand-muted mb-4">
                            {t({ es: 'Cada comida con alérgenos debe confirmarse individualmente antes del servicio. Verifica ingredientes, protocolos de contaminación cruzada y notas de preparación.', en: 'Each allergen-sensitive meal must be individually confirmed before service. Verify ingredients, cross-contamination protocols, and preparation notes.' })}
                        </p>

                        <div className="space-y-3">
                            {ALLERGEN_CHECKS.map(check => {
                                const confirmed = allergenConfirms[check.id]
                                const AllergenIcon = ALLERGEN_ICONS[check.allergen] || AlertTriangle
                                const riskLevel = check.crossContamRisk
                                const riskStyles = { high: 'bg-red-500/10 border-red-500/20 text-red-700', medium: 'bg-amber-500/10 border-amber-500/20 text-amber-700', low: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700' }

                                return (
                                    <div key={check.id} className={`glass-panel p-4 ${confirmed ? 'border-emerald-500/30' : 'border-red-500/30'}`}>
                                        <div className="flex items-start gap-3">
                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${confirmed ? 'bg-emerald-500/15' : 'bg-red-500/15'}`}>
                                                <AllergenIcon className={`w-5 h-5 ${confirmed ? 'text-emerald-600' : 'text-red-600'}`} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-sm font-bold text-brand-dark">{check.resident}</span>
                                                    <span className="text-[10px] text-brand-muted">{t({ es: 'Hab.', en: 'Rm' })} {check.room}</span>
                                                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-red-500/10 text-red-700 border border-red-500/20">
                                                        {t(ALLERGEN_LABELS[check.allergen] || { es: check.allergen, en: check.allergen })}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-brand-dark mt-1 font-medium">{t(check.dish)}</p>
                                                <p className="text-[11px] text-brand-muted mt-1">{t(check.verification)}</p>

                                                <div className="flex items-center gap-4 mt-2 text-[10px]">
                                                    <span className={`font-semibold px-1.5 py-0.5 rounded-full border ${riskStyles[riskLevel]}`}>
                                                        {t({ es: 'Contaminación cruzada', en: 'Cross-contam' })}: {t(RISK_LABELS[riskLevel])}{check.crossContamNote ? ' — ' + t(check.crossContamNote) : ''}
                                                    </span>
                                                </div>
                                                <p className="text-[10px] text-brand-muted mt-1">
                                                    <strong>{t({ es: 'Mitigación', en: 'Mitigation' })}:</strong> {t(check.mitigation)}
                                                </p>
                                            </div>
                                            <div className="flex-shrink-0">
                                                {confirmed ? (
                                                    <div className="text-center">
                                                        <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
                                                        <p className="text-[9px] text-emerald-600 font-semibold mt-1">{t({ es: 'Confirmado', en: 'Confirmed' })}</p>
                                                        <p className="text-[8px] text-brand-muted">{confirmed}</p>
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => handleConfirmAllergen(check.id)}
                                                        className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors shadow-lg shadow-red-600/25"
                                                    >
                                                        <ShieldCheck className="w-3.5 h-3.5" />
                                                        {t({ es: 'Confirmar seguro', en: 'Confirm Safe' })}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* Allergen Summary by Resident */}
                    <SectionCard title={t({ es: 'Registro de alérgenos de residentes', en: 'Resident Allergen Registry' })} icon={Users} subtitle={t({ es: 'Todos los residentes con alérgenos alimentarios', en: 'All residents with dietary allergens' })}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {RESIDENTS.filter(r => r.allergens.length > 0).map(r => (
                                <div key={r.id} className="glass-panel p-3">
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="text-sm font-semibold text-brand-dark">{r.name}</span>
                                        <span className="text-[10px] text-brand-muted">{t({ es: 'Hab.', en: 'Rm' })} {r.room}</span>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5 mb-2">
                                        {r.allergens.map((a, i) => {
                                            const AIcon = ALLERGEN_ICONS[a] || AlertTriangle
                                            return (
                                                <span key={i} className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-700">
                                                    <AIcon className="w-3 h-3" /> {t(ALLERGEN_LABELS[a] || { es: a, en: a })}
                                                </span>
                                            )
                                        })}
                                    </div>
                                    <div className="flex items-center gap-2 text-[10px] text-brand-muted">
                                        <span>{t({ es: 'Dieta', en: 'Diet' })}: <strong className="text-brand-dark">{t(r.dietType)}</strong></span>
                                        <span>{t({ es: 'Textura', en: 'Texture' })}: <strong className="text-brand-dark">{t(TEXTURE_LABELS[r.texture] || { es: r.texture, en: r.texture })}</strong></span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* ---- SECTION: TODAY'S SERVICE (Kanban) ---- */}
            {activeSection === 'service' && (
                <div className="space-y-6">
                    {flags.api.menu && !flags.demoMode && <ServiceTodayPanel />}
                    {/* Meal Service Selector */}
                    <div className="glass-card p-4">
                        <div className="flex items-center gap-3 flex-wrap">
                            <UtensilsCrossed className="w-5 h-5 text-brand-accent" />
                            <span className="text-sm font-semibold text-brand-dark">{t({ es: 'Servicio', en: 'Service' })}:</span>
                            <div className="flex gap-2 flex-wrap">
                                {MEAL_SERVICES.map(ms => (
                                    <button
                                        key={ms.id}
                                        onClick={() => setSelectedMealService(ms.id)}
                                        className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors ${selectedMealService === ms.id
                                            ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/25'
                                            : 'glass-btn text-brand-dark'
                                        }`}
                                    >
                                        {t(ms.label)} ({ms.time})
                                    </button>
                                ))}
                            </div>
                            <div className="ml-auto flex gap-2">
                                <span className="text-[10px] text-brand-muted flex items-center gap-1">
                                    <Users className="w-3 h-3" /> {currentMeals.length} {t({ es: 'platos', en: 'plates' })}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Status Filter */}
                    <div className="flex gap-2 flex-wrap">
                        <button
                            onClick={() => setFilterStatus('all')}
                            className={`px-2.5 py-1 text-[10px] font-semibold rounded-xl transition-colors ${filterStatus === 'all' ? 'bg-brand-dark text-white shadow-lg shadow-brand-dark/25' : 'glass-btn text-brand-muted'}`}
                        >{t({ es: 'Todos', en: 'All' })}</button>
                        {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                            <button
                                key={key}
                                onClick={() => setFilterStatus(key)}
                                className={`px-2.5 py-1 text-[10px] font-semibold rounded-xl border transition-colors ${filterStatus === key ? cfg.color + ' border-current' : 'glass-btn text-brand-muted'}`}
                            >
                                {t(cfg.label)}
                            </button>
                        ))}
                    </div>

                    {/* Kanban Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {currentMeals
                            .filter(m => filterStatus === 'all' || getMealStatus(selectedMealService, m.residentId, m.status) === filterStatus)
                            .map(meal => {
                                const resident = RESIDENTS.find(r => r.id === meal.residentId)
                                const currentStatus = getMealStatus(selectedMealService, meal.residentId, meal.status)
                                const statusCfg = STATUS_CONFIG[currentStatus]
                                const hasAllergens = resident && resident.allergens.length > 0
                                const statusOrder = ['queued', 'prep', 'cooking', 'plating', 'served']
                                const nextStatus = statusOrder[statusOrder.indexOf(currentStatus) + 1]

                                return (
                                    <div
                                        key={meal.residentId}
                                        className={`glass-card glass-hover p-3 cursor-pointer ${hasAllergens ? 'border-red-500/30 ring-1 ring-red-500/15' : ''}`}
                                        onClick={() => setSelectedMealCard({ ...meal, resident, currentStatus })}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-xs font-bold text-brand-dark">{resident && resident.name}</span>
                                            </div>
                                            <span className="text-[9px] text-brand-muted">{t({ es: 'Hab.', en: 'Rm' })} {resident && resident.room}</span>
                                        </div>
                                        <p className="text-[11px] text-brand-dark font-medium mb-2 line-clamp-2">{t(meal.dish)}</p>

                                        {hasAllergens && (
                                            <div className="flex flex-wrap gap-1 mb-2">
                                                {resident.allergens.map((a, i) => (
                                                    <span key={i} className="text-[8px] font-bold uppercase px-1 py-0.5 rounded-full bg-red-500/10 text-red-700 border border-red-500/20">{t(ALLERGEN_LABELS[a] || { es: a, en: a })}</span>
                                                ))}
                                            </div>
                                        )}

                                        <div className="flex items-center gap-2 mb-2 text-[10px] text-brand-muted">
                                            <span>{meal.calories} kcal</span>
                                            <span>{meal.protein} g {t({ es: 'proteína', en: 'protein' })}</span>
                                        </div>

                                        {resident && resident.texture !== 'Normal' && (
                                            <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full mb-2 inline-block ${resident.texture === 'En puré' ? 'bg-purple-500/10 text-purple-700 border border-purple-500/20' : 'bg-blue-500/10 text-blue-700 border border-blue-500/20'}`}>
                                                {t(TEXTURE_LABELS[resident.texture] || { es: resident.texture, en: resident.texture })}
                                            </span>
                                        )}

                                        <div className="flex items-center justify-between mt-1">
                                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${statusCfg.color}`}>
                                                {t(statusCfg.label)}
                                            </span>
                                            {nextStatus && (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleUpdateMealStatus(selectedMealService, meal.residentId, nextStatus) }}
                                                    className="flex items-center gap-0.5 text-[9px] font-semibold text-brand-primary hover:text-brand-primary-dark transition-colors"
                                                >
                                                    <ArrowRight className="w-3 h-3" /> {t(STATUS_CONFIG[nextStatus].label)}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                    </div>

                    {/* Service Summary */}
                    <SectionCard title={t({ es: 'Progreso del servicio', en: 'Service Progress' })} icon={BarChart3} subtitle={t((MEAL_SERVICES.find(m => m.id === selectedMealService) || {}).label) + t({ es: ' — desglose por estado', en: ' -- status breakdown' })}>
                        <div className="flex gap-4 flex-wrap">
                            {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
                                const count = currentMeals.filter(m => getMealStatus(selectedMealService, m.residentId, m.status) === key).length
                                return (
                                    <div key={key} className="flex items-center gap-2">
                                        <Circle className={`w-3 h-3 fill-current ${cfg.dot}`} />
                                        <span className="text-xs text-brand-dark font-medium">{t(cfg.label)}</span>
                                        <span className="text-sm font-bold text-brand-dark">{count}</span>
                                    </div>
                                )
                            })}
                        </div>
                        <div className="mt-3 w-full bg-black/[0.06] rounded-full h-3 flex overflow-hidden">
                            {Object.entries(STATUS_CONFIG).map(([key]) => {
                                const count = currentMeals.filter(m => getMealStatus(selectedMealService, m.residentId, m.status) === key).length
                                const pct = (count / currentMeals.length) * 100
                                if (pct === 0) return null
                                const barColors = { queued: '#d1d5db', prep: '#93c5fd', cooking: '#fcd34d', plating: '#c4b5fd', served: '#6ee7b7' }
                                return <div key={key} style={{ width: pct + '%', backgroundColor: barColors[key] }} className="h-full transition-all" />
                            })}
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* ---- SECTION: INVENTORY ---- */}
            {activeSection === 'inventory' && (
                <div className="space-y-6">
                    {flags.api.menu && !flags.demoMode && <InventoryPanel />}
                    {/* Inventory Overview Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <StatCard icon={Package} label={t({ es: 'Total de artículos', en: 'Total Items' })} value={INVENTORY_ITEMS.length} color="brand" />
                        <StatCard icon={AlertTriangle} label={t({ es: 'Baja / crítica', en: 'Low / Critical' })} value={lowStockCount} color={lowStockCount > 0 ? 'red' : 'emerald'} />
                        <StatCard icon={Truck} label={t({ es: 'Próxima entrega', en: 'Next Delivery' })} value="Apr 8" color="blue" />
                        <StatCard icon={DollarSign} label={t({ es: 'Costo diario promedio', en: 'Avg Daily Cost' })} value="$127" color="emerald" />
                    </div>

                    {/* Inventory Table */}
                    <SectionCard title={t({ es: 'Niveles de inventario en tiempo real', en: 'Real-Time Inventory Levels' })} icon={ClipboardList} subtitle={INVENTORY_ITEMS.length + t({ es: ' artículos rastreados — clic para detalles', en: ' items tracked -- click for details' })}>
                        <div className="space-y-2">
                            {INVENTORY_ITEMS.map(item => {
                                const cfg = STOCK_STATUS_CONFIG[item.status]
                                const fillPct = Math.min((item.stock / item.maxCapacity) * 100, 100)

                                return (
                                    <div
                                        key={item.id}
                                        onClick={() => setSelectedInventoryItem(item)}
                                        className={`glass-panel glass-hover flex items-center gap-3 p-3 cursor-pointer ${cfg.border} ${cfg.bg}`}
                                    >
                                        <Circle className={`w-3 h-3 fill-current flex-shrink-0 ${cfg.dot}`} />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-semibold text-brand-dark">{t(item.item)}</span>
                                                <span className="text-[10px] text-brand-muted">{t(CATEGORY_LABELS[item.category] || { es: item.category, en: item.category })}</span>
                                            </div>
                                            <div className="w-full bg-black/[0.06] rounded-full h-1.5 mt-1">
                                                <div className="h-1.5 rounded-full transition-all" style={{ width: fillPct + '%', backgroundColor: cfg.barColor }} />
                                            </div>
                                        </div>
                                        <div className="text-right flex-shrink-0">
                                            <span className={`text-sm font-bold ${cfg.text}`}>{item.stock} {t(UNIT_LABELS[item.unit] || { es: item.unit, en: item.unit })}</span>
                                            <p className="text-[9px] text-brand-muted">{t({ es: 'de', en: 'of' })} {item.maxCapacity} {t(UNIT_LABELS[item.unit] || { es: item.unit, en: item.unit })}</p>
                                        </div>
                                        <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full ${cfg.bg} ${cfg.text} border ${cfg.border}`}>{t(cfg.label)}</span>
                                        <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
                                    </div>
                                )
                            })}
                        </div>
                    </SectionCard>

                    {/* Inventory by Category Chart */}
                    <SectionCard title={t({ es: 'Distribución de inventario por categoría', en: 'Inventory Distribution by Category' })} icon={Layers} subtitle={t({ es: 'Porcentaje de capacidad ocupada por categoría', en: 'Percentage of capacity filled per category' })}>
                        <div className="h-56">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={(() => {
                                        const cats = {}
                                        INVENTORY_ITEMS.forEach(i => {
                                            if (!cats[i.category]) cats[i.category] = { category: i.category, stock: 0, capacity: 0 }
                                            cats[i.category].stock += i.stock
                                            cats[i.category].capacity += i.maxCapacity
                                        })
                                        return Object.values(cats).map(c => ({ ...c, catLabel: t(CATEGORY_LABELS[c.category] || { es: c.category, en: c.category }), pct: Math.round((c.stock / c.capacity) * 100) }))
                                    })()}
                                    margin={{ top: 5, right: 10, left: -10, bottom: 0 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="catLabel" tick={{ fontSize: 10 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 10 }} stroke="#9ca3af" domain={[0, 100]} />
                                    <Tooltip contentStyle={{ fontSize: 11, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={(v) => [v + '%', t({ es: 'Nivel de inventario', en: 'Inventory Level' })]} />
                                    <ReferenceLine y={30} stroke="#dc2626" strokeDasharray="4 4" label={{ value: t({ es: 'Reordenar', en: 'Reorder' }), fontSize: 9, fill: '#dc2626' }} />
                                    <Bar dataKey="pct" radius={[6, 6, 0, 0]} name={t({ es: '% de inventario', en: 'Stock %' })}>
                                        {(() => {
                                            const cats = {}
                                            INVENTORY_ITEMS.forEach(i => {
                                                if (!cats[i.category]) cats[i.category] = { stock: 0, capacity: 0 }
                                                cats[i.category].stock += i.stock
                                                cats[i.category].capacity += i.maxCapacity
                                            })
                                            return Object.values(cats).map((c, i) => {
                                                const pct = (c.stock / c.capacity) * 100
                                                return <Cell key={i} fill={pct >= 60 ? '#059669' : pct >= 30 ? '#d97706' : '#dc2626'} />
                                            })
                                        })()}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* ---- SECTION: MEAL FEEDBACK ---- */}
            {activeSection === 'feedback' && (
                <div className="space-y-6">
                    {/* Waste Tracking Chart */}
                    <SectionCard title={t({ es: 'Rastreador semanal de desperdicio alimentario', en: 'Weekly Food Waste Tracker' })} icon={Trash2} subtitle={t({ es: 'Prom.: ', en: 'Avg: ' }) + avgWaste.toFixed(1) + t({ es: ' kg/día — Meta: < 2.0 kg/día', en: ' kg/day -- Target: < 2.0 kg/day' })}>
                        <div className="h-56">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={FEEDBACK_DATA.weeklyWaste.map(d => ({ ...d, day: t(DAY_LABELS[d.day] || { es: d.day, en: d.day }) }))} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                    <Tooltip contentStyle={{ fontSize: 11, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={(v) => [v + ' kg', t({ es: 'Desperdicio alimentario', en: 'Food Waste' })]} />
                                    <ReferenceLine y={2.0} stroke="#d97706" strokeDasharray="4 4" label={{ value: t({ es: 'Meta', en: 'Target' }), fontSize: 9, fill: '#d97706' }} />
                                    <Bar dataKey="wasteKg" radius={[6, 6, 0, 0]} name={t({ es: 'Desperdicio (kg)', en: 'Waste (kg)' })}>
                                        {FEEDBACK_DATA.weeklyWaste.map((d, i) => (
                                            <Cell key={i} fill={d.wasteKg <= 2.0 ? '#059669' : d.wasteKg <= 2.5 ? '#d97706' : '#dc2626'} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </SectionCard>

                    {/* Dish Ratings Table */}
                    <SectionCard title={t({ es: 'Tablero de rendimiento de platillos', en: 'Dish Performance Board' })} icon={Star} subtitle={t({ es: 'Haz clic en un platillo para ver la retroalimentación detallada', en: 'Click a dish for detailed feedback' })}>
                        <div className="space-y-2">
                            {FEEDBACK_DATA.dishRatings.map((dish, i) => (
                                <div
                                    key={i}
                                    onClick={() => setSelectedFeedbackDish(dish)}
                                    className="glass-panel glass-hover flex items-center gap-3 p-3 cursor-pointer"
                                >
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-semibold text-brand-dark">{t(dish.dish)}</span>
                                            <span className="text-[10px] text-brand-muted">{t(dish.category)}</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 flex-shrink-0">
                                        {dish.trend === 'up' && <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />}
                                        {dish.trend === 'down' && <TrendingDown className="w-3.5 h-3.5 text-red-500" />}
                                        {dish.trend === 'stable' && <MinusIcon className="w-3.5 h-3.5 text-gray-400" />}
                                    </div>
                                    <div className="flex items-center gap-1 flex-shrink-0">
                                        <Star className={`w-3.5 h-3.5 ${dish.avgRating >= 4.0 ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
                                        <span className="text-sm font-bold text-brand-dark">{dish.avgRating}</span>
                                    </div>
                                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border flex-shrink-0 ${dish.rejection <= 5 ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20' : dish.rejection <= 12 ? 'bg-amber-500/10 text-amber-700 border-amber-500/20' : 'bg-red-500/10 text-red-700 border-red-500/20'}`}>
                                        {dish.rejection}% {t({ es: 'rechazo', en: 'reject' })}
                                    </span>
                                    <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
                                </div>
                            ))}
                        </div>
                    </SectionCard>

                    {/* Recent Resident Comments */}
                    <SectionCard title={t({ es: 'Retroalimentación reciente de residentes', en: 'Recent Resident Feedback' })} icon={FileText} subtitle={t({ es: 'Comentarios directos de los residentes', en: 'Direct comments from residents' })}>
                        <div className="space-y-2">
                            {FEEDBACK_DATA.residentFeedback.map((fb, i) => (
                                <div key={i} className={`p-3 rounded-2xl border ${fb.sentiment === 'positive' ? 'border-emerald-500/20 bg-emerald-500/10' : fb.sentiment === 'negative' ? 'border-red-500/20 bg-red-500/10' : 'border-white/60 bg-white/40'}`}>
                                    <div className="flex items-center gap-2 mb-1">
                                        {fb.sentiment === 'positive' && <ThumbsUp className="w-3.5 h-3.5 text-emerald-500" />}
                                        {fb.sentiment === 'negative' && <ThumbsDown className="w-3.5 h-3.5 text-red-500" />}
                                        {fb.sentiment === 'neutral' && <MinusIcon className="w-3.5 h-3.5 text-gray-400" />}
                                        <span className="text-sm font-semibold text-brand-dark">{fb.resident}</span>
                                        <span className="text-[10px] text-brand-muted">{t(fb.meal)} -- {fb.date}</span>
                                    </div>
                                    <p className="text-xs text-brand-dark leading-relaxed pl-6">"{t(fb.comment)}"</p>
                                </div>
                            ))}
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* ---- SECTION: PURCHASE LOG ---- */}
            {activeSection === 'purchases' && (
                <div className="space-y-6">
                    {flags.api.menu && !flags.demoMode && <ShoppingListPanel />}
                    {/* Weekly Cost Analytics */}
                    <SectionCard title={t({ es: 'Tendencia de costos semanales', en: 'Weekly Cost Trend' })} icon={DollarSign} subtitle={t({ es: 'Desglose de costos de alimentos, insumos y desperdicio', en: 'Food, supplies, and waste cost breakdown' })}>
                        <div className="h-56">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={WEEKLY_COST_DATA.map(w => ({ ...w, week: t(WEEK_LABELS[w.week] || { es: w.week, en: w.week }) }))} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                    <Tooltip contentStyle={{ fontSize: 11, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={(v) => ['$' + v, '']} />
                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                    <Bar dataKey="food" stackId="a" fill="#5B8DE5" name={t({ es: 'Alimentos', en: 'Food' })} radius={[0, 0, 0, 0]} />
                                    <Bar dataKey="supplies" stackId="a" fill="#2FD4C6" name={t({ es: 'Insumos', en: 'Supplies' })} radius={[0, 0, 0, 0]} />
                                    <Bar dataKey="waste" stackId="a" fill="#dc2626" name={t({ es: 'Desperdicio', en: 'Waste' })} radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="grid grid-cols-3 gap-3 mt-3">
                            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-center">
                                <p className="text-[10px] text-blue-600 font-semibold uppercase">{t({ es: 'Prom. alimentos/sem.', en: 'Avg Food/Week' })}</p>
                                <p className="text-lg font-bold font-display text-blue-800">${Math.round(WEEKLY_COST_DATA.reduce((s, w) => s + w.food, 0) / WEEKLY_COST_DATA.length)}</p>
                            </div>
                            <div className="p-2.5 rounded-xl bg-white/40 border border-white/60 text-center">
                                <p className="text-[10px] text-gray-600 font-semibold uppercase">{t({ es: 'Prom. insumos/sem.', en: 'Avg Supplies/Week' })}</p>
                                <p className="text-lg font-bold font-display text-gray-800">${Math.round(WEEKLY_COST_DATA.reduce((s, w) => s + w.supplies, 0) / WEEKLY_COST_DATA.length)}</p>
                            </div>
                            <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-center">
                                <p className="text-[10px] text-red-600 font-semibold uppercase">{t({ es: 'Prom. desperdicio/sem.', en: 'Avg Waste Cost/Week' })}</p>
                                <p className="text-lg font-bold font-display text-red-800">${Math.round(WEEKLY_COST_DATA.reduce((s, w) => s + w.waste, 0) / WEEKLY_COST_DATA.length)}</p>
                            </div>
                        </div>
                    </SectionCard>

                    {/* Purchase Log Entries */}
                    <SectionCard title={t({ es: 'Registro de compras y entregas', en: 'Purchase & Delivery Log' })} icon={Receipt} subtitle={PURCHASE_LOG.length + t({ es: ' pedidos recientes — clic para detalles', en: ' recent orders -- click for details' })}>
                        <div className="space-y-2">
                            {PURCHASE_LOG.map(p => (
                                <div
                                    key={p.id}
                                    onClick={() => setSelectedPurchase(p)}
                                    className={`glass-panel glass-hover flex items-center gap-3 p-3 cursor-pointer ${!p.orderMatch || !p.deliveryOnTime ? 'border-amber-500/30 bg-amber-500/10' : ''}`}
                                >
                                    <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary flex-shrink-0">
                                        <Truck className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-semibold text-brand-dark">{p.supplier}</span>
                                            <span className="text-[10px] text-brand-muted">{p.date}</span>
                                        </div>
                                        <p className="text-[11px] text-brand-muted mt-0.5">
                                            {p.items.map(it => t(it.name)).join(', ')}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 flex-shrink-0">
                                        <span className="text-sm font-bold text-brand-dark">${p.totalCost.toFixed(2)}</span>
                                        <div className="flex gap-1">
                                            {p.orderMatch ? (
                                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                            ) : (
                                                <AlertTriangle className="w-4 h-4 text-amber-500" />
                                            )}
                                            {p.deliveryOnTime ? (
                                                <Clock className="w-4 h-4 text-emerald-500" />
                                            ) : (
                                                <Clock className="w-4 h-4 text-red-500" />
                                            )}
                                        </div>
                                    </div>
                                    <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
                                </div>
                            ))}
                        </div>
                    </SectionCard>

                    {/* Cost per Plate */}
                    <SectionCard title={t({ es: 'Analítica de costos', en: 'Cost Analytics' })} icon={Percent} subtitle={t({ es: 'Métricas de eficiencia de costos', en: 'Cost efficiency metrics' })}>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div className="glass-panel p-3 text-center">
                                <p className="text-[10px] text-brand-muted font-semibold uppercase">{t({ es: 'Costo/plato (prom.)', en: 'Cost/Plate (Avg)' })}</p>
                                <p className="text-xl font-bold font-display text-brand-dark mt-1">$5.80</p>
                                <p className="text-[9px] text-emerald-600 font-semibold flex items-center justify-center gap-0.5 mt-0.5"><TrendingDown className="w-3 h-3" /> -3.2% {t({ es: 'vs mes pasado', en: 'vs last month' })}</p>
                            </div>
                            <div className="glass-panel p-3 text-center">
                                <p className="text-[10px] text-brand-muted font-semibold uppercase">{t({ es: 'Costo/residente/día', en: 'Cost/Resident/Day' })}</p>
                                <p className="text-xl font-bold font-display text-brand-dark mt-1">$15.90</p>
                                <p className="text-[9px] text-brand-muted mt-0.5">{t({ es: 'Meta: $16.50', en: 'Target: $16.50' })}</p>
                            </div>
                            <div className="glass-panel p-3 text-center">
                                <p className="text-[10px] text-brand-muted font-semibold uppercase">{t({ es: '% de presupuesto en desperdicio', en: 'Waste % of Budget' })}</p>
                                <p className="text-xl font-bold font-display text-amber-600 mt-1">4.1%</p>
                                <p className="text-[9px] text-brand-muted mt-0.5">{t({ es: 'Meta: < 5%', en: 'Target: < 5%' })}</p>
                            </div>
                            <div className="glass-panel p-3 text-center">
                                <p className="text-[10px] text-brand-muted font-semibold uppercase">{t({ es: 'Calificación de proveedores', en: 'Supplier Score' })}</p>
                                <p className="text-xl font-bold font-display text-brand-dark mt-1">4.2/5</p>
                                <p className="text-[9px] text-emerald-600 font-semibold flex items-center justify-center gap-0.5 mt-0.5"><TrendingUp className="w-3 h-3" />{t({ es: 'Estable', en: 'Stable' })}</p>
                            </div>
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* ---- MODALS ---- */}
            {selectedMealCard && (
                <Modal onClose={() => setSelectedMealCard(null)}>
                    <MealCardModal
                        meal={selectedMealCard}
                        onStatusChange={(newStatus) => { handleUpdateMealStatus(selectedMealService, selectedMealCard.residentId, newStatus); setSelectedMealCard({ ...selectedMealCard, currentStatus: newStatus }) }}
                        notes={kitchenNotes['meal:' + selectedMealService + ':' + selectedMealCard.residentId] || []}
                        onAddNote={(text) => handleAddNote('meal:' + selectedMealService + ':' + selectedMealCard.residentId, text)}
                        onClose={() => setSelectedMealCard(null)}
                    />
                </Modal>
            )}
            {selectedInventoryItem && (
                <Modal onClose={() => setSelectedInventoryItem(null)}>
                    <InventoryDetailModal
                        item={selectedInventoryItem}
                        onClose={() => setSelectedInventoryItem(null)}
                    />
                </Modal>
            )}
            {selectedPurchase && (
                <Modal onClose={() => setSelectedPurchase(null)}>
                    <PurchaseDetailModal
                        purchase={selectedPurchase}
                        notes={kitchenNotes['purchase:' + selectedPurchase.id] || []}
                        onAddNote={(text) => handleAddNote('purchase:' + selectedPurchase.id, text)}
                        onClose={() => setSelectedPurchase(null)}
                    />
                </Modal>
            )}
            {selectedFeedbackDish && (
                <Modal onClose={() => setSelectedFeedbackDish(null)}>
                    <DishFeedbackModal
                        dish={selectedFeedbackDish}
                        residentFeedback={FEEDBACK_DATA.residentFeedback}
                        onClose={() => setSelectedFeedbackDish(null)}
                    />
                </Modal>
            )}

            {/* SECTION: My Profile */}
            {activeSection === 'profile' && (
                <div className="space-y-6">
                    <div className="glass-card overflow-hidden">
                        <div className="bg-gradient-to-r from-brand-primary/10 via-brand-accent/5 to-transparent px-6 py-5 border-b hairline">
                            <div className="flex items-start gap-4">
                                <div className="w-16 h-16 rounded-2xl bg-brand-primary/10 border-2 border-brand-primary/20 flex items-center justify-center flex-shrink-0">
                                    <UserCircle className="w-8 h-8 text-brand-primary" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-xl font-bold text-brand-dark">{profile.name}</h3>
                                    <p className="text-sm text-brand-accent font-medium">{profile.title}</p>
                                    <p className="text-xs text-brand-muted mt-1">{profile.institution}</p>
                                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary border border-brand-primary/20">{profile.license}</span>
                                        <span className="text-[10px] text-brand-muted flex items-center gap-1"><Briefcase className="w-3 h-3" /> {profile.yearsExperience} {t({ es: 'años de experiencia', en: 'years experience' })}</span>
                                        <span className="text-[10px] text-brand-muted flex items-center gap-1"><Users className="w-3 h-3" /> {profile.residentsManaged} {t({ es: 'residentes', en: 'residents' })}</span>
                                    </div>
                                </div>
                                <button onClick={() => setEditingProfile(true)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium glass-btn text-brand-dark">
                                    <Pencil className="w-3.5 h-3.5 text-brand-accent" /> {t({ es: 'Editar perfil', en: 'Edit Profile' })}
                                </button>
                            </div>
                        </div>
                        <div className="p-6">
                            <p className="text-sm text-brand-dark leading-relaxed mb-5">{profile.bio}</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <ProfileField icon={GraduationCap} label={t({ es: 'Formación', en: 'Education' })} value={profile.education} />
                                <ProfileField icon={FileText} label={t({ es: 'Certificaciones', en: 'Certifications' })} value={profile.certifications} />
                                <ProfileField icon={Mail} label={t({ es: 'Correo', en: 'Email' })} value={profile.email} />
                                <ProfileField icon={Phone} label={t({ es: 'Teléfono', en: 'Phone' })} value={profile.phone} />
                                <ProfileField icon={Building2} label={t({ es: 'Oficina', en: 'Office' })} value={profile.office} />
                                <ProfileField icon={Globe} label={t({ es: 'Especialización', en: 'Specialization' })} value={profile.specialization} />
                                <ProfileField icon={Clock} label={t({ es: 'Turno', en: 'Shift' })} value={profile.shiftStart + ' -- ' + profile.shiftEnd} />
                                <ProfileField icon={Activity} label={t({ es: 'Estado', en: 'Status' })} value={t({ es: 'En turno', en: 'On Shift' })} valueColor="text-emerald-600" />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL: Edit Profile */}
            {editingProfile && (
                <Modal onClose={() => setEditingProfile(false)}>
                    <ProfileEditModal profile={profile} onClose={() => setEditingProfile(false)} onSave={(updated) => { setProfile(updated); saveProfile(updated); setEditingProfile(false) }} />
                </Modal>
            )}
        </DashboardShell>
    )
}

/* ================================================================
   SERVICE COUNTDOWN BAR
   ================================================================ */
function ServiceCountdownBar() {
    const { t } = useLanguage()
    return (
        <div className="glass-card p-4 mb-6">
            <div className="flex items-center gap-2 mb-3">
                <Timer className="w-4 h-4 text-brand-accent" />
                <span className="text-xs font-semibold text-brand-dark uppercase tracking-wider">{t({ es: 'Cuenta regresiva del servicio', en: 'Service Countdown' })}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {MEAL_SERVICES.map(ms => (
                    <CountdownChip key={ms.id} label={ms.label} time={ms.time} targetHour={ms.targetHour} targetMin={ms.targetMin} />
                ))}
            </div>
        </div>
    )
}

function CountdownChip({ label, time, targetHour, targetMin }) {
    const { t } = useLanguage()
    const { timeLeft, urgency } = useCountdown(targetHour, targetMin)
    const urgencyStyles = {
        normal: 'border-white/60 bg-white/40',
        warning: 'border-amber-500/20 bg-amber-500/10',
        critical: 'border-red-500/25 bg-red-500/10 animate-pulse',
        past: 'border-emerald-500/20 bg-emerald-500/10',
    }
    const textStyles = {
        normal: 'text-brand-dark',
        warning: 'text-amber-700',
        critical: 'text-red-700',
        past: 'text-emerald-700',
    }
    return (
        <div className={`p-3 rounded-2xl border text-center ${urgencyStyles[urgency]}`}>
            <p className="text-[10px] font-semibold text-brand-muted uppercase">{t(label)} ({time})</p>
            <p className={`text-sm font-bold mt-1 ${textStyles[urgency]}`}>{timeLeft}</p>
        </div>
    )
}

/* ================================================================
   SUB-COMPONENTS
   ================================================================ */

function SectionCard({ title, icon: Icon, subtitle, children }) {
    return (
        <div className="glass-card overflow-hidden">
            <div className="px-5 py-4 border-b hairline flex items-center gap-3">
                <Icon className="w-5 h-5 text-brand-accent" />
                <div>
                    <h3 className="text-sm font-semibold text-brand-dark">{title}</h3>
                    {subtitle && <p className="text-[11px] text-brand-muted">{subtitle}</p>}
                </div>
            </div>
            <div className="p-5">{children}</div>
        </div>
    )
}

function StatCard({ icon: Icon, label, value, color }) {
    const colors = {
        brand: 'bg-brand-primary/10 text-brand-primary border-brand-primary/20',
        red: 'bg-red-500/10 text-red-600 border-red-500/20',
        emerald: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
        blue: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
        amber: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
    }
    return (
        <div className={`glass-card p-3 text-center ${colors[color]}`}>
            <Icon className="w-5 h-5 mx-auto mb-1 opacity-70" />
            <p className="text-[10px] font-semibold uppercase opacity-70">{label}</p>
            <p className="text-lg font-bold font-display mt-0.5">{value}</p>
        </div>
    )
}

function Modal({ onClose, children }) {
    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" onClick={onClose}>
            <div className="absolute inset-0 bg-brand-dark/30 backdrop-blur-sm" />
            <div
                className="relative glass-modal w-full max-w-lg max-h-[85vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
                style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}
            >
                {children}
            </div>
        </div>
    )
}

function NoteSection({ notes, onAddNote }) {
    const { t } = useLanguage()
    const [showForm, setShowForm] = useState(false)
    const [text, setText] = useState('')
    const [justSaved, setJustSaved] = useState(false)

    const handleSave = () => {
        if (!text.trim()) return
        onAddNote(text.trim())
        setText('')
        setShowForm(false)
        setJustSaved(true)
        setTimeout(() => setJustSaved(false), 2500)
    }

    return (
        <div>
            <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider">
                    {t({ es: 'Notas de cocina', en: 'Kitchen Notes' })} {notes.length > 0 && <span className="text-brand-primary">({notes.length})</span>}
                </p>
            </div>
            {notes.length > 0 && (
                <div className="space-y-2 mb-3">
                    {notes.map((note, i) => (
                        <div key={i} className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                            <div className="flex items-start gap-2">
                                <FileText className="w-3.5 h-3.5 text-amber-500 mt-0.5 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm text-brand-dark leading-relaxed">{note.text}</p>
                                    <p className="text-[10px] text-brand-muted mt-1 flex items-center gap-1"><Clock className="w-3 h-3" /> {note.timestamp}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
            {notes.length === 0 && !showForm && (
                <div className="p-3 rounded-xl bg-white/40 border border-white/60 text-center mb-3">
                    <p className="text-xs text-brand-muted">{t({ es: 'Aún no se han añadido notas de cocina', en: 'No kitchen notes added yet' })}</p>
                </div>
            )}
            {showForm && (
                <div className="p-3 rounded-xl bg-white/40 border border-white/60 space-y-2 mb-3" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                    <textarea
                        autoFocus rows={3} value={text} onChange={e => setText(e.target.value)}
                        className="w-full px-3 py-2 text-sm glass-input focus:outline-none resize-none text-brand-dark placeholder-brand-muted/50"
                        placeholder={t({ es: 'Escribe una nota de cocina, instrucción de preparación o incidencia...', en: 'Enter kitchen note, preparation instruction, or issue...' })}
                    />
                    <div className="flex items-center gap-2 justify-end">
                        <button onClick={() => { setShowForm(false); setText('') }} className="px-3 py-1.5 text-xs font-medium text-brand-muted hover:text-brand-dark transition-colors rounded-xl">{t({ es: 'Cancelar', en: 'Cancel' })}</button>
                        <button onClick={handleSave} disabled={!text.trim()} className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-xl transition-colors ${text.trim() ? 'bg-brand-primary text-white hover:bg-brand-primary-dark shadow-lg shadow-brand-primary/25' : 'bg-black/[0.06] text-gray-400 cursor-not-allowed'}`}>
                            <Send className="w-3 h-3" /> {t({ es: 'Guardar nota', en: 'Save Note' })}
                        </button>
                    </div>
                </div>
            )}
            {justSaved && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2 mb-3" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    <p className="text-xs font-medium text-emerald-700">{t({ es: 'Nota de cocina guardada correctamente', en: 'Kitchen note saved successfully' })}</p>
                </div>
            )}
            <button onClick={() => setShowForm(true)} disabled={showForm} className={`w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-colors ${showForm ? 'bg-white/30 text-gray-400 border border-white/50 cursor-default' : 'glass-btn text-brand-dark'}`}>
                <Plus className="w-3.5 h-3.5" /> {t({ es: 'Añadir nota de cocina', en: 'Add Kitchen Note' })}
            </button>
        </div>
    )
}

/* ================================================================
   MODAL CONTENTS
   ================================================================ */

function MealCardModal({ meal, onStatusChange, notes, onAddNote, onClose }) {
    const { t } = useLanguage()
    const resident = meal.resident
    const statusOrder = ['queued', 'prep', 'cooking', 'plating', 'served']

    return (
        <div>
            <div className="px-6 py-4 border-b hairline bg-white/40 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <UtensilsCrossed className="w-5 h-5 text-brand-accent" />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{resident && resident.name} -- {t({ es: 'Ficha de comida', en: 'Meal Card' })}</h3>
                        <p className="text-[11px] text-brand-muted">{t({ es: 'Hab.', en: 'Rm' })} {resident && resident.room} -- {resident && t(resident.dietType)}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                {/* Dish info */}
                <div className="p-3 rounded-xl bg-brand-primary/5 border border-brand-primary/10">
                    <p className="text-sm font-semibold text-brand-dark">{t(meal.dish)}</p>
                    <div className="flex gap-4 mt-1 text-[11px] text-brand-muted">
                        <span>{meal.calories} kcal</span>
                        <span>{meal.protein} g {t({ es: 'proteína', en: 'protein' })}</span>
                    </div>
                </div>

                {/* Resident profile */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="p-2.5 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-[10px] text-brand-muted uppercase">{t({ es: 'Tipo de dieta', en: 'Diet Type' })}</p>
                        <p className="text-xs font-medium text-brand-dark">{resident && t(resident.dietType)}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-[10px] text-brand-muted uppercase">{t({ es: 'Textura', en: 'Texture' })}</p>
                        <p className="text-xs font-medium text-brand-dark">{resident && t(TEXTURE_LABELS[resident.texture] || { es: resident.texture, en: resident.texture })}</p>
                    </div>
                </div>

                {/* Allergens */}
                {resident && resident.allergens.length > 0 && (
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                        <p className="text-[10px] text-red-600 font-semibold uppercase mb-1">{t({ es: 'Advertencia de alérgenos', en: 'Allergen Warning' })}</p>
                        <div className="flex flex-wrap gap-1.5">
                            {resident.allergens.map((a, i) => {
                                const AIcon = ALLERGEN_ICONS[a] || AlertTriangle
                                return (
                                    <span key={i} className="flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/60 border border-red-500/25 text-red-700">
                                        <AIcon className="w-3 h-3" /> {t(ALLERGEN_LABELS[a] || { es: a, en: a })}
                                    </span>
                                )
                            })}
                        </div>
                    </div>
                )}

                {/* Preparation notes */}
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Notas de preparación', en: 'Preparation Notes' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(meal.notes)}</p>
                    </div>
                </div>

                {/* Status workflow */}
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Estado del flujo de trabajo', en: 'Workflow Status' })}</p>
                    <div className="flex gap-1 items-center flex-wrap">
                        {statusOrder.map((s, i) => {
                            const cfg = STATUS_CONFIG[s]
                            const isActive = s === meal.currentStatus
                            const isPast = statusOrder.indexOf(s) < statusOrder.indexOf(meal.currentStatus)
                            return (
                                <div key={s} className="flex items-center gap-1">
                                    <button
                                        onClick={() => onStatusChange(s)}
                                        className={`px-2 py-1 text-[10px] font-semibold rounded-full border transition-all ${isActive ? cfg.color + ' ring-2 ring-offset-1 ring-brand-primary/30' : isPast ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20' : 'bg-white/40 text-gray-500 border-white/60 hover:bg-white/70'}`}
                                    >
                                        {t(cfg.label)}
                                    </button>
                                    {i < statusOrder.length - 1 && <ArrowRight className="w-3 h-3 text-gray-300" />}
                                </div>
                            )
                        })}
                    </div>
                </div>

                {/* Conditions */}
                {resident && resident.conditions.length > 0 && (
                    <div>
                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Condiciones médicas', en: 'Medical Conditions' })}</p>
                        <div className="flex flex-wrap gap-1.5">
                            {resident.conditions.map((c, i) => (
                                <span key={i} className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-700">{t(c)}</span>
                            ))}
                        </div>
                    </div>
                )}

                <NoteSection notes={notes} onAddNote={onAddNote} />
            </div>
        </div>
    )
}

function InventoryDetailModal({ item, onClose }) {
    const { t } = useLanguage()
    const cfg = STOCK_STATUS_CONFIG[item.status]
    const fillPct = Math.min((item.stock / item.maxCapacity) * 100, 100)
    const unitLabel = t(UNIT_LABELS[item.unit] || { es: item.unit, en: item.unit })

    return (
        <div>
            <div className={`px-6 py-4 border-b hairline flex items-center justify-between ${cfg.bg}`}>
                <div className="flex items-center gap-3">
                    <Package className={`w-5 h-5 ${cfg.text}`} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(item.item)}</h3>
                        <p className="text-[11px] text-brand-muted">{t(CATEGORY_LABELS[item.category] || { es: item.category, en: item.category })} -- {item.supplier}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="text-center py-2">
                    <p className={`text-4xl font-bold font-display ${cfg.text}`}>{item.stock}<span className="text-lg text-brand-muted"> {unitLabel}</span></p>
                    <p className="text-xs text-brand-muted mt-1">{t({ es: 'de', en: 'of' })} {item.maxCapacity} {unitLabel} {t({ es: 'de capacidad', en: 'capacity' })}</p>
                    <div className="w-full bg-black/[0.06] rounded-full h-3 mt-3 mx-auto max-w-xs">
                        <div className="h-3 rounded-full transition-all" style={{ width: fillPct + '%', backgroundColor: cfg.barColor }} />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="p-2.5 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-[10px] text-brand-muted uppercase">{t({ es: 'Umbral de reorden', en: 'Reorder Threshold' })}</p>
                        <p className="text-xs font-medium text-brand-dark">{item.threshold} {unitLabel}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-[10px] text-brand-muted uppercase">{t({ es: 'Costo por', en: 'Cost per' })} {unitLabel}</p>
                        <p className="text-xs font-medium text-brand-dark">${item.costPerUnit.toFixed(2)}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-[10px] text-brand-muted uppercase">{t({ es: 'Última entrega', en: 'Last Delivery' })}</p>
                        <p className="text-xs font-medium text-brand-dark">{item.lastDelivery}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-[10px] text-brand-muted uppercase">{t({ es: 'Próxima entrega', en: 'Next Delivery' })}</p>
                        <p className="text-xs font-medium text-brand-dark">{item.nextDelivery}</p>
                    </div>
                </div>

                <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                    <p className="text-[10px] text-brand-muted uppercase mb-1">{t({ es: 'Proveedor', en: 'Supplier' })}</p>
                    <div className="flex items-center gap-2">
                        <Truck className="w-4 h-4 text-brand-muted" />
                        <span className="text-sm font-medium text-brand-dark">{item.supplier}</span>
                    </div>
                </div>

                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                    <p className="text-[10px] text-blue-600 font-semibold uppercase mb-1">{t({ es: 'Valor del inventario', en: 'Stock Value' })}</p>
                    <p className="text-lg font-bold font-display text-blue-800">${(item.stock * item.costPerUnit).toFixed(2)}</p>
                    <p className="text-[10px] text-blue-600 mt-0.5">{t({ es: 'Valor a capacidad total', en: 'Full capacity value' })}: ${(item.maxCapacity * item.costPerUnit).toFixed(2)}</p>
                </div>
            </div>
        </div>
    )
}

function PurchaseDetailModal({ purchase, notes, onAddNote, onClose }) {
    const { t } = useLanguage()
    return (
        <div>
            <div className={`px-6 py-4 border-b hairline flex items-center justify-between ${!purchase.orderMatch || !purchase.deliveryOnTime ? 'bg-amber-500/10' : 'bg-white/40'}`}>
                <div className="flex items-center gap-3">
                    <Receipt className="w-5 h-5 text-brand-accent" />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{purchase.supplier}</h3>
                        <p className="text-[11px] text-brand-muted">{purchase.date} -- {t({ es: 'Ref', en: 'Ref' })}: {purchase.invoiceRef}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                {/* Order items */}
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Artículos entregados', en: 'Items Delivered' })}</p>
                    <div className="space-y-1.5">
                        {purchase.items.map((item, i) => (
                            <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-white/40 border border-white/60">
                                <span className="text-sm text-brand-dark">{t(item.name)}</span>
                                <div className="flex items-center gap-3">
                                    <span className="text-xs text-brand-muted">{t(item.qty)}</span>
                                    <span className="text-sm font-semibold text-brand-dark">${item.cost.toFixed(2)}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Total */}
                <div className="p-3 rounded-xl bg-brand-primary/5 border border-brand-primary/10 flex items-center justify-between">
                    <span className="text-sm font-semibold text-brand-dark">{t({ es: 'Costo total', en: 'Total Cost' })}</span>
                    <span className="text-lg font-bold font-display text-brand-primary">${purchase.totalCost.toFixed(2)}</span>
                </div>

                {/* Status indicators */}
                <div className="grid grid-cols-2 gap-3">
                    <div className={`p-2.5 rounded-xl border ${purchase.orderMatch ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-amber-500/10 border-amber-500/20'}`}>
                        <div className="flex items-center gap-2">
                            {purchase.orderMatch ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-amber-600" />}
                            <div>
                                <p className="text-[10px] uppercase font-semibold text-brand-muted">{t({ es: 'Coincidencia de pedido', en: 'Order Match' })}</p>
                                <p className={`text-xs font-medium ${purchase.orderMatch ? 'text-emerald-700' : 'text-amber-700'}`}>
                                    {purchase.orderMatch ? t({ es: 'Coincide', en: 'Matched' }) : t({ es: 'Discrepancia', en: 'Discrepancy' })}
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className={`p-2.5 rounded-xl border ${purchase.deliveryOnTime ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                        <div className="flex items-center gap-2">
                            {purchase.deliveryOnTime ? <Clock className="w-4 h-4 text-emerald-600" /> : <Clock className="w-4 h-4 text-red-600" />}
                            <div>
                                <p className="text-[10px] uppercase font-semibold text-brand-muted">{t({ es: 'Entrega', en: 'Delivery' })}</p>
                                <p className={`text-xs font-medium ${purchase.deliveryOnTime ? 'text-emerald-700' : 'text-red-700'}`}>
                                    {purchase.deliveryOnTime ? t({ es: 'A tiempo', en: 'On Time' }) : t({ es: 'Tarde', en: 'Late' })}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quality score */}
                <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                    <p className="text-[10px] text-brand-muted uppercase mb-1">{t({ es: 'Calificación de calidad', en: 'Quality Score' })}</p>
                    <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map(s => (
                            <Star key={s} className={`w-4 h-4 ${s <= purchase.qualityScore ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`} />
                        ))}
                        <span className="text-sm font-bold text-brand-dark ml-2">{purchase.qualityScore}/5</span>
                    </div>
                </div>

                <NoteSection notes={notes} onAddNote={onAddNote} />
            </div>
        </div>
    )
}

function DishFeedbackModal({ dish, residentFeedback, onClose }) {
    const { t } = useLanguage()
    return (
        <div>
            <div className="px-6 py-4 border-b hairline bg-white/40 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Star className="w-5 h-5 text-brand-accent" />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(dish.dish)}</h3>
                        <p className="text-[11px] text-brand-muted">{t(dish.category)} -- {dish.totalRatings} {t({ es: 'calificaciones', en: 'ratings' })}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                {/* Rating summary */}
                <div className="text-center py-2">
                    <div className="flex items-center justify-center gap-1 mb-1">
                        {[1, 2, 3, 4, 5].map(s => (
                            <Star key={s} className={`w-5 h-5 ${s <= Math.round(dish.avgRating) ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`} />
                        ))}
                    </div>
                    <p className="text-3xl font-bold font-display text-brand-dark">{dish.avgRating}<span className="text-lg text-brand-muted">/5</span></p>
                    <p className="text-xs text-brand-muted mt-1">{dish.totalRatings} {t({ es: 'calificaciones en total', en: 'total ratings' })}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className={`p-3 rounded-2xl border text-center ${dish.rejection <= 5 ? 'bg-emerald-500/10 border-emerald-500/20' : dish.rejection <= 12 ? 'bg-amber-500/10 border-amber-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                        <p className="text-[10px] font-semibold uppercase opacity-70">{t({ es: 'Tasa de rechazo', en: 'Rejection Rate' })}</p>
                        <p className={`text-xl font-bold font-display ${dish.rejection <= 5 ? 'text-emerald-700' : dish.rejection <= 12 ? 'text-amber-700' : 'text-red-700'}`}>{dish.rejection}%</p>
                    </div>
                    <div className="glass-panel p-3 text-center">
                        <p className="text-[10px] font-semibold uppercase text-brand-muted">{t({ es: 'Tendencia', en: 'Trend' })}</p>
                        <div className="flex items-center justify-center gap-1 mt-1">
                            {dish.trend === 'up' && <TrendingUp className="w-5 h-5 text-emerald-500" />}
                            {dish.trend === 'down' && <TrendingDown className="w-5 h-5 text-red-500" />}
                            {dish.trend === 'stable' && <MinusIcon className="w-5 h-5 text-gray-400" />}
                            <span className={`text-sm font-bold ${dish.trend === 'up' ? 'text-emerald-600' : dish.trend === 'down' ? 'text-red-600' : 'text-gray-600'}`}>
                                {dish.trend === 'up' ? t({ es: 'Mejorando', en: 'Improving' }) : dish.trend === 'down' ? t({ es: 'En declive', en: 'Declining' }) : t({ es: 'Estable', en: 'Stable' })}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Related feedback */}
                {residentFeedback.length > 0 && (
                    <div>
                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Comentarios recientes de residentes', en: 'Recent Resident Comments' })}</p>
                        <div className="space-y-2">
                            {residentFeedback.slice(0, 4).map((fb, i) => (
                                <div key={i} className={`p-3 rounded-xl border ${fb.sentiment === 'positive' ? 'bg-emerald-500/10 border-emerald-500/20' : fb.sentiment === 'negative' ? 'bg-red-500/10 border-red-500/20' : 'bg-white/40 border-white/60'}`}>
                                    <div className="flex items-center gap-2 mb-1">
                                        {fb.sentiment === 'positive' && <ThumbsUp className="w-3 h-3 text-emerald-500" />}
                                        {fb.sentiment === 'negative' && <ThumbsDown className="w-3 h-3 text-red-500" />}
                                        {fb.sentiment === 'neutral' && <MinusIcon className="w-3 h-3 text-gray-400" />}
                                        <span className="text-xs font-semibold text-brand-dark">{fb.resident}</span>
                                        <span className="text-[10px] text-brand-muted">{fb.date}</span>
                                    </div>
                                    <p className="text-xs text-brand-dark pl-5">"{t(fb.comment)}"</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
function ProfileField({ icon: Icon, label, value, valueColor }) {
    return (
        <div className="glass-panel flex items-start gap-2.5 p-3">
            <Icon className="w-4 h-4 text-brand-muted flex-shrink-0 mt-0.5" />
            <div className="min-w-0">
                <p className="text-[10px] text-brand-muted uppercase tracking-wider">{label}</p>
                <p className={'text-xs font-medium mt-0.5 ' + (valueColor || 'text-brand-dark')}>{value}</p>
            </div>
        </div>
    )
}

function ProfileEditModal({ profile, onClose, onSave }) {
    const { t } = useLanguage()
    const [form, setForm] = useState({ ...profile })
    const update = (key, val) => setForm(prev => ({ ...prev, [key]: val }))
    const fields = [
        { key: 'name', label: { es: 'Nombre completo', en: 'Full Name' }, type: 'text' }, { key: 'title', label: { es: 'Puesto / rol', en: 'Title / Role' }, type: 'text' },
        { key: 'license', label: { es: 'Número de licencia', en: 'License Number' }, type: 'text' }, { key: 'specialization', label: { es: 'Especialización', en: 'Specialization' }, type: 'text' },
        { key: 'email', label: { es: 'Correo', en: 'Email' }, type: 'email' }, { key: 'phone', label: { es: 'Teléfono', en: 'Phone' }, type: 'tel' },
        { key: 'office', label: { es: 'Ubicación de oficina', en: 'Office Location' }, type: 'text' }, { key: 'institution', label: { es: 'Institución', en: 'Institution' }, type: 'text' },
        { key: 'education', label: { es: 'Formación', en: 'Education' }, type: 'text' }, { key: 'certifications', label: { es: 'Certificaciones', en: 'Certifications' }, type: 'text' },
        { key: 'shiftStart', label: { es: 'Inicio de turno', en: 'Shift Start' }, type: 'time' }, { key: 'shiftEnd', label: { es: 'Fin de turno', en: 'Shift End' }, type: 'time' },
    ]
    return (
        <div>
            <div className="px-6 py-4 border-b hairline flex items-center justify-between bg-white/40">
                <div className="flex items-center gap-3">
                    <Pencil className="w-5 h-5 text-brand-accent" />
                    <div><h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Editar perfil', en: 'Edit Profile' })}</h3><p className="text-[11px] text-brand-muted">{t({ es: 'Actualiza tu información personal y profesional', en: 'Update your personal and professional information' })}</p></div>
                </div>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {fields.map(f => (
                        <div key={f.key}>
                            <label className="block text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t(f.label)}</label>
                            <input type={f.type} value={form[f.key] || ''} onChange={e => update(f.key, e.target.value)} className="w-full px-3 py-2 text-sm glass-input focus:outline-none text-brand-dark" />
                        </div>
                    ))}
                </div>
                <div>
                    <label className="block text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Biografía', en: 'Bio' })}</label>
                    <textarea rows={3} value={form.bio || ''} onChange={e => update('bio', e.target.value)} className="w-full px-3 py-2 text-sm glass-input focus:outline-none resize-none text-brand-dark" />
                </div>
            </div>
            <div className="px-6 py-4 border-t hairline flex justify-end gap-2">
                <button onClick={onClose} className="px-4 py-2 text-sm font-medium glass-btn text-brand-dark">{t({ es: 'Cancelar', en: 'Cancel' })}</button>
                <button onClick={() => onSave(form)} className="flex items-center gap-2 px-5 py-2 bg-brand-primary text-white text-sm font-semibold rounded-xl hover:bg-brand-primary-dark transition-colors shadow-lg shadow-brand-primary/25"><Save className="w-4 h-4" /> {t({ es: 'Guardar cambios', en: 'Save Changes' })}</button>
            </div>
        </div>
    )
}