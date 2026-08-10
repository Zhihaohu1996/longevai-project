import { useState } from 'react'
import DashboardShell from '../components/DashboardShell'
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
    LineChart, Line, Cell, ReferenceLine
} from 'recharts'
import {
    ClipboardList, ShieldCheck, BarChart3, MessageSquare, Scale, ShoppingCart,
    ChevronDown, UserCheck, Circle, CheckCircle2, AlertTriangle, Clock,
    X, ChevronRight, FileText, Send, Plus, Activity, TrendingUp, TrendingDown,
    Apple, Beef, Wheat, Droplets, Flame, Info, AlertCircle, Leaf,
    ThumbsUp, ThumbsDown, MessageCircle, Utensils, Coffee, Sun, Moon, Cookie,
    CalendarDays, UserCircle, Briefcase, Users, GraduationCap, Mail, Phone,
    Building2, Globe, Pencil, Save
} from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { flags } from '../lib/config'
import MenuMatrixPanel from '../components/MenuMatrixPanel'
import ShoppingListPanel from '../components/ShoppingListPanel'
import { useAlertNotifications } from '../data/notifications'
import CapturePanel from '../components/forms/CapturePanel'
import { F02 } from '../forms/f02-nutricion'

/* ================================================================
   PER-RESIDENT DATA
   ================================================================ */

const RESIDENTS_LIST = [
    { id: 1, name: 'Elena Rodriguez', room: '101', age: 78, week: 12, conditions: ['Hipertensión', 'Diabetes T2'], dietType: { es: 'Control glucémico', en: 'Glucose-controlled' }, caloricTarget: 1650, referredBy: 'Dr. Gomez' },
    { id: 2, name: 'Carlos Mendez', room: '102', age: 82, week: 8, conditions: ['Osteoartritis', 'Lactose intolerance'], dietType: { es: 'Antiinflamatoria / sin lactosa', en: 'Anti-inflammatory / lactose-free' }, caloricTarget: 1800, referredBy: 'Dr. Gomez' },
    { id: 3, name: 'María Silva', room: '103', age: 85, week: 15, conditions: ['Depresión', 'Dolor crónico', 'Appetite loss'], dietType: { es: 'Hipercalórica fortificada', en: 'High-calorie fortified' }, caloricTarget: 1500, referredBy: 'Dr. Torres' },
    { id: 4, name: 'Roberto Díaz', room: '106', age: 77, week: 3, conditions: ['Hipertensión', 'Obesidad'], dietType: { es: 'Mediterránea / restricción calórica', en: 'Mediterranean / calorie-restricted' }, caloricTarget: 1800, referredBy: 'Dr. Gomez' },
]

const RESIDENT_DATA = {
    1: {
        menuMatrix: [
            { day: { es: 'Lunes', en: 'Monday' }, breakfast: { meal: { es: 'Avena con frutos rojos', en: 'Oatmeal with red berries' }, status: 'validated', calories: 320, protein: 12, carbs: 48, fat: 8, fiber: 6, tags: ['Bajo IG', 'Apto para diabetes'], notes: { es: 'Avena cortada, sin azúcar añadida. Arándanos y fresas frescas.', en: 'Steel-cut oats, no added sugar. Fresh blueberries and strawberries.' } }, lunch: { meal: { es: 'Ensalada de pollo a la parrilla', en: 'Grilled chicken salad' }, status: 'validated', calories: 420, protein: 35, carbs: 18, fat: 22, fiber: 5, tags: ['Alto en proteína', 'Bajo en carbohidratos'], notes: { es: 'Mezcla de verdes, jitomate cherry, pepino. Aderezo de aceite de oliva.', en: 'Mixed greens, cherry tomatoes, cucumber. Olive oil dressing.' } }, dinner: { meal: { es: 'Salmón al horno con quinoa', en: 'Baked salmon with quinoa' }, status: 'validated', calories: 480, protein: 38, carbs: 32, fat: 20, fiber: 4, tags: ['Omega-3', 'Cardio-saludable'], notes: { es: 'Filete de salmón salvaje. Quinoa con limón y hierbas. Brócoli al vapor.', en: 'Wild salmon fillet. Lemon herb quinoa. Steamed broccoli.' } }, snacks: { meal: { es: 'Rebanadas de manzana + almendras', en: 'Apple slices + almonds' }, status: 'validated', calories: 180, protein: 5, carbs: 22, fat: 9, fiber: 4, tags: ['Bajo IG'], notes: { es: '1 manzana mediana, 10 almendras.', en: '1 medium apple, 10 almonds.' } } },
            { day: { es: 'Martes', en: 'Tuesday' }, breakfast: { meal: { es: 'Pan integral tostado + huevo', en: 'Whole grain toast + eggs' }, status: 'validated', calories: 350, protein: 18, carbs: 30, fat: 16, fiber: 4, tags: ['Alto en proteína'], notes: { es: '2 huevos revueltos, pan integral tostado. Sin mantequilla.', en: '2 scrambled eggs, whole wheat toast. No butter.' } }, lunch: { meal: { es: 'Sopa de lentejas + pan', en: 'Lentil soup + bread' }, status: 'validated', calories: 380, protein: 18, carbs: 52, fat: 8, fiber: 12, tags: ['Alto en fibra', 'Bajo IG'], notes: { es: 'Sopa de lentejas rojas con comino. Bolillo integral.', en: 'Red lentil soup with cumin. Whole grain roll.' } }, dinner: { meal: { es: 'Albóndigas de pavo + verduras', en: 'Turkey meatballs + vegetables' }, status: 'pending', calories: 440, protein: 32, carbs: 28, fat: 22, fiber: 6, tags: ['Alto en proteína'], notes: { es: 'Pavo magro. Salsa de jitomate. Calabaza y pimientos asados.', en: 'Lean turkey. Tomato sauce. Roasted zucchini and peppers.' } }, snacks: { meal: { es: 'Yogur griego + nueces', en: 'Greek yogurt + walnuts' }, status: 'validated', calories: 200, protein: 14, carbs: 12, fat: 12, fiber: 1, tags: ['Probiotic', 'Bajo IG'], notes: { es: 'Yogur griego natural sin azúcar. 5 mitades de nuez.', en: 'Plain unsweetened Greek yogurt. 5 walnut halves.' } } },
            { day: { es: 'Miércoles', en: 'Wednesday' }, breakfast: { meal: { es: 'Omelette de verduras', en: 'Vegetable omelet' }, status: 'validated', calories: 310, protein: 22, carbs: 8, fat: 20, fiber: 3, tags: ['Bajo en carbohidratos', 'Keto-friendly'], notes: { es: 'Omelette de 3 huevos con espinaca, champiñones y jitomate.', en: '3-egg omelet with spinach, mushrooms, tomato.' } }, lunch: { meal: { es: 'Salteado de pollo y verduras', en: 'Chicken & vegetable stir-fry' }, status: 'validated', calories: 400, protein: 30, carbs: 35, fat: 14, fiber: 5, tags: ['Balanced'], notes: { es: 'Arroz integral. Salsa de soya ligera. Verduras mixtas.', en: 'Brown rice. Light soy sauce. Mixed vegetables.' } }, dinner: { meal: { es: 'Pescado blanco con camote', en: 'White fish with sweet potato' }, status: 'validated', calories: 420, protein: 34, carbs: 38, fat: 12, fiber: 5, tags: ['Bajo en grasa', 'Cardio-saludable'], notes: { es: 'Tilapia. Camote asado. Ejotes.', en: 'Tilapia. Roasted sweet potato. Green beans.' } }, snacks: { meal: { es: 'Apio + hummus', en: 'Celery + hummus' }, status: 'validated', calories: 150, protein: 5, carbs: 14, fat: 8, fiber: 4, tags: ['Bajo IG', 'Apto para diabetes'], notes: { es: 'Bastones de apio con 3 cucharadas de hummus.', en: 'Celery sticks with 3 tbsp hummus.' } } },
            { day: { es: 'Jueves', en: 'Thursday' }, breakfast: { meal: { es: 'Pudín de semillas de chía', en: 'Chia seed pudding' }, status: 'validated', calories: 280, protein: 10, carbs: 32, fat: 14, fiber: 10, tags: ['Alto en fibra', 'Omega-3'], notes: { es: 'Semillas de chía en leche de almendra. Con frutos rojos encima.', en: 'Chia seeds in almond milk. Topped with berries.' } }, lunch: { meal: { es: 'Wrap de atún + ensalada', en: 'Tuna wrap + side salad' }, status: 'validated', calories: 410, protein: 28, carbs: 38, fat: 16, fiber: 4, tags: ['Alto en proteína'], notes: { es: 'Tortilla integral. Atún con mayonesa ligera. Ensalada verde de guarnición.', en: 'Whole wheat wrap. Tuna with light mayo. Side greens.' } }, dinner: { meal: { es: 'Guisado de res con tubérculos', en: 'Beef stew with root vegetables' }, status: 'validated', calories: 460, protein: 30, carbs: 40, fat: 18, fiber: 6, tags: ['Rico en hierro', 'Comfort food'], notes: { es: 'Trozos de res magra. Zanahoria, papa, apio. Caldo bajo en sodio.', en: 'Lean beef chunks. Carrots, potatoes, celery. Low sodium broth.' } }, snacks: { meal: { es: 'Frutos rojos mixtos', en: 'Mixed berries' }, status: 'validated', calories: 120, protein: 2, carbs: 28, fat: 1, fiber: 6, tags: ['Antioxidant', 'Bajo IG'], notes: { es: 'Arándanos, frambuesas, fresas.', en: 'Blueberries, raspberries, strawberries.' } } },
            { day: { es: 'Viernes', en: 'Friday' }, breakfast: { meal: { es: 'Bowl de smoothie', en: 'Smoothie bowl' }, status: 'validated', calories: 330, protein: 14, carbs: 48, fat: 10, fiber: 7, tags: ['Antioxidant'], notes: { es: 'Plátano, espinaca, proteína en polvo, leche de almendra. Granola encima.', en: 'Banana, spinach, protein powder, almond milk. Granola topping.' } }, lunch: { meal: { es: 'Bowl mediterráneo de granos', en: 'Mediterranean grain bowl' }, status: 'validated', calories: 430, protein: 16, carbs: 52, fat: 18, fiber: 8, tags: ['Mediterráneo', 'Cardio-saludable'], notes: { es: 'Farro, garbanzos, verduras asadas, queso feta, aderezo de limón.', en: 'Farro, chickpeas, roasted vegetables, feta, lemon dressing.' } }, dinner: { meal: { es: 'Lomo de cerdo con costra de hierbas', en: 'Herb-crusted pork tenderloin' }, status: 'validated', calories: 450, protein: 36, carbs: 30, fat: 20, fiber: 4, tags: ['Alto en proteína'], notes: { es: 'Cerdo magro. Puré de coliflor. Espárragos al vapor.', en: 'Lean pork. Mashed cauliflower. Steamed asparagus.' } }, snacks: { meal: { es: 'Queso cottage + pera', en: 'Cottage cheese + pear' }, status: 'validated', calories: 170, protein: 12, carbs: 20, fat: 4, fiber: 3, tags: ['Alto en proteína', 'Bajo IG'], notes: { es: 'Queso cottage bajo en grasa. 1 pera pequeña.', en: 'Low-fat cottage cheese. 1 small pear.' } } },
        ],
        restrictions: [
            { id: 1, allergen: { es: 'Azúcares añadidos', en: 'Added sugars' }, severity: 'high', items: ['Desserts', 'Sweetened beverages', 'Flavored yogurt'], status: 'active', notes: { es: 'Diabetes tipo 2: se requiere control glucémico estricto. Solo se permiten azúcares naturales de la fruta. Estevia permitida como endulzante.', en: 'Diabetes T2 -- strict glucose control required. Only natural sugars from fruit allowed. Stevia permitted as sweetener.' }, lastReviewed: 'Apr 3, 2026' },
            { id: 2, allergen: { es: 'Carbohidratos de alto IG', en: 'High-GI carbohydrates' }, severity: 'moderate', items: ['White bread', 'White rice', 'Instant oatmeal'], status: 'active', notes: { es: 'Sustituir por alternativas integrales. Vigilar glucosa posprandial. HbA1c actual: 6.8%.', en: 'Replace with whole grain alternatives. Monitor post-meal glucose. Current HbA1c: 6.8%.' }, lastReviewed: 'Apr 3, 2026' },
        ],
        mealAdherence: [
            { week: 'W1-2', breakfast: 85, lunch: 90, dinner: 88, snacks: 92, overall: 89 },
            { week: 'W3-4', breakfast: 88, lunch: 92, dinner: 90, snacks: 95, overall: 91 },
            { week: 'W5-6', breakfast: 90, lunch: 88, dinner: 92, snacks: 90, overall: 90 },
            { week: 'W7-8', breakfast: 92, lunch: 90, dinner: 88, snacks: 92, overall: 90 },
            { week: 'W9-10', breakfast: 90, lunch: 92, dinner: 90, snacks: 95, overall: 92 },
            { week: 'W11-12', breakfast: 92, lunch: 94, dinner: 90, snacks: 95, overall: 93 },
        ],
        feedback: [
            { id: 1, date: 'Apr 6, 2026', meal: { es: 'Almuerzo', en: 'Lunch' }, dish: { es: 'Ensalada de pollo a la parrilla', en: 'Grilled chicken salad' }, type: 'positive', feedback: { es: 'Elena dijo que es su almuerzo favorito. Lo pidió dos veces por semana.', en: 'Elena said this is her favorite lunch. Requested it twice weekly.' }, reporter: { es: 'Enf. García', en: 'Nurse Garcia' }, response: { es: 'Agregado a la rotación los lunes y jueves.', en: 'Added to rotation on Mon and Thu.' } },
            { id: 2, date: 'Apr 5, 2026', meal: { es: 'Cena', en: 'Dinner' }, dish: { es: 'Salmón al horno con quinoa', en: 'Baked salmon with quinoa' }, type: 'positive', feedback: { es: 'Terminó todo el plato. Disfrutó el sazón de limón y hierbas.', en: 'Finished entire plate. Enjoyed the lemon herb seasoning.' }, reporter: { es: 'Personal de cocina', en: 'Kitchen staff' }, response: null },
            { id: 3, date: 'Apr 4, 2026', meal: { es: 'Desayuno', en: 'Breakfast' }, dish: { es: 'Bowl de smoothie', en: 'Smoothie bowl' }, type: 'request', feedback: { es: 'Preguntó si podemos agregar canela a la avena otros días. Dice que ayuda con el sabor sin azúcar.', en: 'Asked if we can add cinnamon to the oatmeal on other days. Says it helps with taste without sugar.' }, reporter: 'Elena', response: { es: 'Aprobado. Canela añadida a la receta de avena. También beneficia el control glucémico.', en: 'Approved. Cinnamon added to oatmeal recipe. Also beneficial for glucose control.' } },
            { id: 4, date: 'Apr 2, 2026', meal: { es: 'Colación', en: 'Snacks' }, dish: { es: 'Rebanadas de manzana + almendras', en: 'Apple slices + almonds' }, type: 'positive', feedback: { es: 'Reporta que esta colación la mantiene satisfecha hasta la cena. Sin picos de glucosa.', en: 'Reports this snack keeps her satisfied until dinner. No blood sugar spikes.' }, reporter: { es: 'Enf. Martínez', en: 'Nurse Martinez' }, response: null },
            { id: 5, date: 'Mar 30, 2026', meal: { es: 'Cena', en: 'Dinner' }, dish: { es: 'Pasta primavera', en: 'Pasta primavera' }, type: 'negative', feedback: { es: 'Encontró la textura de la pasta integral demasiado pesada. Dejó 40% en el plato.', en: 'Found the whole wheat pasta texture too heavy. Left 40% on plate.' }, reporter: { es: 'Personal de cocina', en: 'Kitchen staff' }, response: { es: 'Se cambió a pasta de arroz integral, de textura más suave. Se vigilará la aceptación.', en: 'Switched to brown rice pasta which has softer texture. Will monitor acceptance.' } },
        ],
        evolution: [
            { period: 'Intake', weight: 64.5, bmi: 24.1, appetite: 7, calories: 1580, protein: 58, date: 'Dec 18, 2025', notes: { es: 'Evaluación basal. Ingesta de proteína ligeramente baja. Apetito moderado. Glucosa en ayuno: 142 mg/dL.', en: 'Baseline assessment. Slightly underweight protein intake. Appetite moderate. Blood glucose fasting: 142 mg/dL.' } },
            { period: 'M1', weight: 64.2, bmi: 24.0, appetite: 7, calories: 1600, protein: 62, date: 'Jan 18, 2026', notes: { es: 'Peso estable. Ingesta de proteína mejorada con asesoría nutricional. Glucosa en ayuno: 132 mg/dL. HbA1c: 7.1%.', en: 'Weight stable. Protein intake improved with dietary counseling. Glucose fasting: 132 mg/dL. HbA1c: 7.1%.' } },
            { period: 'M2', weight: 64.0, bmi: 23.9, appetite: 8, calories: 1630, protein: 68, date: 'Feb 18, 2026', notes: { es: 'Apetito mejorando. Adherencia a comidas en aumento. Control glucémico mejorando. Ayuno: 125 mg/dL.', en: 'Appetite improving. Meal adherence increasing. Glucose control improving. Fasting: 125 mg/dL.' } },
            { period: 'M3', weight: 64.1, bmi: 24.0, appetite: 8, calories: 1640, protein: 72, date: 'Mar 18, 2026', notes: { es: 'Excelente cumplimiento. Peso muy estable. Objetivo de proteína casi alcanzado. HbA1c: 6.8%. Glucosa en ayuno: 118 mg/dL.', en: 'Excellent compliance. Weight very stable. Protein target nearly met. HbA1c: 6.8%. Fasting glucose: 118 mg/dL.' } },
            { period: 'M4', weight: 64.2, bmi: 24.1, appetite: 9, calories: 1650, protein: 75, date: 'Apr 5, 2026', notes: { es: 'Sus mejores métricas hasta ahora. Puntaje de apetito 9/10. Objetivo de proteína alcanzado. Glucosa bien controlada. Las modificaciones dietéticas funcionan excelentemente.', en: 'Best metrics yet. Appetite score 9/10. Protein target met. Glucose well-controlled. Diet modifications working excellently.' } },
        ],
    },
    2: {
        menuMatrix: [
            { day: { es: 'Lunes', en: 'Monday' }, breakfast: { meal: { es: 'Avena con leche + plátano', en: 'Oat porridge with milk + banana' }, status: 'validated', calories: 340, protein: 10, carbs: 55, fat: 8, fiber: 6, tags: ['Sin lactosa', 'Antiinflamatorio'], notes: { es: 'Base de leche de avena. Con plátano y canela encima.', en: 'Oat milk base. Banana and cinnamon topping.' } }, lunch: { meal: { es: 'Tacos de pescado a la parrilla (maíz)', en: 'Grilled fish tacos (corn)' }, status: 'validated', calories: 430, protein: 30, carbs: 40, fat: 16, fiber: 5, tags: ['Sin lactosa', 'Omega-3'], notes: { es: 'Pescado bacalao. Tortillas de maíz. Aguacate, ensalada de col.', en: 'Cod fish. Corn tortillas. Avocado, cabbage slaw.' } }, dinner: { meal: { es: 'Curry de pollo con arroz', en: 'Chicken curry with rice' }, status: 'validated', calories: 460, protein: 32, carbs: 48, fat: 14, fiber: 4, tags: ['Sin lactosa', 'Antiinflamatorio'], notes: { es: 'Curry con leche de coco. Cúrcuma, jengibre. Arroz integral.', en: 'Coconut milk curry. Turmeric, ginger. Brown rice.' } }, snacks: { meal: { es: 'Mezcla de frutos secos + naranja', en: 'Trail mix + orange' }, status: 'validated', calories: 200, protein: 6, carbs: 30, fat: 8, fiber: 4, tags: ['Sin lactosa'], notes: { es: 'Mezcla de fruta seca y frutos secos (sin lácteos). 1 naranja.', en: 'Dried fruit and nut mix (no dairy). 1 orange.' } } },
            { day: { es: 'Martes', en: 'Tuesday' }, breakfast: { meal: { es: 'Pan tostado + aguacate + huevo', en: 'Toast + avocado + egg' }, status: 'validated', calories: 380, protein: 16, carbs: 32, fat: 22, fiber: 8, tags: ['Sin lactosa', 'Antiinflamatorio'], notes: { es: 'Pan de masa madre tostado. Medio aguacate. Huevo poché.', en: 'Sourdough toast. Half avocado. Poached egg.' } }, lunch: { meal: { es: 'Pasta a la carbonara', en: 'Pasta Carbonara' }, status: 'conflict', calories: 520, protein: 22, carbs: 58, fat: 22, fiber: 3, tags: [], notes: { es: 'CONFLICTO: Contiene parmesano y crema. Requiere sustitución sin lactosa.', en: 'CONFLICT: Contains parmesan and cream. Needs lactose-free substitution.' }, conflictDetail: { es: 'La receta tradicional contiene crema espesa y queso parmesano. Carlos es intolerante a la lactosa. Debe sustituirse con crema sin lactosa y levadura nutricional o parmesano añejo (muy baja lactosa).', en: 'Traditional recipe contains heavy cream and parmesan cheese. Carlos is lactose intolerant. Must substitute with lactose-free cream and nutritional yeast or aged parmesan (very low lactose).' } }, dinner: { meal: { es: 'Pollo asado con hierbas + papas', en: 'Herb-roasted chicken + potatoes' }, status: 'validated', calories: 450, protein: 34, carbs: 38, fat: 16, fiber: 4, tags: ['Sin lactosa'], notes: { es: 'Muslo de pollo asado. Papas con hierbas y aceite de oliva (sin mantequilla).', en: 'Roasted chicken thigh. Herb potatoes with olive oil (no butter).' } }, snacks: { meal: { es: 'Tortitas de arroz + crema de almendra', en: 'Rice cakes + almond butter' }, status: 'validated', calories: 180, protein: 6, carbs: 22, fat: 10, fiber: 2, tags: ['Sin lactosa'], notes: { es: '2 tortitas de arroz con 1 cucharada de crema de almendra.', en: '2 rice cakes with 1 tbsp almond butter.' } } },
            { day: { es: 'Miércoles', en: 'Wednesday' }, breakfast: { meal: { es: 'Smoothie de fruta (yogur de coco)', en: 'Fruit smoothie (coconut yogurt)' }, status: 'validated', calories: 300, protein: 8, carbs: 45, fat: 10, fiber: 4, tags: ['Sin lactosa', 'Probiotic'], notes: { es: 'Yogur de coco, plátano, mango, espinaca.', en: 'Coconut yogurt, banana, mango, spinach.' } }, lunch: { meal: { es: 'Sopa minestrone + pan crujiente', en: 'Minestrone soup + crusty bread' }, status: 'validated', calories: 390, protein: 14, carbs: 55, fat: 12, fiber: 10, tags: ['Sin lactosa', 'Antiinflamatorio'], notes: { es: 'Sopa de frijol y verduras. Sin queso encima. Pan de masa madre.', en: 'Bean and vegetable soup. No cheese garnish. Sourdough bread.' } }, dinner: { meal: { es: 'Salmón teriyaki + verduras salteadas', en: 'Salmon teriyaki + stir-fry veg' }, status: 'validated', calories: 440, protein: 36, carbs: 32, fat: 18, fiber: 5, tags: ['Sin lactosa', 'Omega-3', 'Antiinflamatorio'], notes: { es: 'Salmón salvaje. Teriyaki ligero. Verduras salteadas mixtas.', en: 'Wild salmon. Light teriyaki. Mixed stir-fry vegetables.' } }, snacks: { meal: { es: 'Chocolate amargo + plátano', en: 'Dark chocolate + banana' }, status: 'validated', calories: 190, protein: 3, carbs: 32, fat: 8, fiber: 3, tags: ['Sin lactosa'], notes: { es: '2 cuadros de chocolate amargo 85%. 1 plátano.', en: '2 squares 85% dark chocolate. 1 banana.' } } },
            { day: { es: 'Jueves', en: 'Thursday' }, breakfast: { meal: { es: 'Tofu revuelto + champiñones', en: 'Scrambled tofu + mushrooms' }, status: 'validated', calories: 320, protein: 20, carbs: 18, fat: 18, fiber: 4, tags: ['Sin lactosa', 'Antiinflamatorio', 'Plant-based'], notes: { es: 'Tofu revuelto con cúrcuma. Champiñones y espinaca salteados.', en: 'Tofu scramble with turmeric. Sauteed mushrooms and spinach.' } }, lunch: { meal: { es: 'Wrap de pollo y aguacate', en: 'Chicken & avocado wrap' }, status: 'validated', calories: 420, protein: 28, carbs: 38, fat: 18, fiber: 6, tags: ['Sin lactosa'], notes: { es: 'Tortilla integral. Pollo a la parrilla, aguacate, lechuga, jitomate.', en: 'Whole wheat wrap. Grilled chicken, avocado, lettuce, tomato.' } }, dinner: { meal: { es: 'Salteado de res + fideos', en: 'Beef stir-fry + noodles' }, status: 'validated', calories: 470, protein: 30, carbs: 50, fat: 16, fiber: 4, tags: ['Sin lactosa', 'Rico en hierro'], notes: { es: 'Tiras de res magra. Fideos de arroz. Verduras. Salsa de soya y jengibre.', en: 'Lean beef strips. Rice noodles. Vegetables. Soy-ginger sauce.' } }, snacks: { meal: { es: 'Yogur de coco + frutos rojos', en: 'Coconut yogurt + berries' }, status: 'validated', calories: 170, protein: 4, carbs: 28, fat: 6, fiber: 3, tags: ['Sin lactosa', 'Probiotic'], notes: { es: 'Yogur de coco natural. Frutos rojos mixtos.', en: 'Plain coconut yogurt. Mixed berries.' } } },
            { day: { es: 'Viernes', en: 'Friday' }, breakfast: { meal: { es: 'Hot cakes de trigo sarraceno + maple', en: 'Buckwheat pancakes + maple' }, status: 'validated', calories: 360, protein: 10, carbs: 58, fat: 10, fiber: 4, tags: ['Sin lactosa'], notes: { es: 'Hot cakes de harina de trigo sarraceno (sin leche). Miel de maple natural.', en: 'Buckwheat flour pancakes (no milk). Real maple syrup.' } }, lunch: { meal: { es: 'Bowl de camarón y quinoa', en: 'Shrimp & quinoa bowl' }, status: 'validated', calories: 410, protein: 30, carbs: 42, fat: 14, fiber: 6, tags: ['Sin lactosa', 'Antiinflamatorio'], notes: { es: 'Camarón a la parrilla. Quinoa. Verduras asadas. Aderezo de tahini y limón.', en: 'Grilled shrimp. Quinoa. Roasted vegetables. Lemon tahini dressing.' } }, dinner: { meal: { es: 'Chuletas de cordero + verduras asadas', en: 'Lamb chops + roasted vegetables' }, status: 'validated', calories: 480, protein: 36, carbs: 28, fat: 24, fiber: 5, tags: ['Sin lactosa', 'Rico en hierro'], notes: { es: 'Cordero con costra de hierbas. Tubérculos asados. Aceite de oliva.', en: 'Herb-crusted lamb. Roasted root vegetables. Olive oil.' } }, snacks: { meal: { es: 'Manzana + semillas de girasol', en: 'Apple + sunflower seeds' }, status: 'validated', calories: 180, protein: 5, carbs: 28, fat: 8, fiber: 5, tags: ['Sin lactosa'], notes: { es: '1 manzana. 2 cucharadas de semillas de girasol.', en: '1 apple. 2 tbsp sunflower seeds.' } } },
        ],
        restrictions: [
            { id: 1, allergen: { es: 'Lácteos / lactosa', en: 'Dairy / Lactose' }, severity: 'critical', items: ['Milk', 'Cheese', 'Cream', 'Butter', 'Ice cream', 'Whey protein'], status: 'active', notes: { es: 'Intolerancia a la lactosa diagnosticada. Síntomas gastrointestinales dentro de los 30 min de ingerir lácteos. Usar leche de avena, yogur de coco y alternativas sin lactosa. Puede tolerar quesos añejos duros en cantidades muy pequeñas.', en: 'Diagnosed lactose intolerance. GI symptoms within 30 min of dairy ingestion. Use oat milk, coconut yogurt, lactose-free alternatives. Aged hard cheeses in very small amounts may be tolerated.' }, lastReviewed: 'Apr 2, 2026' },
            { id: 2, allergen: { es: 'Alimentos altos en sodio', en: 'High-sodium foods' }, severity: 'moderate', items: ['Canned soups', 'Processed meats', 'Soy sauce (regular)'], status: 'active', notes: { es: 'Manejo de artritis: reducir desencadenantes inflamatorios. Usar salsa de soya baja en sodio e ingredientes frescos cuando sea posible. Objetivo diario de sodio: <1500 mg.', en: 'Arthritis management -- reduce inflammatory triggers. Use low-sodium soy sauce, fresh ingredients where possible. Daily sodium target: <1500mg.' }, lastReviewed: 'Apr 2, 2026' },
        ],
        mealAdherence: [
            { week: 'W1-2', breakfast: 80, lunch: 72, dinner: 78, snacks: 82, overall: 78 },
            { week: 'W3-4', breakfast: 82, lunch: 75, dinner: 80, snacks: 85, overall: 80 },
            { week: 'W5-6', breakfast: 85, lunch: 78, dinner: 82, snacks: 88, overall: 83 },
            { week: 'W7-8', breakfast: 85, lunch: 82, dinner: 85, snacks: 88, overall: 85 },
        ],
        feedback: [
            { id: 1, date: 'Apr 5, 2026', meal: { es: 'Almuerzo', en: 'Lunch' }, dish: { es: 'Pasta a la carbonara', en: 'Pasta Carbonara' }, type: 'negative', feedback: { es: 'Molestia estomacal después de comer. Sospecha lácteos en la salsa carbonara a pesar de que le dijeron que estaba modificada.', en: 'Stomach discomfort after eating. Suspects dairy in the carbonara sauce despite being told it was modified.' }, reporter: 'Carlos', response: { es: 'URGENTE: La cocina confirmó que se usó crema normal por error. Protocolo de sustitución reforzado con el personal de cocina. Se ofreció una disculpa.', en: 'URGENT: Kitchen confirmed regular cream was used by mistake. Substitution protocol reinforced with kitchen staff. Apology delivered.' } },
            { id: 2, date: 'Apr 4, 2026', meal: { es: 'Cena', en: 'Dinner' }, dish: { es: 'Salmón teriyaki', en: 'Salmon teriyaki' }, type: 'positive', feedback: { es: 'Disfrutó mucho la salsa teriyaki. Dijo que es una de las mejores cenas que ha tenido aquí.', en: 'Really enjoyed the teriyaki sauce. Said it is one of the best dinners he has had here.' }, reporter: { es: 'Enf. García', en: 'Nurse Garcia' }, response: null },
            { id: 3, date: 'Apr 3, 2026', meal: { es: 'Desayuno', en: 'Breakfast' }, dish: { es: 'Tofu revuelto', en: 'Scrambled tofu' }, type: 'neutral', feedback: { es: 'Comió cerca del 70%. Dijo que la textura está bien pero extraña los huevos revueltos. Preguntó si los huevos son sin lactosa.', en: 'Ate about 70% of it. Said the texture is OK but he misses scrambled eggs. Asked if eggs are lactose-free.' }, reporter: { es: 'Personal de cocina', en: 'Kitchen staff' }, response: { es: 'Los huevos son naturalmente sin lactosa. Se cambia el desayuno del jueves a huevos revueltos reales con verduras. La opción de tofu sigue disponible.', en: 'Eggs are naturally lactose-free. Switching Thu breakfast to real scrambled eggs with vegetables. Tofu option remains available.' } },
            { id: 4, date: 'Apr 1, 2026', meal: { es: 'Colación', en: 'Snacks' }, dish: { es: 'Yogur de coco + frutos rojos', en: 'Coconut yogurt + berries' }, type: 'positive', feedback: { es: 'Le gusta la alternativa de yogur de coco. Lo prefiere sobre el yogur de soya que probó antes.', en: 'Likes the coconut yogurt alternative. Prefers it over soy yogurt tried previously.' }, reporter: 'Carlos', response: { es: 'Yogur de coco establecido como colación probiótica por defecto.', en: 'Coconut yogurt set as default probiotic snack option.' } },
        ],
        evolution: [
            { period: 'Intake', weight: 78.5, bmi: 25.2, appetite: 6, calories: 1680, protein: 60, date: 'Jan 8, 2026', notes: { es: 'Sobrepeso leve. Apetito moderado: el malestar gastrointestinal por intolerancia a la lactosa no controlada suprimía la ingesta. El dolor articular afectaba el disfrute de las comidas.', en: 'Mild overweight. Appetite moderate -- GI discomfort from unmanaged lactose intolerance was suppressing intake. Joint pain affecting meal enjoyment.' } },
            { period: 'M1', weight: 78.2, bmi: 25.1, appetite: 7, calories: 1750, protein: 65, date: 'Feb 8, 2026', notes: { es: 'Peso estable. Apetito mejoró tras eliminar la lactosa. Síntomas gastrointestinales resueltos. Iniciando modificaciones de dieta antiinflamatoria.', en: 'Weight stable. Appetite improved after lactose elimination. GI symptoms resolved. Starting anti-inflammatory diet modifications.' } },
            { period: 'M2', weight: 78.0, bmi: 25.0, appetite: 7, calories: 1780, protein: 68, date: 'Mar 8, 2026', notes: { es: 'Ligera pérdida de peso. Dieta antiinflamatoria bien aceptada. Reporta menos rigidez articular por las mañanas. Se inició suplementación con omega-3.', en: 'Slight weight loss. Anti-inflammatory diet well-accepted. Reports less joint stiffness in mornings. Omega-3 supplementation started.' } },
            { period: 'M3', weight: 77.8, bmi: 24.9, appetite: 8, calories: 1800, protein: 72, date: 'Apr 5, 2026', notes: { es: 'Buena trayectoria. Apetito mejorando de forma constante. Objetivo de proteína casi alcanzado. Marcadores antiinflamatorios mejorados según laboratorio. Un incidente con lácteos (error de cocina) causó un retroceso gastrointestinal.', en: 'Good trajectory. Appetite improving steadily. Protein target nearly met. Anti-inflammatory markers improved per lab work. One dairy incident (kitchen error) caused GI setback.' } },
        ],
    },
    3: {
        menuMatrix: [
            { day: { es: 'Lunes', en: 'Monday' }, breakfast: { meal: { es: 'Avena fortificada + crema', en: 'Fortified porridge + cream' }, status: 'pending', calories: 420, protein: 16, carbs: 52, fat: 18, fiber: 4, tags: ['Alto en calorías', 'Fortificado'], notes: { es: 'Avena reforzada en calorías con leche entera y crema. Con miel encima. PENDIENTE: María rechazó el desayuno 3 días la semana pasada.', en: 'Calorie-boosted porridge with full-fat milk and cream. Honey topping. PENDING: Maria refused breakfast 3 days last week.' } }, lunch: { meal: { es: 'Pay de pollo', en: 'Chicken pot pie' }, status: 'validated', calories: 520, protein: 24, carbs: 48, fat: 26, fiber: 4, tags: ['Alto en calorías', 'Comfort food'], notes: { es: 'Pay individual. Enfoque de comida reconfortante para fomentar la ingesta.', en: 'Single-serve pot pie. Comfort food approach to encourage intake.' } }, dinner: { meal: { es: 'Puré de papa + gravy + res', en: 'Mashed potato + gravy + beef' }, status: 'validated', calories: 480, protein: 28, carbs: 42, fat: 22, fiber: 3, tags: ['Alto en calorías', 'Easy to eat'], notes: { es: 'Se prefieren texturas suaves. Mantequilla extra en el puré para aportar calorías.', en: 'Soft textures preferred. Extra butter in mash for calories.' } }, snacks: { meal: { es: 'Malteada de suplemento nutricional', en: 'Nutritional supplement shake' }, status: 'validated', calories: 350, protein: 20, carbs: 40, fat: 12, fiber: 2, tags: ['Fortificado', 'Suplementación'], notes: { es: 'Ensure Plus o equivalente. Sabor chocolate preferido. Crítico para los objetivos calóricos.', en: 'Ensure Plus or equivalent. Chocolate flavor preferred. Critical for calorie goals.' } } },
            { day: { es: 'Martes', en: 'Tuesday' }, breakfast: { meal: { es: 'Pan francés + compota de fruta', en: 'French toast + fruit compote' }, status: 'pending', calories: 400, protein: 12, carbs: 55, fat: 16, fiber: 3, tags: ['Alto en calorías'], notes: { es: 'PENDIENTE: El patrón de rechazo al desayuno continúa. Enfermería lo ofrecerá a las 9:30 en vez de las 7:30, ya que María duerme hasta tarde.', en: 'PENDING: Breakfast refusal pattern continues. Nurse to offer at 9:30 AM instead of 7:30 AM as Maria sleeps late.' } }, lunch: { meal: { es: 'Crema de champiñones + pan', en: 'Cream of mushroom soup + bread' }, status: 'validated', calories: 380, protein: 12, carbs: 42, fat: 20, fiber: 4, tags: ['Easy to eat', 'Comfort food'], notes: { es: 'Sopa a base de crema para aportar calorías extra. Pan crujiente tibio.', en: 'Cream-based soup for extra calories. Warm crusty bread.' } }, dinner: { meal: { es: 'Pasta alfredo con pollo', en: 'Pasta alfredo with chicken' }, status: 'validated', calories: 540, protein: 28, carbs: 52, fat: 24, fiber: 3, tags: ['Alto en calorías', 'Comfort food'], notes: { es: 'Alfredo con crema entera. Pollo deshebrado para facilitar la ingesta.', en: 'Full cream alfredo. Shredded chicken for ease of eating.' } }, snacks: { meal: { es: 'Helado + galletas', en: 'Ice cream + cookies' }, status: 'validated', calories: 320, protein: 6, carbs: 45, fat: 14, fiber: 1, tags: ['Alto en calorías', 'Morale food'], notes: { es: 'Comida de placer/reconfortante para aumentar la ingesta y el ánimo. Helado de vainilla preferido.', en: 'Comfort/pleasure food to boost intake and mood. Vanilla ice cream preferred.' } } },
            { day: { es: 'Miércoles', en: 'Wednesday' }, breakfast: { meal: { es: 'Huevos revueltos + pan con queso', en: 'Scrambled eggs + cheese toast' }, status: 'validated', calories: 450, protein: 24, carbs: 30, fat: 26, fiber: 2, tags: ['Alto en proteína', 'Alto en calorías'], notes: { es: 'Queso extra para aportar calorías. Mantequilla en el pan. Es su desayuno mejor aceptado.', en: 'Extra cheese for calories. Butter on toast. This is her best-accepted breakfast.' } }, lunch: { meal: { es: 'Guisado de res (caldo extra)', en: 'Beef stew (extra broth)' }, status: 'validated', calories: 440, protein: 26, carbs: 38, fat: 20, fiber: 5, tags: ['Rico en hierro', 'Easy to eat'], notes: { es: 'Caldo extra para facilitar el consumo. Verduras suaves.', en: 'Extra broth for easier consumption. Soft vegetables.' } }, dinner: { meal: { es: 'Pastel del pastor', en: "Shepherd's pie" }, status: 'validated', calories: 500, protein: 24, carbs: 48, fat: 24, fiber: 4, tags: ['Alto en calorías', 'Comfort food'], notes: { es: 'Receta tradicional. Cubierta de puré de papa con mantequilla.', en: 'Traditional recipe. Buttery mashed potato topping.' } }, snacks: { meal: { es: 'Plátano + crema de cacahuate', en: 'Banana + peanut butter' }, status: 'validated', calories: 280, protein: 8, carbs: 35, fat: 14, fiber: 4, tags: ['Alto en calorías', 'Energy-dense'], notes: { es: '1 plátano con 2 cucharadas de crema de cacahuate. Buena aceptación.', en: '1 banana with 2 tbsp peanut butter. Good acceptance.' } } },
            { day: { es: 'Jueves', en: 'Thursday' }, breakfast: { meal: { es: 'Hot cakes + miel de maple', en: 'Pancakes + maple syrup' }, status: 'pending', calories: 440, protein: 10, carbs: 68, fat: 14, fiber: 2, tags: ['Alto en calorías'], notes: { es: 'PENDIENTE: Prueba de ajuste de horario del desayuno. Ofrecido a las 9:30.', en: 'PENDING: Breakfast time adjustment trial. Offered at 9:30 AM.' } }, lunch: { meal: { es: 'Sándwich de queso a la plancha + sopa de jitomate', en: 'Grilled cheese + tomato soup' }, status: 'validated', calories: 460, protein: 18, carbs: 42, fat: 26, fiber: 4, tags: ['Comfort food', 'Alto en calorías'], notes: { es: 'Sándwich con doble queso. Sopa cremosa de jitomate. Combinación bien aceptada.', en: 'Double cheese sandwich. Creamy tomato soup. Well-accepted combination.' } }, dinner: { meal: { es: 'Pescado con papas fritas', en: 'Fish & chips' }, status: 'validated', calories: 520, protein: 28, carbs: 50, fat: 24, fiber: 3, tags: ['Alto en calorías', 'Comfort food'], notes: { es: 'Bacalao capeado. Papas al horno. Salsa tártara. Chícharos.', en: 'Battered cod. Oven chips. Tartar sauce. Peas.' } }, snacks: { meal: { es: 'Chocolate caliente + galletas', en: 'Hot chocolate + biscuits' }, status: 'validated', calories: 300, protein: 8, carbs: 42, fat: 12, fiber: 1, tags: ['Alto en calorías', 'Morale food'], notes: { es: 'Chocolate caliente con leche entera. 3 galletas digestivas. Servido tibio a las 3 PM.', en: 'Full-fat milk hot chocolate. 3 digestive biscuits. Served warm at 3 PM.' } } },
            { day: { es: 'Viernes', en: 'Friday' }, breakfast: { meal: { es: 'Cuernito + mermelada + jugo', en: 'Croissant + jam + juice' }, status: 'pending', calories: 380, protein: 6, carbs: 52, fat: 18, fiber: 1, tags: ['Alto en calorías'], notes: { es: 'PENDIENTE: Asistencia al desayuno inconsistente. 4º desayuno pendiente esta semana.', en: 'PENDING: Breakfast attendance inconsistent. 4th pending breakfast this week.' } }, lunch: { meal: { es: 'Sopa de pollo con fideo + bolillo', en: 'Chicken noodle soup + roll' }, status: 'validated', calories: 360, protein: 20, carbs: 40, fat: 12, fiber: 3, tags: ['Easy to eat', 'Comfort food'], notes: { es: 'Sopa reconfortante clásica. Fácil de consumir incluso con poco apetito.', en: 'Classic comfort soup. Easy to consume even with low appetite.' } }, dinner: { meal: { es: 'Lasaña', en: 'Lasagna' }, status: 'validated', calories: 540, protein: 26, carbs: 48, fat: 28, fiber: 3, tags: ['Alto en calorías', 'Comfort food'], notes: { es: 'Lasaña de carne y bechamel. Alta densidad calórica.', en: 'Meat and bechamel lasagna. High calorie density.' } }, snacks: { meal: { es: 'Parfait de yogur + granola', en: 'Yogurt parfait + granola' }, status: 'validated', calories: 280, protein: 10, carbs: 38, fat: 10, fiber: 3, tags: ['Alto en calorías', 'Probiotic'], notes: { es: 'Yogur de vainilla entero. Granola. Hilo de miel.', en: 'Full-fat vanilla yogurt. Granola. Honey drizzle.' } } },
        ],
        restrictions: [
            { id: 1, allergen: { es: 'Ninguna identificada', en: 'None identified' }, severity: 'none', items: [], status: 'clear', notes: { es: 'No se identificaron alergias ni intolerancias alimentarias. La principal preocupación nutricional es la ingesta calórica insuficiente por pérdida de apetito relacionada con depresión. Ingesta actual promediando 55-65% de las comidas prescritas.', en: 'No food allergies or intolerances identified. Primary nutritional concern is insufficient caloric intake due to depression-related appetite loss. Current intake averaging 55-65% of prescribed meals.' }, lastReviewed: 'Apr 1, 2026' },
        ],
        mealAdherence: [
            { week: 'W1-2', breakfast: 55, lunch: 70, dinner: 68, snacks: 72, overall: 66 },
            { week: 'W3-4', breakfast: 52, lunch: 68, dinner: 65, snacks: 70, overall: 64 },
            { week: 'W5-6', breakfast: 58, lunch: 72, dinner: 70, snacks: 75, overall: 69 },
            { week: 'W7-8', breakfast: 55, lunch: 70, dinner: 68, snacks: 72, overall: 66 },
            { week: 'W9-10', breakfast: 50, lunch: 65, dinner: 62, snacks: 68, overall: 61 },
            { week: 'W11-12', breakfast: 45, lunch: 62, dinner: 58, snacks: 65, overall: 57 },
            { week: 'W13-14', breakfast: 40, lunch: 58, dinner: 55, snacks: 60, overall: 53 },
            { week: 'W15', breakfast: 35, lunch: 60, dinner: 55, snacks: 62, overall: 53 },
        ],
        feedback: [
            { id: 1, date: 'Apr 6, 2026', meal: { es: 'Desayuno', en: 'Breakfast' }, dish: { es: 'Pan francés', en: 'French toast' }, type: 'negative', feedback: { es: 'Rechazó el desayuno de nuevo. Se quedó en cama. Enfermería reportó que María dijo que no tiene hambre y quiere que la dejen sola.', en: 'Refused breakfast again. Stayed in bed. Nurse reported Maria said she is not hungry and wants to be left alone.' }, reporter: { es: 'Enf. Martínez', en: 'Nurse Martinez' }, response: { es: 'Escalado al equipo de psicología. Horario del desayuno movido a prueba de 9:30. Se ofrecen porciones pequeñas primero.', en: 'Escalated to psychology team. Breakfast time shifted to 9:30 AM trial. Small portions offered first.' } },
            { id: 2, date: 'Apr 5, 2026', meal: { es: 'Almuerzo', en: 'Lunch' }, dish: { es: 'Sándwich de queso a la plancha + sopa de jitomate', en: 'Grilled cheese + tomato soup' }, type: 'positive', feedback: { es: 'Comió cerca del 80% del almuerzo. Dijo que la sopa era cálida y reconfortante. Mejor ingesta de la semana.', en: 'Ate about 80% of lunch. Said the soup was warming and comforting. Best intake this week.' }, reporter: { es: 'Personal de cocina', en: 'Kitchen staff' }, response: { es: 'Los almuerzos a base de sopa parecen los más aceptados. Aumentando las opciones de sopa.', en: 'Soup-based lunches seem most accepted. Increasing soup options.' } },
            { id: 3, date: 'Apr 4, 2026', meal: { es: 'Colación', en: 'Snacks' }, dish: { es: 'Chocolate caliente + galletas', en: 'Hot chocolate + biscuits' }, type: 'positive', feedback: { es: 'Se tomó todo el chocolate caliente. Comió 2 de 3 galletas. Es consistentemente su colación mejor consumida.', en: 'Drank all the hot chocolate. Ate 2 of 3 biscuits. This is consistently her best-consumed snack.' }, reporter: { es: 'Enf. García', en: 'Nurse Garcia' }, response: { es: 'Chocolate caliente agregado a diario a las 3 PM. Fuente calórica confiable.', en: 'Hot chocolate added daily at 3 PM. Reliable calorie source.' } },
            { id: 4, date: 'Apr 3, 2026', meal: { es: 'Cena', en: 'Dinner' }, dish: { es: 'Lasaña', en: 'Lasagna' }, type: 'neutral', feedback: { es: 'Comió cerca del 50% de la lasaña. Dijo que estaba sabrosa pero simplemente no pudo comer más.', en: 'Ate about 50% of the lasagna. Said it was tasty but she just could not eat more.' }, reporter: { es: 'Personal de cocina', en: 'Kitchen staff' }, response: { es: 'Se redujeron los tamaños de porción para evitar el desperdicio de comida y la presión psicológica de los platos grandes.', en: 'Portion sizes reduced to avoid food waste and psychological pressure of large plates.' } },
            { id: 5, date: 'Apr 1, 2026', meal: { es: 'Desayuno', en: 'Breakfast' }, dish: { es: 'Avena', en: 'Porridge' }, type: 'negative', feedback: { es: 'Tercer rechazo consecutivo al desayuno. El peso ha bajado 0.8 kg este mes.', en: 'Third consecutive breakfast refusal. Weight has dropped 0.8 kg this month.' }, reporter: { es: 'Enf. Martínez', en: 'Nurse Martinez' }, response: { es: 'CRÍTICO: La malteada de suplemento nutricional ahora es obligatoria si rechaza el desayuno. Médico y psicólogo notificados.', en: 'CRITICAL: Nutritional supplement shake now mandatory if breakfast refused. Doctor and psychologist notified.' } },
        ],
        evolution: [
            { period: 'Intake', weight: 52.8, bmi: 21.2, appetite: 5, calories: 1200, protein: 42, date: 'Nov 25, 2025', notes: { es: 'Riesgo de bajo peso. Poco apetito por depresión. Ingesta de proteína significativamente por debajo del objetivo (meta: 1.2 g/kg/día = 63 g). IMC en el límite.', en: 'Underweight risk. Low appetite due to depression. Protein intake significantly below target (goal: 1.2g/kg/day = 63g). BMI borderline.' } },
            { period: 'M1', weight: 52.5, bmi: 21.1, appetite: 5, calories: 1180, protein: 40, date: 'Dec 25, 2025', notes: { es: 'Peso en descenso. Apetito sin cambios. Ingesta calórica por debajo del objetivo de 1200. Se introdujeron malteadas de suplemento.', en: 'Weight declining. Appetite unchanged. Caloric intake below 1200 target. Supplement shakes introduced.' } },
            { period: 'M2', weight: 52.8, bmi: 21.2, appetite: 6, calories: 1280, protein: 48, date: 'Jan 25, 2026', notes: { es: 'Breve mejoría. La musicoterapia y las comidas en grupo ayudaron. El peso se recuperó ligeramente. La proteína mejoró con las malteadas.', en: 'Brief improvement. Music therapy and social dining helped. Weight recovered slightly. Protein improved with shakes.' } },
            { period: 'M3', weight: 52.4, bmi: 21.0, appetite: 5, calories: 1220, protein: 44, date: 'Feb 25, 2026', notes: { es: 'Meseta rota de forma negativa. Un episodio de duelo en la S14 provocó una caída del apetito. El peso bajó por debajo del nivel de ingesta.', en: 'Plateau broken negatively. Grief episode at W14 caused appetite crash. Weight dropped below intake level.' } },
            { period: 'M4', weight: 51.6, bmi: 20.7, appetite: 4, calories: 1100, protein: 38, date: 'Mar 25, 2026', notes: { es: 'CRÍTICO: Pérdida de peso de 1.2 kg desde el basal. IMC acercándose a bajo peso (20.0). Puntaje de apetito 4/10. Ingesta calórica 73% del objetivo. Proteína peligrosamente baja. Comidas fortificadas y suplementos obligatorios. Interconsulta con psiquiatría urgente.', en: 'CRITICAL: Weight loss 1.2 kg from baseline. BMI approaching underweight (20.0). Appetite score 4/10. Caloric intake 73% of target. Protein dangerously low. Fortified meals and supplements mandatory. Psych consult urgent.' } },
        ],
    },
    4: {
        menuMatrix: [
            { day: { es: 'Lunes', en: 'Monday' }, breakfast: { meal: { es: 'Omelette de claras + espinaca', en: 'Egg white omelet + spinach' }, status: 'validated', calories: 280, protein: 24, carbs: 12, fat: 14, fiber: 3, tags: ['Low calorie', 'Alto en proteína', 'Mediterráneo'], notes: { es: 'Claras de huevo con espinaca fresca y jitomate. Pan integral tostado.', en: 'Egg whites with fresh spinach and tomato. Whole grain toast.' } }, lunch: { meal: { es: 'Ensalada mediterránea + pollo a la parrilla', en: 'Mediterranean salad + grilled chicken' }, status: 'validated', calories: 420, protein: 36, carbs: 22, fat: 22, fiber: 6, tags: ['Mediterráneo', 'Alto en proteína'], notes: { es: 'Ensalada grande. Pechuga de pollo a la parrilla. Aderezo de aceite de oliva y limón. Aceitunas, jitomate deshidratado.', en: 'Large salad. Grilled chicken breast. Olive oil and lemon dressing. Olives, sun-dried tomatoes.' } }, dinner: { meal: { es: 'Bacalao al horno + verduras asadas', en: 'Baked cod + roasted vegetables' }, status: 'validated', calories: 380, protein: 34, carbs: 28, fat: 14, fiber: 6, tags: ['Low calorie', 'Mediterráneo', 'Omega-3'], notes: { es: 'Filete de bacalao con hierbas. Verduras mediterráneas asadas (berenjena, calabaza, pimientos).', en: 'Cod fillet with herbs. Roasted Mediterranean vegetables (eggplant, zucchini, peppers).' } }, snacks: { meal: { es: 'Bastones de zanahoria + tzatziki', en: 'Carrot sticks + tzatziki' }, status: 'validated', calories: 120, protein: 4, carbs: 14, fat: 5, fiber: 3, tags: ['Low calorie'], notes: { es: 'Bastones de zanahoria y pepino crudos. Tzatziki ligero.', en: 'Raw carrot and cucumber sticks. Light tzatziki.' } } },
            { day: { es: 'Martes', en: 'Tuesday' }, breakfast: { meal: { es: 'Yogur griego + semillas de chía', en: 'Greek yogurt + chia seeds' }, status: 'validated', calories: 250, protein: 18, carbs: 22, fat: 10, fiber: 8, tags: ['Alto en proteína', 'Mediterráneo'], notes: { es: 'Yogur griego natural. Semillas de chía. Un puño pequeño de frutos rojos.', en: 'Plain Greek yogurt. Chia seeds. Small handful of berries.' } }, lunch: { meal: { es: 'Sopa de lentejas y verduras', en: 'Lentil and vegetable soup' }, status: 'validated', calories: 350, protein: 18, carbs: 48, fat: 8, fiber: 14, tags: ['Alto en fibra', 'Mediterráneo', 'Plant-based'], notes: { es: 'Sopa de lentejas verdes con zanahoria, apio y cebolla. Pan integral.', en: 'Green lentil soup with carrots, celery, onion. Whole grain bread.' } }, dinner: { meal: { es: 'Pechuga de pavo a la parrilla + camote', en: 'Grilled turkey breast + sweet potato' }, status: 'validated', calories: 400, protein: 36, carbs: 35, fat: 12, fiber: 5, tags: ['Alto en proteína', 'Bajo en grasa'], notes: { es: 'Pechuga de pavo magra. Camote al horno. Ejotes al vapor.', en: 'Lean turkey breast. Baked sweet potato. Steamed green beans.' } }, snacks: { meal: { es: 'Manzana + 5 almendras', en: 'Apple + 5 almonds' }, status: 'validated', calories: 130, protein: 3, carbs: 22, fat: 5, fiber: 4, tags: ['Low calorie'], notes: { es: '1 manzana pequeña. 5 almendras crudas. Porción controlada.', en: '1 small apple. 5 raw almonds. Portion-controlled.' } } },
            { day: { es: 'Miércoles', en: 'Wednesday' }, breakfast: { meal: { es: 'Tostada de aguacate (media)', en: 'Avocado toast (half)' }, status: 'validated', calories: 260, protein: 8, carbs: 28, fat: 14, fiber: 7, tags: ['Mediterráneo', 'Cardio-saludable'], notes: { es: 'Medio aguacate sobre pan integral tostado. Jugo de limón. Jitomate cherry.', en: 'Half avocado on whole grain toast. Lemon juice. Cherry tomatoes.' } }, lunch: { meal: { es: 'Sardinas a la parrilla + ensalada', en: 'Grilled sardines + salad' }, status: 'validated', calories: 380, protein: 28, carbs: 18, fat: 22, fiber: 4, tags: ['Mediterráneo', 'Omega-3', 'Cardio-saludable'], notes: { es: 'Sardinas frescas a la parrilla con hierbas. Ensalada verde grande.', en: 'Fresh sardines grilled with herbs. Large green salad.' } }, dinner: { meal: { es: 'Ratatouille de verduras + cuscús', en: 'Vegetable ratatouille + couscous' }, status: 'validated', calories: 360, protein: 12, carbs: 52, fat: 12, fiber: 8, tags: ['Mediterráneo', 'Plant-based', 'Low calorie'], notes: { es: 'Ratatouille tradicional. Cuscús integral. Poco aceite de oliva.', en: 'Traditional ratatouille. Whole wheat couscous. Light olive oil.' } }, snacks: { meal: { es: 'Un puño de nueces', en: 'Handful of walnuts' }, status: 'validated', calories: 140, protein: 4, carbs: 4, fat: 14, fiber: 2, tags: ['Omega-3', 'Cardio-saludable'], notes: { es: '7 mitades de nuez. Grasas cardiosaludables.', en: '7 walnut halves. Heart-healthy fats.' } } },
            { day: { es: 'Jueves', en: 'Thursday' }, breakfast: { meal: { es: 'Smoothie (espinaca + plátano)', en: 'Smoothie (spinach + banana)' }, status: 'validated', calories: 240, protein: 12, carbs: 38, fat: 6, fiber: 5, tags: ['Low calorie', 'Nutrient-dense'], notes: { es: 'Espinaca, plátano, proteína en polvo, leche de almendra. Sin azúcar añadida.', en: 'Spinach, banana, protein powder, almond milk. No added sugar.' } }, lunch: { meal: { es: 'Ensalada de garbanzo y feta', en: 'Chickpea & feta salad' }, status: 'validated', calories: 390, protein: 16, carbs: 42, fat: 18, fiber: 10, tags: ['Mediterráneo', 'Alto en fibra'], notes: { es: 'Garbanzos, feta, pepino, jitomate, cebolla morada. Aderezo de limón y hierbas.', en: 'Chickpeas, feta, cucumber, tomato, red onion. Lemon-herb dressing.' } }, dinner: { meal: { es: 'Souvlaki de pollo a la plancha + ensalada', en: 'Grilled chicken souvlaki + salad' }, status: 'conflict', calories: 560, protein: 38, carbs: 42, fat: 24, fiber: 4, tags: [], notes: { es: 'CONFLICTO: El pan pita y el tzatziki elevan las calorías por encima del objetivo diario. Se requiere ajuste de porción.', en: 'CONFLICT: Pita bread and tzatziki pushing calories above daily target. Need portion adjustment.' }, conflictDetail: { es: 'La receta original con 2 panes pita y tzatziki generoso excede el objetivo calórico de la cena por 160 kcal. Reducir a 1 pita y usar tzatziki ligero para quedar dentro del rango.', en: 'Original recipe with 2 pita breads and generous tzatziki exceeds caloric target for dinner by 160 kcal. Reduce to 1 pita and use light tzatziki to bring within range.' } }, snacks: { meal: { es: 'Jitomate cherry + aceitunas', en: 'Cherry tomatoes + olives' }, status: 'validated', calories: 100, protein: 2, carbs: 8, fat: 7, fiber: 2, tags: ['Mediterráneo', 'Low calorie'], notes: { es: '8 jitomates cherry. 6 aceitunas negras.', en: '8 cherry tomatoes. 6 black olives.' } } },
            { day: { es: 'Viernes', en: 'Friday' }, breakfast: { meal: { es: 'Huevos poché + jitomate a la plancha', en: 'Poached eggs + grilled tomato' }, status: 'validated', calories: 220, protein: 16, carbs: 8, fat: 14, fiber: 2, tags: ['Low calorie', 'Alto en proteína'], notes: { es: '2 huevos poché. Mitades de jitomate a la plancha. Hierbas frescas.', en: '2 poached eggs. Grilled tomato halves. Fresh herbs.' } }, lunch: { meal: { es: 'Tabbouleh + halloumi a la plancha', en: 'Tabbouleh + grilled halloumi' }, status: 'validated', calories: 400, protein: 18, carbs: 38, fat: 20, fiber: 6, tags: ['Mediterráneo'], notes: { es: 'Tabbouleh de trigo bulgur. Halloumi a la plancha (porción controlada). Menta fresca.', en: 'Bulgur wheat tabbouleh. Grilled halloumi (portion controlled). Fresh mint.' } }, dinner: { meal: { es: 'Robalo + espárragos', en: 'Sea bass + asparagus' }, status: 'validated', calories: 370, protein: 36, carbs: 16, fat: 18, fiber: 4, tags: ['Mediterráneo', 'Low calorie', 'Omega-3'], notes: { es: 'Robalo sellado en sartén. Espárragos a la parrilla. Salsa de mantequilla y limón (ligera).', en: 'Pan-seared sea bass. Grilled asparagus. Lemon butter sauce (light).' } }, snacks: { meal: { es: 'Naranja + chocolate amargo (1 cuadro)', en: 'Orange + dark chocolate (1 sq)' }, status: 'validated', calories: 120, protein: 2, carbs: 24, fat: 4, fiber: 4, tags: ['Low calorie', 'Antioxidant'], notes: { es: '1 naranja. 1 cuadro de chocolate amargo 85%. Antojos dentro del plan.', en: '1 orange. 1 square 85% dark chocolate. Treats within plan.' } } },
        ],
        restrictions: [
            { id: 1, allergen: { es: 'Exceso de calorías / tamaños de porción', en: 'Excess calories / portion sizes' }, severity: 'high', items: ['Fried foods', 'Sugary desserts', 'Sugary drinks', 'Large bread portions', 'Butter/cream sauces'], status: 'active', notes: { es: 'Manejo de obesidad. Objetivo calórico 1800 kcal/día. Meta de pérdida de peso: 5 kg en 16 semanas. Control de porciones crítico. Marco de dieta mediterránea con restricción calórica.', en: 'Obesity management. Caloric target 1800 kcal/day. Weight loss goal: 5 kg over 16 weeks. Portion control critical. Mediterranean diet framework with caloric restriction.' }, lastReviewed: 'Apr 4, 2026' },
            { id: 2, allergen: { es: 'Alto en sodio', en: 'High sodium' }, severity: 'moderate', items: ['Cured meats', 'Pickled foods', 'Processed snacks', 'Added salt'], status: 'active', notes: { es: 'Manejo de hipertensión. Objetivo diario de sodio: <1500 mg. Hierbas y especias para dar sabor en vez de sal. Selecciones compatibles con DASH.', en: 'Hypertension management. Daily sodium target: <1500 mg. Herbs and spices for flavoring instead of salt. DASH-compatible selections.' }, lastReviewed: 'Apr 4, 2026' },
        ],
        mealAdherence: [
            { week: 'W1-2', breakfast: 78, lunch: 72, dinner: 70, snacks: 65, overall: 71 },
            { week: 'W3', breakfast: 82, lunch: 78, dinner: 75, snacks: 72, overall: 77 },
        ],
        feedback: [
            { id: 1, date: 'Apr 6, 2026', meal: { es: 'Cena', en: 'Dinner' }, dish: { es: 'Souvlaki de pollo a la plancha', en: 'Grilled chicken souvlaki' }, type: 'request', feedback: { es: 'Roberto pidió una porción más grande. Se le explicó que el control de porciones es parte de su plan. Entendió pero quedó decepcionado.', en: 'Roberto asked for a larger portion. Explained that portion control is part of his plan. He understood but was disappointed.' }, reporter: { es: 'Enf. García', en: 'Nurse Garcia' }, response: { es: 'Se agregó ensalada extra como guarnición libre para aumentar el volumen sin calorías. Roberto pareció satisfecho con este acuerdo.', en: 'Added extra salad as a free side to increase volume without calories. Roberto seemed satisfied with this compromise.' } },
            { id: 2, date: 'Apr 5, 2026', meal: { es: 'Colación', en: 'Snacks' }, dish: { es: 'Picoteo entre comidas', en: 'Between-meal snacking' }, type: 'negative', feedback: { es: 'Se observó a Roberto comiendo galletas traídas por un familiar durante la visita de la tarde. Se estiman 300 kcal extra.', en: 'Roberto was seen eating cookies brought by a family member during afternoon visit. Estimated 300 extra kcal.' }, reporter: { es: 'Enf. Martínez', en: 'Nurse Martinez' }, response: { es: 'Se agendó sesión de orientación familiar para hablar de la importancia del plan de dieta. Se entregó a la familia una lista de colaciones aprobadas.', en: 'Family counseling session scheduled to discuss diet plan importance. Approved snack list provided to family.' } },
            { id: 3, date: 'Apr 3, 2026', meal: { es: 'Almuerzo', en: 'Lunch' }, dish: { es: 'Ensalada mediterránea', en: 'Mediterranean salad' }, type: 'positive', feedback: { es: 'Dijo que los sabores mediterráneos le recuerdan a la comida de su madre. Muy contento con este platillo.', en: 'Said the Mediterranean flavors remind him of his mothers cooking. Very happy with this meal.' }, reporter: 'Roberto', response: { es: 'Se registró la conexión emocional con la comida. Se priorizan los platillos mediterráneos en su rotación.', en: 'Emotional connection to food noted. Mediterranean meals prioritized in his rotation.' } },
        ],
        evolution: [
            { period: 'Intake', weight: 95.8, bmi: 32.4, appetite: 8, calories: 2200, protein: 70, date: 'Mar 4, 2026', notes: { es: 'Obesidad (IMC 32.4). Apetito alto. Ingesta calórica estimada en 2200 kcal/día al ingreso (excede el objetivo de 1800 en 22%). Programa de pérdida de peso iniciado. PA: 148/92.', en: 'Obese (BMI 32.4). High appetite. Caloric intake estimated 2200 kcal/day at admission (exceeding 1800 target by 22%). Weight loss program initiated. BP: 148/92.' } },
            { period: 'M1', weight: 94.5, bmi: 32.0, appetite: 7, calories: 1900, protein: 75, date: 'Apr 4, 2026', notes: { es: '1.3 kg perdidos en el primer mes. Ingesta calórica reducida a ~1900 (objetivo: 1800). Apetito ajustándose. Ingesta de proteína mejorada. PA: 142/88. El picoteo de las visitas familiares sigue siendo un reto.', en: '1.3 kg lost in first month. Caloric intake reduced to ~1900 (target: 1800). Appetite adjusting. Protein intake improved. BP: 142/88. Snacking from family visits remains challenge.' } },
        ],
    },
}

/* ================================================================
   NUTRITION ALERTS
   ================================================================ */

const NUTRITION_ALERTS = [
    { id: 1, severity: 'critical', area: { es: 'Pérdida de peso', en: 'Weight Loss' }, message: { es: 'Maria Silva: El peso bajó a 51.6 kg (IMC 20.7), acercándose al umbral de bajo peso. Ingesta calórica solo 73% del objetivo.', en: 'Maria Silva: Weight dropped to 51.6 kg (BMI 20.7) -- approaching underweight threshold. Caloric intake only 73% of target.' }, time: { es: 'hace 2 días', en: '2d ago' }, resident: 'María Silva' },
    { id: 2, severity: 'critical', area: { es: 'Apetito', en: 'Appetite' }, message: { es: 'Maria Silva: Patrón de rechazo al desayuno: 4 de 5 desayunos rechazados esta semana. Puntaje de apetito 4/10.', en: 'Maria Silva: Breakfast refusal pattern -- 4 of 5 breakfasts refused this week. Appetite score 4/10.' }, time: { es: 'hace 1 día', en: '1d ago' }, resident: 'María Silva' },
    { id: 3, severity: 'critical', area: { es: 'Alérgeno', en: 'Allergen' }, message: { es: 'Carlos Mendez: Incidente de exposición a lácteos: la cocina usó crema normal en la carbonara. Se reportaron síntomas gastrointestinales.', en: 'Carlos Mendez: Dairy exposure incident -- kitchen used regular cream in carbonara. GI symptoms reported.' }, time: { es: 'hace 3 días', en: '3d ago' }, resident: 'Carlos Mendez' },
    { id: 4, severity: 'warning', area: { es: 'Control de porciones', en: 'Portion Control' }, message: { es: 'Roberto Diaz: Un familiar trajo galletas durante la visita: se estiman 300 kcal extra. Se requiere orientación familiar.', en: 'Roberto Diaz: Family brought cookies during visit -- estimated 300 extra kcal. Family counseling needed.' }, time: { es: 'hace 3 días', en: '3d ago' }, resident: 'Roberto Díaz' },
    { id: 5, severity: 'warning', area: { es: 'Conflicto de menú', en: 'Menu Conflict' }, message: { es: 'Roberto Diaz: El souvlaki de la cena del jueves excede el objetivo calórico por 160 kcal. Se requiere ajuste de porción.', en: 'Roberto Diaz: Thu dinner souvlaki exceeds caloric target by 160 kcal. Portion adjustment needed.' }, time: { es: 'hace 4 días', en: '4d ago' }, resident: 'Roberto Díaz' },
    { id: 6, severity: 'info', area: { es: 'Progreso', en: 'Progress' }, message: { es: 'Elena Rodriguez: HbA1c mejoró a 6.8%. El control glucémico por dieta funciona bien.', en: 'Elena Rodriguez: HbA1c improved to 6.8%. Dietary glucose control working well.' }, time: { es: 'hace 3 días', en: '3d ago' }, resident: 'Elena Rodriguez' },
    { id: 7, severity: 'info', area: { es: 'Logro', en: 'Milestone' }, message: { es: 'Roberto Diaz: Perdió 1.3 kg en el primer mes con dieta mediterránea, en camino a la meta de 5 kg.', en: 'Roberto Diaz: Lost 1.3 kg in first month on Mediterranean diet -- on track for 5 kg target.' }, time: { es: 'hace 4 días', en: '4d ago' }, resident: 'Roberto Díaz' },
]

/* ================================================================
   SHOPPING LIST (facility-wide)
   ================================================================ */

const SHOPPING_LIST = [
    { item: { es: 'Pechuga de pollo', en: 'Chicken breast' }, qty: '12 kg', category: 'Protein', status: 'needed', priority: 'high' },
    { item: { es: 'Filetes de salmón salvaje', en: 'Wild salmon fillets' }, qty: '6 kg', category: 'Protein', status: 'needed', priority: 'high' },
    { item: { es: 'Filetes de bacalao', en: 'Cod fillets' }, qty: '4 kg', category: 'Protein', status: 'needed', priority: 'medium' },
    { item: { es: 'Pavo molido magro', en: 'Lean ground turkey' }, qty: '3 kg', category: 'Protein', status: 'needed', priority: 'medium' },
    { item: { es: 'Huevo (de libre pastoreo)', en: 'Eggs (free-range)' }, qty: { es: '5 docenas', en: '5 dozen' }, category: 'Protein', status: 'stocked', priority: 'low' },
    { item: { es: 'Verduras frescas (surtidas)', en: 'Fresh vegetables (assorted)' }, qty: '20 kg', category: 'Produce', status: 'needed', priority: 'high' },
    { item: { es: 'Fruta fresca (de temporada)', en: 'Fresh fruit (seasonal)' }, qty: '15 kg', category: 'Produce', status: 'needed', priority: 'high' },
    { item: { es: 'Hojas verdes (espinaca, kale)', en: 'Leafy greens (spinach, kale)' }, qty: '5 kg', category: 'Produce', status: 'needed', priority: 'high' },
    { item: { es: 'Arroz integral', en: 'Brown rice' }, qty: '8 kg', category: 'Grains', status: 'stocked', priority: 'low' },
    { item: { es: 'Quinoa', en: 'Quinoa' }, qty: '3 kg', category: 'Grains', status: 'needed', priority: 'medium' },
    { item: { es: 'Pasta integral', en: 'Whole wheat pasta' }, qty: '4 kg', category: 'Grains', status: 'stocked', priority: 'low' },
    { item: { es: 'Leche de avena', en: 'Oat milk' }, qty: '12 L', category: 'Dairy Alt.', status: 'needed', priority: 'high' },
    { item: { es: 'Yogur de coco', en: 'Coconut yogurt' }, qty: '6 kg', category: 'Dairy Alt.', status: 'needed', priority: 'high' },
    { item: { es: 'Leche sin lactosa', en: 'Lactose-free milk' }, qty: '6 L', category: 'Dairy Alt.', status: 'needed', priority: 'medium' },
    { item: { es: 'Aceite de oliva (extra virgen)', en: 'Olive oil (extra virgin)' }, qty: '5 L', category: 'Pantry', status: 'stocked', priority: 'low' },
    { item: { es: 'Ensure Plus (chocolate)', en: 'Ensure Plus (chocolate)' }, qty: { es: '24 unidades', en: '24 units' }, category: 'Supplements', status: 'needed', priority: 'critical' },
    { item: { es: 'Ensure Plus (vainilla)', en: 'Ensure Plus (vanilla)' }, qty: { es: '12 unidades', en: '12 units' }, category: 'Supplements', status: 'needed', priority: 'high' },
    { item: { es: 'Proteína en polvo (sin sabor)', en: 'Protein powder (unflavored)' }, qty: '2 kg', category: 'Supplements', status: 'stocked', priority: 'low' },
    { item: { es: 'Almendras (crudas)', en: 'Almonds (raw)' }, qty: '2 kg', category: 'Pantry', status: 'needed', priority: 'medium' },
    { item: { es: 'Semillas de chía', en: 'Chia seeds' }, qty: '1 kg', category: 'Pantry', status: 'stocked', priority: 'low' },
]

/* ================================================================
   HELPERS / LABEL MAPS (bilingual, resolved with the reactive hook t)
   ================================================================ */

const MEAL_ICONS = { breakfast: Sun, lunch: Utensils, dinner: Moon, snacks: Cookie }
const MEAL_TYPE_LABELS = {
    breakfast: { es: 'Desayuno', en: 'Breakfast' },
    lunch: { es: 'Almuerzo', en: 'Lunch' },
    dinner: { es: 'Cena', en: 'Dinner' },
    snacks: { es: 'Colación', en: 'Snacks' },
}
const MEAL_STATUS = {
    validated: { bg: 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20', label: { es: 'OK', en: 'OK' } },
    pending: { bg: 'bg-amber-500/10 text-amber-700 border border-amber-500/20', label: { es: 'Pendiente', en: 'Pending' } },
    conflict: { bg: 'bg-red-500/10 text-red-700 border border-red-500/20', label: { es: 'Conflicto', en: 'Conflict' } },
}
const FEEDBACK_STYLE = {
    positive: { bg: 'border-emerald-500/20 bg-emerald-500/10', icon: ThumbsUp, iconColor: 'text-emerald-500' },
    negative: { bg: 'border-red-500/20 bg-red-500/10', icon: ThumbsDown, iconColor: 'text-red-500' },
    neutral: { bg: 'hairline bg-white/40', icon: MessageCircle, iconColor: 'text-gray-400' },
    request: { bg: 'border-blue-500/20 bg-blue-500/10', icon: MessageSquare, iconColor: 'text-blue-500' },
}
const SEVERITY_LABELS = {
    critical: { es: 'crítica', en: 'critical' },
    high: { es: 'alta', en: 'high' },
    moderate: { es: 'moderada', en: 'moderate' },
    none: { es: 'ninguna', en: 'none' },
}
const RESTR_STATUS_LABELS = {
    active: { es: 'activa', en: 'active' },
    clear: { es: 'sin restricciones', en: 'clear' },
    none: { es: 'ninguna', en: 'none' },
}
const FEEDBACK_TYPE_LABELS = {
    positive: { es: 'positivo', en: 'positive' },
    negative: { es: 'negativo', en: 'negative' },
    request: { es: 'solicitud', en: 'request' },
    neutral: { es: 'neutral', en: 'neutral' },
}
const PRIORITY_LABELS = {
    critical: { es: 'crítica', en: 'critical' },
    high: { es: 'alta', en: 'high' },
    medium: { es: 'media', en: 'medium' },
    low: { es: 'baja', en: 'low' },
}
const SHOP_CATEGORY_LABELS = {
    Protein: { es: 'Proteína', en: 'Protein' },
    Produce: { es: 'Frutas y verduras', en: 'Produce' },
    Grains: { es: 'Granos', en: 'Grains' },
    'Dairy Alt.': { es: 'Alt. lácteos', en: 'Dairy Alt.' },
    Pantry: { es: 'Despensa', en: 'Pantry' },
    Supplements: { es: 'Suplementos', en: 'Supplements' },
}
const TAG_LABELS = {
    'Bajo IG': { es: 'Bajo IG', en: 'Low GI' },
    'Apto para diabetes': { es: 'Apto para diabetes', en: 'Diabetes-friendly' },
    'Alto en proteína': { es: 'Alto en proteína', en: 'High protein' },
    'Bajo en carbohidratos': { es: 'Bajo en carbohidratos', en: 'Low carb' },
    'Omega-3': { es: 'Omega-3', en: 'Omega-3' },
    'Cardio-saludable': { es: 'Cardiosaludable', en: 'Heart-healthy' },
    'Alto en fibra': { es: 'Alto en fibra', en: 'High fiber' },
    'Probiotic': { es: 'Probiótico', en: 'Probiotic' },
    'Keto-friendly': { es: 'Apto para keto', en: 'Keto-friendly' },
    'Balanced': { es: 'Balanceado', en: 'Balanced' },
    'Bajo en grasa': { es: 'Bajo en grasa', en: 'Low fat' },
    'Rico en hierro': { es: 'Rico en hierro', en: 'Iron-rich' },
    'Comfort food': { es: 'Reconfortante', en: 'Comfort food' },
    'Antioxidant': { es: 'Antioxidante', en: 'Antioxidant' },
    'Mediterráneo': { es: 'Mediterráneo', en: 'Mediterranean' },
    'Sin lactosa': { es: 'Sin lactosa', en: 'Lactose-free' },
    'Antiinflamatorio': { es: 'Antiinflamatorio', en: 'Anti-inflammatory' },
    'Plant-based': { es: 'De origen vegetal', en: 'Plant-based' },
    'Alto en calorías': { es: 'Alto en calorías', en: 'High-calorie' },
    'Fortificado': { es: 'Fortificado', en: 'Fortified' },
    'Suplementación': { es: 'Suplementación', en: 'Supplementation' },
    'Easy to eat': { es: 'Fácil de comer', en: 'Easy to eat' },
    'Morale food': { es: 'Reconfortante para el ánimo', en: 'Morale food' },
    'Energy-dense': { es: 'Energético', en: 'Energy-dense' },
    'Low calorie': { es: 'Bajo en calorías', en: 'Low calorie' },
    'Nutrient-dense': { es: 'Denso en nutrientes', en: 'Nutrient-dense' },
}
const ITEM_LABELS = {
    'Desserts': { es: 'Postres', en: 'Desserts' },
    'Sweetened beverages': { es: 'Bebidas azucaradas', en: 'Sweetened beverages' },
    'Flavored yogurt': { es: 'Yogur saborizado', en: 'Flavored yogurt' },
    'White bread': { es: 'Pan blanco', en: 'White bread' },
    'White rice': { es: 'Arroz blanco', en: 'White rice' },
    'Instant oatmeal': { es: 'Avena instantánea', en: 'Instant oatmeal' },
    'Milk': { es: 'Leche', en: 'Milk' },
    'Cheese': { es: 'Queso', en: 'Cheese' },
    'Cream': { es: 'Crema', en: 'Cream' },
    'Butter': { es: 'Mantequilla', en: 'Butter' },
    'Ice cream': { es: 'Helado', en: 'Ice cream' },
    'Whey protein': { es: 'Proteína de suero', en: 'Whey protein' },
    'Canned soups': { es: 'Sopas enlatadas', en: 'Canned soups' },
    'Processed meats': { es: 'Carnes procesadas', en: 'Processed meats' },
    'Soy sauce (regular)': { es: 'Salsa de soya (normal)', en: 'Soy sauce (regular)' },
    'Fried foods': { es: 'Alimentos fritos', en: 'Fried foods' },
    'Sugary desserts': { es: 'Postres azucarados', en: 'Sugary desserts' },
    'Sugary drinks': { es: 'Bebidas azucaradas', en: 'Sugary drinks' },
    'Large bread portions': { es: 'Porciones grandes de pan', en: 'Large bread portions' },
    'Butter/cream sauces': { es: 'Salsas con mantequilla/crema', en: 'Butter/cream sauces' },
    'Cured meats': { es: 'Carnes curadas', en: 'Cured meats' },
    'Pickled foods': { es: 'Alimentos encurtidos', en: 'Pickled foods' },
    'Processed snacks': { es: 'Snacks procesados', en: 'Processed snacks' },
    'Added salt': { es: 'Sal añadida', en: 'Added salt' },
}

/* ================================================================
   PROFILE
   ================================================================ */
const PROFILE_STORAGE_KEY = 'longevai-nutritionist-profile'
const DEFAULT_PROFILE = {
    name: 'Dr. Carmen Delgado',
    title: 'Chief Clinical Nutritionist',
    license: 'RD-7314-NUT',
    specialization: 'Geriatric Nutrition, Therapeutic Diets & Nutritional Monitoring',
    email: 'c.delgado@amatistalife.com',
    phone: '+34 611 567 890',
    office: 'Building A, Nutrition Office 102',
    institution: 'Amatista Life -- Centro LongevAi',
    education: 'PhD, Clinical Nutrition (Universidad Autonoma de Madrid)',
    certifications: 'Registered Dietitian, Geriatric Nutrition Specialist',
    bio: 'Over 14 years of experience in clinical nutrition for older adults. Expert in therapeutic diet design, nutritional evolution tracking, and cross-validated meal planning for complex multi-morbidity profiles.',
    shiftStart: '07:00',
    shiftEnd: '15:00',
    yearsExperience: 14,
    residentsManaged: 4,
}
function loadProfile() {
    try { const d = localStorage.getItem(PROFILE_STORAGE_KEY); return d ? { ...DEFAULT_PROFILE, ...JSON.parse(d) } : DEFAULT_PROFILE } catch { return DEFAULT_PROFILE }
}
function saveProfile(p) { localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(p)) }

/* ================================================================
   MAIN COMPONENT
   ================================================================ */

export default function NutritionistDashboard() {
  const { t } = useLanguage()
    const [activeSection, setActiveSection] = useState('menu')
    const [selectedResident, setSelectedResident] = useState(RESIDENTS_LIST[0])
    const [selectedMeal, setSelectedMeal] = useState(null)
    const [selectedRestriction, setSelectedRestriction] = useState(null)
    const [selectedFeedback, setSelectedFeedback] = useState(null)
    const [selectedEvolution, setSelectedEvolution] = useState(null)

    /* Profile */
    const [profile, setProfile] = useState(() => loadProfile())
    const [editingProfile, setEditingProfile] = useState(false)

    const [clinicalNotes, setClinicalNotes] = useState(() => {
        try { return JSON.parse(localStorage.getItem('nutri_clinical_notes') || '{}') } catch { return {} }
    })
    const [acknowledgedItems, setAcknowledgedItems] = useState(() => {
        try { return JSON.parse(localStorage.getItem('nutri_ack_items') || '{}') } catch { return {} }
    })

    const persistNotes = (next) => { setClinicalNotes(next); localStorage.setItem('nutri_clinical_notes', JSON.stringify(next)) }
    const persistAck = (next) => { setAcknowledgedItems(next); localStorage.setItem('nutri_ack_items', JSON.stringify(next)) }
    const handleAddNote = (key, text) => {
        const existing = clinicalNotes[key] || []
        persistNotes({ ...clinicalNotes, [key]: [...existing, { text, timestamp: new Date().toLocaleString() }] })
    }
    const handleAcknowledge = (key) => { persistAck({ ...acknowledgedItems, [key]: new Date().toLocaleString() }) }

    const data = RESIDENT_DATA[selectedResident.id]
    const useLive = flags.api.alerts && !flags.demoMode
    const menuLive = flags.api.menu && !flags.demoMode
    const alertNotifs = useAlertNotifications(useLive)
    const latestAdherence = data.mealAdherence.length > 0 ? data.mealAdherence[data.mealAdherence.length - 1].overall : 0
    const pendingCount = data.menuMatrix.reduce((sum, day) => sum + ['breakfast', 'lunch', 'dinner', 'snacks'].filter(m => day[m].status === 'pending').length, 0)
    const conflictCount = data.menuMatrix.reduce((sum, day) => sum + ['breakfast', 'lunch', 'dinner', 'snacks'].filter(m => day[m].status === 'conflict').length, 0)

    return (
        <DashboardShell
            roleId="nutritionist"
            roleTag={t({ es: 'Nutriólogo -- Monitoreo diario', en: 'Nutritionist -- Daily Monitoring' })}
            title={t({ es: 'Panel de Nutrición Inteligente', en: 'Smart Nutrition Dashboard' })}
            badges={[]}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            notifications={useLive ? alertNotifs : NUTRITION_ALERTS.map(a => ({ ...a, message: t(a.message), area: t(a.area), time: t(a.time) }))}
        >
            {/* Date Bar + Profile Button */}
            <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-brand-accent" />
                    <span className="text-sm font-semibold text-brand-dark">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
                </div>
                <button onClick={() => setActiveSection('profile')} className="flex items-center gap-1.5 px-2.5 py-1 glass-btn rounded-xl transition-all">
                    <div className="w-5 h-5 rounded-full bg-brand-primary/10 flex items-center justify-center">
                        <UserCircle className="w-3.5 h-3.5 text-brand-primary" />
                    </div>
                    <span className="text-[11px] font-medium text-brand-dark hidden sm:inline">{profile.name.split(' ').slice(0, 2).join(' ')}</span>
                </button>
            </div>

            {/* Resident Selector */}
            <div className="glass-card p-4 mb-6">
                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                        <UserCheck className="w-5 h-5 text-brand-accent" />
                        <span className="text-sm font-semibold text-brand-dark">{t({ es: 'Paciente:', en: 'Patient:' })}</span>
                    </div>
                    <div className="relative">
                        <select
                            value={selectedResident.id}
                            onChange={e => setSelectedResident(RESIDENTS_LIST.find(r => r.id === Number(e.target.value)))}
                            className="appearance-none glass-input px-4 py-2 pr-8 text-sm font-medium text-brand-dark focus:outline-none"
                        >
                            {RESIDENTS_LIST.map(r => (
                                <option key={r.id} value={r.id}>{r.name} (Rm {r.room})</option>
                            ))}
                        </select>
                        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted pointer-events-none" />
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-brand-muted">
                        <span>{t({ es: 'Dieta:', en: 'Diet:' })} <strong className="text-brand-dark">{t(selectedResident.dietType)}</strong></span>
                        <span>{t({ es: 'Objetivo:', en: 'Target:' })} <strong className="text-brand-dark">{selectedResident.caloricTarget} kcal</strong></span>
                        <span>{t({ es: 'Semana:', en: 'Week:' })} <strong className="text-brand-dark">{selectedResident.week}/16</strong></span>
                    </div>
                    <div className="ml-auto flex items-center gap-2 flex-wrap">
                        {conflictCount > 0 && (
                            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-red-500/10 border-red-500/20">
                                <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                                <span className="text-[10px] font-bold uppercase text-red-700">{conflictCount} {t(conflictCount > 1 ? { es: 'Conflictos', en: 'Conflicts' } : { es: 'Conflicto', en: 'Conflict' })}</span>
                            </div>
                        )}
                        {pendingCount > 0 && (
                            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-amber-500/10 border-amber-500/20">
                                <Clock className="w-3.5 h-3.5 text-amber-600" />
                                <span className="text-[10px] font-bold uppercase text-amber-700">{pendingCount} {t({ es: 'Pendientes', en: 'Pending' })}</span>
                            </div>
                        )}
                        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${latestAdherence >= 80 ? 'bg-emerald-500/10 border-emerald-500/20' : latestAdherence >= 60 ? 'bg-amber-500/10 border-amber-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                            <Activity className={`w-3.5 h-3.5 ${latestAdherence >= 80 ? 'text-emerald-600' : latestAdherence >= 60 ? 'text-amber-600' : 'text-red-600'}`} />
                            <span className={`text-[10px] font-bold uppercase ${latestAdherence >= 80 ? 'text-emerald-700' : latestAdherence >= 60 ? 'text-amber-700' : 'text-red-700'}`}>{latestAdherence}% {t({ es: 'Adherencia', en: 'Adherence' })}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── SECTION: MENU MATRIX ── */}
            {activeSection === 'captura' && <CapturePanel form={F02} />}

            {menuLive && activeSection === 'menu' && <MenuMatrixPanel />}
            {activeSection === 'menu' && (
                <SectionCard title={t({ es: 'Matriz de menú semanal', en: 'Weekly Menu Matrix' })} icon={ClipboardList} subtitle={`${selectedResident.name} -- ${t(selectedResident.dietType)}${t({ es: '', en: ' diet' })}`}>
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="border-b hairline">
                                    <th className="text-left py-2 px-3 font-semibold text-brand-muted">{t({ es: 'Día', en: 'Day' })}</th>
                                    {['breakfast', 'lunch', 'dinner', 'snacks'].map(mealKey => (
                                        <th key={mealKey} className="text-center py-2 px-3 font-semibold text-brand-muted">
                                            <div className="flex items-center justify-center gap-1">{t(MEAL_TYPE_LABELS[mealKey])}</div>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {data.menuMatrix.map((row, i) => (
                                    <tr key={i} className="border-b hairline hover:bg-white/40">
                                        <td className="py-2 px-3 font-semibold text-brand-dark text-[11px]">{t(row.day)}</td>
                                        {['breakfast', 'lunch', 'dinner', 'snacks'].map(mealKey => {
                                            const meal = row[mealKey]
                                            const st = MEAL_STATUS[meal.status]
                                            return (
                                                <td key={mealKey} className="py-1.5 px-2 text-center">
                                                    <button
                                                        onClick={() => setSelectedMeal({ ...meal, day: row.day, mealType: mealKey })}
                                                        className="w-full p-2 glass-panel glass-hover cursor-pointer text-left"
                                                    >
                                                        <p className="text-[11px] font-medium text-brand-dark line-clamp-1">{t(meal.meal)}</p>
                                                        <div className="flex items-center justify-between mt-1">
                                                            <span className="text-[9px] text-brand-muted">{meal.calories} kcal</span>
                                                            <span className={`text-[9px] font-bold uppercase px-1 py-0.5 rounded-full ${st.bg}`}>{t(st.label)}</span>
                                                        </div>
                                                    </button>
                                                </td>
                                            )
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="flex gap-3 mt-3 flex-wrap text-[10px] text-brand-muted">
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> {t({ es: 'Validado', en: 'Validated' })}</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> {t({ es: 'Pendiente de revisión', en: 'Pending review' })}</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> {t({ es: 'Conflicto de restricción', en: 'Restriction conflict' })}</span>
                        <span className="ml-auto">{t({ es: 'Haz clic en cualquier comida para ver el detalle nutricional completo', en: 'Click any meal for full nutritional detail' })}</span>
                    </div>
                </SectionCard>
            )}

            {/* ── SECTION: RESTRICTIONS ── */}
            {menuLive && activeSection === 'restrictions' && <MenuMatrixPanel />}
            {activeSection === 'restrictions' && (
                <SectionCard title={t({ es: 'Validador cruzado de restricciones', en: 'Restriction Cross-Validator' })} icon={ShieldCheck} subtitle={`${selectedResident.name} -- ${t({ es: 'restricciones dietéticas y verificación de alérgenos', en: 'dietary restrictions and allergen checks' })}`}>
                    {data.restrictions.length === 0 || data.restrictions[0].severity === 'none' ? (
                        <div className="text-center py-8">
                            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                            <p className="text-sm font-medium text-brand-dark">{t({ es: 'No se identificaron restricciones dietéticas', en: 'No dietary restrictions identified' })}</p>
                            <p className="text-xs text-brand-muted mt-1">{data.restrictions[0]?.notes ? t(data.restrictions[0].notes) : t({ es: 'Este paciente no tiene alergias ni restricciones conocidas.', en: 'This resident has no known allergies or restrictions.' })}</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {data.restrictions.map(r => {
                                const ackKey = 'restr:' + selectedResident.id + ':' + r.id
                                return (
                                    <div
                                        key={r.id}
                                        onClick={() => setSelectedRestriction(r)}
                                        className={`p-4 rounded-2xl border cursor-pointer glass-hover ${r.severity === 'critical' ? 'border-red-500/20 bg-red-500/10' : r.severity === 'high' ? 'border-amber-500/20 bg-amber-500/10' : 'hairline bg-white/40'}`}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                <AlertTriangle className={`w-4 h-4 ${r.severity === 'critical' ? 'text-red-500' : r.severity === 'high' ? 'text-amber-500' : 'text-gray-400'}`} />
                                                <span className="text-sm font-semibold text-brand-dark">{t(r.allergen)}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {acknowledgedItems[ackKey] && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                                                <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full border ${r.severity === 'critical' ? 'bg-red-500/10 text-red-700 border-red-500/20' : r.severity === 'high' ? 'bg-amber-500/10 text-amber-700 border-amber-500/20' : 'bg-blue-500/10 text-blue-700 border-blue-500/20'}`}>
                                                    {t(SEVERITY_LABELS[r.severity] || r.severity)}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap gap-1 mb-2">
                                            {r.items.map((item, j) => (
                                                <span key={j} className="text-[10px] px-1.5 py-0.5 glass-chip text-brand-muted">{t(ITEM_LABELS[item] || item)}</span>
                                            ))}
                                        </div>
                                        <p className="text-xs text-brand-muted line-clamp-2">{t(r.notes)}</p>
                                        <div className="flex items-center justify-between mt-2">
                                            <span className="text-[10px] text-brand-muted">{t({ es: 'Última revisión:', en: 'Last reviewed:' })} {r.lastReviewed}</span>
                                            <ChevronRight className="w-4 h-4 text-gray-300" />
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </SectionCard>
            )}

            {/* ── SECTION: MEAL ADHERENCE ── */}
            {activeSection === 'adherence' && (
                <div className="space-y-6">
                    <SectionCard title={t({ es: 'Seguimiento de adherencia alimentaria', en: 'Meal Adherence Tracker' })} icon={BarChart3} subtitle={`${selectedResident.name} -- ${t({ es: '% de comidas prescritas consumidas', en: '% of prescribed meals consumed' })}`}>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data.mealAdherence} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="week" tick={{ fontSize: 10 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 10 }} stroke="#9ca3af" domain={[0, 100]} />
                                    <Tooltip contentStyle={{ fontSize: 11, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={(v) => [v + '%']} />
                                    <Legend wrapperStyle={{ fontSize: 10 }} />
                                    <ReferenceLine y={80} stroke="#d97706" strokeDasharray="4 4" label={{ value: t({ es: 'Meta mínima 80%', en: 'Min Target 80%' }), fontSize: 9, fill: '#d97706', position: 'right' }} />
                                    <Bar dataKey="breakfast" fill="#2FD4C6" name={t(MEAL_TYPE_LABELS.breakfast)} radius={[3, 3, 0, 0]} />
                                    <Bar dataKey="lunch" fill="#5B8DE5" name={t(MEAL_TYPE_LABELS.lunch)} radius={[3, 3, 0, 0]} />
                                    <Bar dataKey="dinner" fill="#8B3FD9" name={t(MEAL_TYPE_LABELS.dinner)} radius={[3, 3, 0, 0]} />
                                    <Bar dataKey="snacks" fill="#6E2CA5" name={t(MEAL_TYPE_LABELS.snacks)} radius={[3, 3, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Tendencia de adherencia general', en: 'Overall Adherence Trend' })} icon={TrendingUp} subtitle={t({ es: 'Adherencia combinada a lo largo del tiempo', en: 'Combined meal adherence over time' })}>
                        <div className="h-48">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={data.mealAdherence} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="week" tick={{ fontSize: 10 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 10 }} stroke="#9ca3af" domain={[0, 100]} />
                                    <Tooltip contentStyle={{ fontSize: 11, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={(v) => [v + '%', t({ es: 'General', en: 'Overall' })]} />
                                    <ReferenceLine y={80} stroke="#d97706" strokeDasharray="4 4" />
                                    <Line type="monotone" dataKey="overall" stroke="#8B3FD9" strokeWidth={2} dot={{ r: 4, fill: '#8B3FD9' }} name={t({ es: 'General %', en: 'Overall %' })} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                        <p className="text-[11px] text-brand-muted mt-2">{t({ es: 'Adherencia basada en las tasas de consumo de comidas confirmadas por enfermería. Por debajo de 80% se activa un seguimiento.', en: 'Adherence based on nursing-confirmed meal consumption rates. Below 80% triggers follow-up.' })}</p>
                    </SectionCard>
                </div>
            )}

            {/* ── SECTION: FEEDBACK ── */}
            {activeSection === 'feedback' && (
                <SectionCard title={t({ es: 'Registro de retroalimentación poscomida', en: 'Post-Meal Feedback Log' })} icon={MessageSquare} subtitle={`${selectedResident.name} -- ${data.feedback.length} ${t({ es: 'registros', en: 'entries' })}`}>
                    <div className="space-y-2">
                        {data.feedback.map(f => {
                            const style = FEEDBACK_STYLE[f.type] || FEEDBACK_STYLE.neutral
                            const FIcon = style.icon
                            return (
                                <div
                                    key={f.id}
                                    onClick={() => setSelectedFeedback(f)}
                                    className={`p-3 rounded-2xl border cursor-pointer glass-hover ${style.bg}`}
                                >
                                    <div className="flex items-start gap-3">
                                        <FIcon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${style.iconColor}`} />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-[10px] font-semibold text-brand-muted">{f.date} -- {t(f.meal)}</span>
                                                <span className="text-[10px] font-semibold text-brand-dark">{t(f.dish)}</span>
                                                <span className={`text-[9px] font-bold uppercase px-1 py-0.5 rounded-full border ${f.type === 'positive' ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20' : f.type === 'negative' ? 'bg-red-500/10 text-red-700 border-red-500/20' : f.type === 'request' ? 'bg-blue-500/10 text-blue-700 border-blue-500/20' : 'bg-gray-500/10 text-gray-600 border-gray-500/20'}`}>{t(FEEDBACK_TYPE_LABELS[f.type] || f.type)}</span>
                                            </div>
                                            <p className="text-xs text-brand-muted mt-1 line-clamp-2">{t(f.feedback)}</p>
                                            {f.response && <p className="text-[10px] text-blue-600 mt-1 line-clamp-1">{t({ es: 'Respuesta:', en: 'Response:' })} {t(f.response)}</p>}
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0 mt-0.5" />
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </SectionCard>
            )}

            {/* ── SECTION: EVOLUTION ── */}
            {activeSection === 'evolution' && (
                <div className="space-y-6">
                    <SectionCard title={t({ es: 'Evolución nutricional', en: 'Nutritional Evolution' })} icon={Scale} subtitle={`${selectedResident.name} -- ${t({ es: 'peso, IMC, apetito y seguimiento calórico', en: 'weight, BMI, appetite, and caloric tracking' })}`}>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={data.evolution} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="period" tick={{ fontSize: 10 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 10 }} stroke="#9ca3af" />
                                    <Tooltip contentStyle={{ fontSize: 11, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} labelFormatter={(label, payload) => {
                                        const item = payload?.[0]?.payload
                                        return item?.date ? label + ' | ' + item.date : label
                                    }} />
                                    <Legend wrapperStyle={{ fontSize: 10 }} />
                                    <Line type="monotone" dataKey="weight" stroke="#8B3FD9" strokeWidth={2} name={t({ es: 'Peso (kg)', en: 'Weight (kg)' })} dot={{ r: 4 }} />
                                    <Line type="monotone" dataKey="bmi" stroke="#2FD4C6" strokeWidth={2} name={t({ es: 'IMC', en: 'BMI' })} dot={{ r: 4 }} />
                                    <Line type="monotone" dataKey="appetite" stroke="#5B8DE5" strokeWidth={2} name={t({ es: 'Apetito (/10)', en: 'Appetite (/10)' })} dot={{ r: 4 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Línea de tiempo de evaluaciones', en: 'Assessment Timeline' })} icon={FileText} subtitle={t({ es: 'Haz clic en cualquier evaluación para ver la instantánea nutricional completa', en: 'Click any assessment for full nutritional snapshot' })}>
                        <div className="space-y-2">
                            {data.evolution.map((ev, i) => {
                                const prevWeight = i > 0 ? data.evolution[i - 1].weight : ev.weight
                                const wChange = ev.weight - prevWeight
                                return (
                                    <div
                                        key={i}
                                        onClick={() => setSelectedEvolution(ev)}
                                        className="flex items-center gap-3 p-3 glass-panel glass-hover cursor-pointer group"
                                    >
                                        <div className="w-10 h-10 rounded-lg bg-brand-primary/10 flex items-center justify-center text-brand-primary font-bold text-xs flex-shrink-0">
                                            {ev.period}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-semibold text-brand-dark">{ev.date}</span>
                                                <span className="text-[10px] text-brand-muted">{ev.weight}kg | {t({ es: 'IMC', en: 'BMI' })} {ev.bmi} | {ev.calories} kcal | {ev.protein}g {t({ es: 'proteína', en: 'protein' })}</span>
                                            </div>
                                            <p className="text-xs text-brand-muted line-clamp-1 mt-0.5">{t(ev.notes)}</p>
                                        </div>
                                        {i > 0 && (
                                            <div className="flex items-center gap-1 flex-shrink-0">
                                                {wChange < 0 ? <TrendingDown className="w-3.5 h-3.5 text-amber-500" /> : wChange > 0 ? <TrendingUp className="w-3.5 h-3.5 text-emerald-500" /> : <Activity className="w-3.5 h-3.5 text-gray-400" />}
                                                <span className={`text-[10px] font-semibold ${wChange < 0 ? 'text-amber-600' : wChange > 0 ? 'text-emerald-600' : 'text-gray-400'}`}>
                                                    {wChange > 0 ? '+' : ''}{wChange.toFixed(1)}kg
                                                </span>
                                            </div>
                                        )}
                                        <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                )
                            })}
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* ── SECTION: SHOPPING LIST ── */}
            {menuLive && activeSection === 'shopping' && <ShoppingListPanel />}
            {activeSection === 'shopping' && (
                <SectionCard title={t({ es: 'Lista de compras del centro', en: 'Facility Shopping List' })} icon={ShoppingCart} subtitle={t({ es: 'Lista semanal optimizada -- todos los pacientes combinados', en: 'Weekly optimized list -- all residents combined' })}>
                    {(() => {
                        const categories = [...new Set(SHOPPING_LIST.map(i => i.category))]
                        return (
                            <div className="space-y-4">
                                {categories.map(cat => (
                                    <div key={cat}>
                                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t(SHOP_CATEGORY_LABELS[cat] || cat)}</p>
                                        <div className="space-y-1.5">
                                            {SHOPPING_LIST.filter(i => i.category === cat).map((item, j) => (
                                                <div key={j} className="flex items-center gap-3 p-2.5 rounded-xl bg-white/40 border hairline">
                                                    <Circle className={`w-2.5 h-2.5 fill-current flex-shrink-0 ${item.status === 'stocked' ? 'text-emerald-500' : item.priority === 'critical' ? 'text-red-500' : item.priority === 'high' ? 'text-amber-500' : 'text-blue-400'}`} />
                                                    <span className="text-sm font-medium text-brand-dark flex-1">{t(item.item)}</span>
                                                    <span className="text-xs text-brand-muted">{t(item.qty)}</span>
                                                    <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full border ${item.status === 'stocked' ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20' : item.priority === 'critical' ? 'bg-red-500/10 text-red-700 border-red-500/20' : 'bg-amber-500/10 text-amber-700 border-amber-500/20'}`}>
                                                        {item.status === 'stocked' ? t({ es: 'En stock', en: 'In Stock' }) : t(PRIORITY_LABELS[item.priority] || item.priority)}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                                <div className="flex justify-between items-center pt-3 border-t hairline">
                                    <p className="text-[10px] text-brand-muted">
                                        {SHOPPING_LIST.filter(i => i.status === 'needed').length} {t({ es: 'artículos por surtir', en: 'items needed' })} -- {SHOPPING_LIST.filter(i => i.status === 'stocked').length} {t({ es: 'en stock', en: 'in stock' })}
                                    </p>
                                    <div className="flex gap-2">
                                        <button className="text-xs font-semibold glass-btn text-brand-dark px-3 py-1.5">{t({ es: 'Exportar CSV', en: 'Export CSV' })}</button>
                                        <button className="btn-primary text-xs font-semibold px-3 py-1.5">{t({ es: 'Generar pedido', en: 'Generate Order' })}</button>
                                    </div>
                                </div>
                            </div>
                        )
                    })()}
                </SectionCard>
            )}

            {/* ── MODALS ── */}
            {selectedMeal && (
                <Modal onClose={() => setSelectedMeal(null)}>
                    <MealDetailModal
                        meal={selectedMeal}
                        resident={selectedResident.name}
                        residentId={selectedResident.id}
                        notes={clinicalNotes['meal:' + selectedResident.id + ':' + selectedMeal.day.en + ':' + selectedMeal.mealType] || []}
                        onAddNote={(text) => handleAddNote('meal:' + selectedResident.id + ':' + selectedMeal.day.en + ':' + selectedMeal.mealType, text)}
                        onClose={() => setSelectedMeal(null)}
                    />
                </Modal>
            )}
            {selectedRestriction && (
                <Modal onClose={() => setSelectedRestriction(null)}>
                    <RestrictionDetailModal
                        restriction={selectedRestriction}
                        resident={selectedResident.name}
                        residentId={selectedResident.id}
                        notes={clinicalNotes['restr:' + selectedResident.id + ':' + selectedRestriction.id] || []}
                        acknowledgedAt={acknowledgedItems['restr:' + selectedResident.id + ':' + selectedRestriction.id] || null}
                        onAddNote={(text) => handleAddNote('restr:' + selectedResident.id + ':' + selectedRestriction.id, text)}
                        onAcknowledge={() => handleAcknowledge('restr:' + selectedResident.id + ':' + selectedRestriction.id)}
                        onClose={() => setSelectedRestriction(null)}
                    />
                </Modal>
            )}
            {selectedFeedback && (
                <Modal onClose={() => setSelectedFeedback(null)}>
                    <FeedbackDetailModal
                        entry={selectedFeedback}
                        resident={selectedResident.name}
                        residentId={selectedResident.id}
                        notes={clinicalNotes['fb:' + selectedResident.id + ':' + selectedFeedback.id] || []}
                        onAddNote={(text) => handleAddNote('fb:' + selectedResident.id + ':' + selectedFeedback.id, text)}
                        onClose={() => setSelectedFeedback(null)}
                    />
                </Modal>
            )}
            {selectedEvolution && (
                <Modal onClose={() => setSelectedEvolution(null)}>
                    <EvolutionDetailModal
                        entry={selectedEvolution}
                        resident={selectedResident.name}
                        caloricTarget={selectedResident.caloricTarget}
                        onClose={() => setSelectedEvolution(null)}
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
                                        <span className="text-[10px] text-brand-muted flex items-center gap-1"><Users className="w-3 h-3" /> {profile.residentsManaged} {t({ es: 'pacientes', en: 'residents' })}</span>
                                    </div>
                                </div>
                                <button onClick={() => setEditingProfile(true)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium glass-btn rounded-xl text-brand-dark">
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

function Modal({ onClose, children }) {
    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" onClick={onClose}>
            <div className="absolute inset-0 bg-brand-dark/30 backdrop-blur-sm" />
            <div className="relative glass-modal w-full max-w-lg max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()} style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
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
        setText(''); setShowForm(false); setJustSaved(true)
        setTimeout(() => setJustSaved(false), 2500)
    }
    return (
        <div>
            <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">
                {t({ es: 'Notas clínicas', en: 'Clinical Notes' })} {notes.length > 0 && <span className="text-brand-primary">({notes.length})</span>}
            </p>
            {notes.length > 0 && (
                <div className="space-y-2 mb-3">
                    {notes.map((note, i) => (
                        <div key={i} className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                            <div className="flex items-start gap-2">
                                <FileText className="w-3.5 h-3.5 text-purple-500 mt-0.5 flex-shrink-0" />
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
                <div className="p-3 rounded-xl bg-white/40 border hairline text-center mb-3"><p className="text-xs text-brand-muted">{t({ es: 'Aún no se han agregado notas clínicas', en: 'No clinical notes added yet' })}</p></div>
            )}
            {showForm && (
                <div className="p-3 rounded-xl bg-white/40 border hairline space-y-2 mb-3" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                    <textarea autoFocus rows={3} value={text} onChange={e => setText(e.target.value)}
                        className="w-full px-3 py-2 text-sm glass-input focus:outline-none resize-none text-brand-dark placeholder-brand-muted/50"
                        placeholder={t({ es: 'Escribe una observación dietética, modificación de comida o nota de seguimiento...', en: 'Enter dietary observation, meal modification, or follow-up note...' })} />
                    <div className="flex items-center gap-2 justify-end">
                        <button onClick={() => { setShowForm(false); setText('') }} className="px-3 py-1.5 text-xs font-medium text-brand-muted hover:text-brand-dark transition-colors rounded-xl">{t({ es: 'Cancelar', en: 'Cancel' })}</button>
                        <button onClick={handleSave} disabled={!text.trim()} className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold ${text.trim() ? 'btn-primary' : 'rounded-xl bg-black/[0.08] text-gray-400 cursor-not-allowed'}`}>
                            <Send className="w-3 h-3" /> {t({ es: 'Guardar nota', en: 'Save Note' })}
                        </button>
                    </div>
                </div>
            )}
            {justSaved && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2 mb-3" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    <p className="text-xs font-medium text-emerald-700">{t({ es: 'Nota clínica guardada correctamente', en: 'Clinical note saved successfully' })}</p>
                </div>
            )}
            <button onClick={() => setShowForm(true)} disabled={showForm} className={`w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-colors ${showForm ? 'bg-white/30 text-gray-400 border border-white/50 cursor-default' : 'glass-btn text-brand-dark'}`}>
                <Plus className="w-3.5 h-3.5" /> {t({ es: 'Agregar nota clínica', en: 'Add Clinical Note' })}
            </button>
        </div>
    )
}

function MetricBox({ label, value, color }) {
    const colors = {
        emerald: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700',
        amber: 'bg-amber-500/10 border-amber-500/20 text-amber-700',
        red: 'bg-red-500/10 border-red-500/20 text-red-700',
        gray: 'bg-gray-500/10 border-gray-500/20 text-gray-700',
        brand: 'bg-brand-primary/10 border-brand-primary/20 text-brand-primary',
        blue: 'bg-blue-500/10 border-blue-500/20 text-blue-700',
    }
    return (
        <div className={`p-3 rounded-2xl border text-center ${colors[color] || colors.gray}`}>
            <p className="text-[10px] uppercase font-semibold tracking-wider opacity-70">{label}</p>
            <p className="text-lg font-bold font-display mt-0.5">{value}</p>
        </div>
    )
}

/* ================================================================
   MODAL CONTENTS
   ================================================================ */

function MealDetailModal({ meal, resident, notes, onAddNote, onClose }) {
    const { t } = useLanguage()
    const MealIcon = MEAL_ICONS[meal.mealType] || Utensils
    const st = MEAL_STATUS[meal.status]
    const totalMacros = meal.protein + meal.carbs + meal.fat
    const proteinPct = totalMacros > 0 ? Math.round((meal.protein / totalMacros) * 100) : 0
    const carbsPct = totalMacros > 0 ? Math.round((meal.carbs / totalMacros) * 100) : 0
    const fatPct = totalMacros > 0 ? Math.round((meal.fat / totalMacros) * 100) : 0

    return (
        <div>
            <div className={`px-6 py-4 border-b flex items-center justify-between ${meal.status === 'conflict' ? 'bg-red-500/10 border-red-500/20' : meal.status === 'pending' ? 'bg-amber-500/10 border-amber-500/20' : 'bg-white/40 hairline'}`}>
                <div className="flex items-center gap-3">
                    <MealIcon className={`w-5 h-5 ${meal.status === 'conflict' ? 'text-red-500' : 'text-brand-accent'}`} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(meal.meal)}</h3>
                        <p className="text-[11px] text-brand-muted">{resident} -- {t(meal.day)} {t(MEAL_TYPE_LABELS[meal.mealType])}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${st.bg}`}>{t(st.label)}</span>
                    {meal.tags.map((tag, i) => (
                        <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 border border-blue-500/20">{t(TAG_LABELS[tag] || tag)}</span>
                    ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <MetricBox label={t({ es: 'Calorías', en: 'Calories' })} value={meal.calories + ' kcal'} color="brand" />
                    <MetricBox label={t({ es: 'Proteína', en: 'Protein' })} value={meal.protein + 'g'} color="emerald" />
                    <MetricBox label={t({ es: 'Carbohidratos', en: 'Carbs' })} value={meal.carbs + 'g'} color="amber" />
                    <MetricBox label={t({ es: 'Grasa', en: 'Fat' })} value={meal.fat + 'g'} color="red" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <MetricBox label={t({ es: 'Fibra', en: 'Fiber' })} value={meal.fiber + 'g'} color="blue" />
                    <MetricBox label={t({ es: 'Distribución macros', en: 'Macro Split' })} value={proteinPct + '/' + carbsPct + '/' + fatPct} color="gray" />
                </div>

                {/* Macro bar */}
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Distribución de macros', en: 'Macro Distribution' })}</p>
                    <div className="w-full h-4 rounded-full overflow-hidden flex">
                        <div className="bg-emerald-500 h-full" style={{ width: proteinPct + '%' }} title={t({ es: 'Proteína', en: 'Protein' }) + ' ' + proteinPct + '%'} />
                        <div className="bg-amber-400 h-full" style={{ width: carbsPct + '%' }} title={t({ es: 'Carbohidratos', en: 'Carbs' }) + ' ' + carbsPct + '%'} />
                        <div className="bg-red-400 h-full" style={{ width: fatPct + '%' }} title={t({ es: 'Grasa', en: 'Fat' }) + ' ' + fatPct + '%'} />
                    </div>
                    <div className="flex justify-between mt-1 text-[10px] text-brand-muted">
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> {t({ es: 'Proteína', en: 'Protein' })} {proteinPct}%</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400" /> {t({ es: 'Carbohidratos', en: 'Carbs' })} {carbsPct}%</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400" /> {t({ es: 'Grasa', en: 'Fat' })} {fatPct}%</span>
                    </div>
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Notas de la comida', en: 'Meal Notes' })}</p>
                    <div className={`p-3 rounded-xl border ${meal.status === 'conflict' ? 'bg-red-500/10 border-red-500/20' : 'bg-white/40 hairline'}`}>
                        <p className={`text-sm leading-relaxed ${meal.status === 'conflict' ? 'text-red-800' : 'text-brand-dark'}`}>{t(meal.notes)}</p>
                    </div>
                </div>

                {meal.conflictDetail && (
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                        <div className="flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="text-xs font-semibold text-red-700 uppercase tracking-wider">{t({ es: 'Detalle del conflicto', en: 'Conflict Detail' })}</p>
                                <p className="text-sm text-red-800 leading-relaxed mt-1">{t(meal.conflictDetail)}</p>
                            </div>
                        </div>
                    </div>
                )}

                <NoteSection notes={notes} onAddNote={onAddNote} />
            </div>
        </div>
    )
}

function RestrictionDetailModal({ restriction, resident, notes, acknowledgedAt, onAddNote, onAcknowledge, onClose }) {
    const { t } = useLanguage()
    return (
        <div>
            <div className={`px-6 py-4 border-b flex items-center justify-between ${restriction.severity === 'critical' ? 'bg-red-500/10 border-red-500/20' : restriction.severity === 'high' ? 'bg-amber-500/10 border-amber-500/20' : 'bg-white/40 hairline'}`}>
                <div className="flex items-center gap-3">
                    <ShieldCheck className={`w-5 h-5 ${restriction.severity === 'critical' ? 'text-red-500' : restriction.severity === 'high' ? 'text-amber-500' : 'text-brand-accent'}`} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(restriction.allergen)}</h3>
                        <p className="text-[11px] text-brand-muted">{resident} -- {t({ es: 'restricción dietética', en: 'dietary restriction' })}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${restriction.severity === 'critical' ? 'bg-red-500/10 text-red-700 border-red-500/20' : restriction.severity === 'high' ? 'bg-amber-500/10 text-amber-700 border-amber-500/20' : 'bg-blue-500/10 text-blue-700 border-blue-500/20'}`}>{t({ es: 'Severidad ', en: '' })}{t(SEVERITY_LABELS[restriction.severity] || restriction.severity)}{t({ es: '', en: ' severity' })}</span>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${restriction.status === 'active' ? 'bg-blue-500/10 text-blue-700 border-blue-500/20' : 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20'}`}>{t(RESTR_STATUS_LABELS[restriction.status] || restriction.status)}</span>
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Alimentos restringidos', en: 'Restricted Items' })}</p>
                    <div className="flex flex-wrap gap-1.5">
                        {restriction.items.map((item, i) => (
                            <span key={i} className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-700">{t(ITEM_LABELS[item] || item)}</span>
                        ))}
                    </div>
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Notas clínicas', en: 'Clinical Notes' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border hairline">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(restriction.notes)}</p>
                    </div>
                </div>

                <p className="text-[10px] text-brand-muted">{t({ es: 'Última revisión:', en: 'Last reviewed:' })} {restriction.lastReviewed}</p>

                <NoteSection notes={notes} onAddNote={onAddNote} />

                {acknowledgedAt && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-2" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm font-medium text-emerald-700">{t({ es: 'Restricción revisada y confirmada', en: 'Restriction reviewed and acknowledged' })}</p>
                            <p className="text-[10px] text-emerald-600 mt-0.5 flex items-center gap-1"><Clock className="w-3 h-3" /> {acknowledgedAt}</p>
                        </div>
                    </div>
                )}

                <button onClick={onAcknowledge} disabled={!!acknowledgedAt} className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold ${acknowledgedAt ? 'rounded-xl bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 cursor-default' : 'btn-primary'}`}>
                    <CheckCircle2 className="w-4 h-4" /> {acknowledgedAt ? t({ es: 'Confirmada', en: 'Acknowledged' }) : t({ es: 'Confirmar restricción', en: 'Acknowledge Restriction' })}
                </button>
            </div>
        </div>
    )
}

function FeedbackDetailModal({ entry, resident, notes, onAddNote, onClose }) {
    const { t } = useLanguage()
    const style = FEEDBACK_STYLE[entry.type] || FEEDBACK_STYLE.neutral
    const FIcon = style.icon

    return (
        <div>
            <div className="px-6 py-4 border-b bg-white/40 hairline flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <FIcon className={`w-5 h-5 ${style.iconColor}`} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(entry.dish)}</h3>
                        <p className="text-[11px] text-brand-muted">{resident} -- {entry.date} -- {t(entry.meal)}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${entry.type === 'positive' ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20' : entry.type === 'negative' ? 'bg-red-500/10 text-red-700 border-red-500/20' : entry.type === 'request' ? 'bg-blue-500/10 text-blue-700 border-blue-500/20' : 'bg-gray-500/10 text-gray-600 border-gray-500/20'}`}>{t(FEEDBACK_TYPE_LABELS[entry.type] || entry.type)}</span>
                    <span className="text-[10px] text-brand-muted">{t({ es: 'Reportado por:', en: 'Reported by:' })} {t(entry.reporter)}</span>
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Retroalimentación', en: 'Feedback' })}</p>
                    <div className={`p-3 rounded-xl border ${style.bg}`}>
                        <p className="text-sm text-brand-dark leading-relaxed">{t(entry.feedback)}</p>
                    </div>
                </div>

                {entry.response && (
                    <div>
                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Respuesta / acción tomada', en: 'Response / Action Taken' })}</p>
                        <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                            <p className="text-sm text-blue-800 leading-relaxed">{t(entry.response)}</p>
                        </div>
                    </div>
                )}

                {!entry.response && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-amber-800">{t({ es: 'Aún no se registra una respuesta. Agrega una nota clínica con tu acción de seguimiento.', en: 'No response recorded yet. Add a clinical note with your follow-up action.' })}</p>
                    </div>
                )}

                <NoteSection notes={notes} onAddNote={onAddNote} />
            </div>
        </div>
    )
}

function EvolutionDetailModal({ entry, resident, caloricTarget, onClose }) {
    const { t } = useLanguage()
    const caloriesPct = caloricTarget > 0 ? Math.round((entry.calories / caloricTarget) * 100) : 0

    return (
        <div>
            <div className="px-6 py-4 border-b bg-white/40 hairline flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Scale className="w-5 h-5 text-brand-accent" />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Evaluación nutricional', en: 'Nutritional Assessment' })} -- {entry.period}</h3>
                        <p className="text-[11px] text-brand-muted">{resident} -- {entry.date}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <MetricBox label={t({ es: 'Peso', en: 'Weight' })} value={entry.weight + ' kg'} color="brand" />
                    <MetricBox label={t({ es: 'IMC', en: 'BMI' })} value={entry.bmi.toString()} color={entry.bmi < 20 ? 'red' : entry.bmi < 25 ? 'emerald' : entry.bmi < 30 ? 'amber' : 'red'} />
                    <MetricBox label={t({ es: 'Apetito', en: 'Appetite' })} value={entry.appetite + '/10'} color={entry.appetite >= 7 ? 'emerald' : entry.appetite >= 5 ? 'amber' : 'red'} />
                    <MetricBox label={t({ es: 'Calorías', en: 'Calories' })} value={entry.calories + ' kcal'} color={caloriesPct >= 90 ? 'emerald' : caloriesPct >= 70 ? 'amber' : 'red'} />
                    <MetricBox label={t({ es: 'Proteína', en: 'Protein' })} value={entry.protein + 'g'} color="blue" />
                    <MetricBox label={t({ es: 'Meta cal.', en: 'Cal. Target' })} value={caloriesPct + '%'} color={caloriesPct >= 90 ? 'emerald' : caloriesPct >= 70 ? 'amber' : 'red'} />
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Notas de la evaluación', en: 'Assessment Notes' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border hairline">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(entry.notes)}</p>
                    </div>
                </div>
            </div>
        </div>
    )
}

function ProfileField({ icon: Icon, label, value, valueColor }) {
    return (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white/40 border hairline">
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
        { key: 'name', label: { es: 'Nombre completo', en: 'Full Name' }, type: 'text' }, { key: 'title', label: { es: 'Título / Rol', en: 'Title / Role' }, type: 'text' },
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
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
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
                <button onClick={() => onSave(form)} className="btn-primary flex items-center gap-2 px-5 py-2 text-sm font-semibold"><Save className="w-4 h-4" /> {t({ es: 'Guardar cambios', en: 'Save Changes' })}</button>
            </div>
        </div>
    )
}
