import { useState } from 'react'
import DashboardShell from '../components/DashboardShell'
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
    LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, ReferenceLine
} from 'recharts'
import {
    TrendingUp, TrendingDown, Users2, Scale, RefreshCcw, DollarSign,
    ChevronRight, X, Clock, CheckCircle2, Circle,
    ArrowUpRight, ArrowDownRight, Minus, FileText, Send, Plus,
    Calculator, PieChart as PieChartIcon, BarChart3, Wallet,
    Utensils, Stethoscope, Wrench, Briefcase,
    ShieldCheck, Info,
    ClipboardCheck, CircleDollarSign, Banknote,
    Activity, HeartPulse, Eye,
    CalendarDays, UserCircle, Users, GraduationCap, Mail, Phone,
    Building2, Globe, Pencil, Save
} from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { flags } from '../lib/config'
import FinancePanel from '../components/FinancePanel'
import FinanceWritePanel from '../components/FinanceWritePanel'

/* ================================================================
   DISPLAY-LABEL MAPS (logic keys stay primitive; labels resolve at render)
   ================================================================ */

const COMPLEXITY_LABELS = {
    'Muy Alto': { es: 'Muy Alto', en: 'Very High' },
    'Alto': { es: 'Alto', en: 'High' },
    'Medio': { es: 'Medio', en: 'Medium' },
    'Bajo': { es: 'Bajo', en: 'Low' },
}

const DEPT_LABELS = {
    'Personal Clínico': { es: 'Personal Clínico', en: 'Clinical Staff' },
    'Nutrición y Cocina': { es: 'Nutrición y Cocina', en: 'Nutrition & Kitchen' },
    'Servicios de Terapia': { es: 'Servicios de Terapia', en: 'Therapy Services' },
    'Administrative': { es: 'Administración', en: 'Administrative' },
    'Facilities': { es: 'Instalaciones', en: 'Facilities' },
}

const CYCLE_STATUS_LABELS = {
    completed: { es: 'Completado', en: 'Completed' },
    current: { es: 'Actual', en: 'Current' },
}

/* ================================================================
   FISCAL PERIOD CONTEXT
   ================================================================ */

const CURRENT_PERIOD = {
    month: { es: 'Marzo 2026', en: 'March 2026' },
    fiscalYear: 'FY2026',
    closingStatus: 'Open',
}

/* ================================================================
   KPI DATA WITH SPARKLINES
   ================================================================ */

const KPI_DATA = [
    {
        id: 'revenue', label: { es: 'Ingresos Mensuales', en: 'Monthly Revenue' }, value: 202000, previousValue: 198000,
        format: 'currency', sparkline: [185000, 188000, 192000, 195000, 198000, 202000],
        target: 200000, benchmark: 195000,
        detail: { es: 'Cuotas de residentes ($168,400), Subsidios gubernamentales ($22,600), Programas de actividades ($6,200), Otros ($4,800)', en: 'Resident fees ($168,400), Government subsidies ($22,600), Activity programs ($6,200), Other ($4,800)' },
        trend: { es: 'Los ingresos han crecido de forma constante a ~2% mensual. Los ingresos del Q1 FY2026 superaron el pronóstico en 1.8%. Renovación del subsidio gubernamental confirmada hasta diciembre de 2026.', en: 'Revenue has grown steadily at ~2% MoM. Q1 FY2026 revenue exceeded forecast by 1.8%. Government subsidy renewal confirmed through Dec 2026.' },
    },
    {
        id: 'costPerResident', label: { es: 'Costo por Residente/Día', en: 'Cost per Resident/Day' }, value: 121.30, previousValue: 122.80,
        format: 'currency-decimal', sparkline: [128.50, 126.20, 124.80, 123.50, 122.80, 121.30],
        target: 118.00, benchmark: 125.00,
        detail: { es: 'Clínico ($42.50), Nutrición ($18.20), Terapia ($14.50), Admin ($21.80), Instalaciones ($24.30)', en: 'Clinical ($42.50), Nutrition ($18.20), Therapy ($14.50), Admin ($21.80), Facilities ($24.30)' },
        trend: { es: 'El programa de optimización de costos reduce el gasto ~$1.50/residente/día al mes. Las mejoras de eficiencia en cocina y en la programación de terapias impulsan la reducción.', en: 'Cost optimization program reducing spend by ~$1.50/resident/day per month. Kitchen efficiency gains and therapy scheduling improvements driving reduction.' },
    },
    {
        id: 'margin', label: { es: 'Margen Operativo', en: 'Operating Margin' }, value: 13.4, previousValue: 13.1,
        format: 'percent', sparkline: [12.4, 12.2, 11.5, 13.8, 13.1, 13.4],
        target: 15.0, benchmark: 12.0,
        detail: { es: 'Ingresos: $202,000 | Costos: $175,000 | Utilidad operativa: $27,000', en: 'Revenue: $202,000 | Costs: $175,000 | Operating profit: $27,000' },
        trend: { es: 'El margen se recupera tras la caída de diciembre (costos de personal por temporada). En camino a la meta de 15% para el Q3 si continúa la reducción de costos.', en: 'Margin recovering after Dec dip (holiday staffing costs). On track for 15% target by Q3 if cost reduction continues.' },
    },
    {
        id: 'occupancy', label: { es: 'Tasa de Ocupación de Camas', en: 'Bed Occupancy Rate' }, value: 92.5, previousValue: 90.0,
        format: 'percent', sparkline: [85.0, 87.5, 87.5, 90.0, 90.0, 92.5],
        target: 95.0, benchmark: 88.0,
        detail: { es: '37 de 40 camas ocupadas. 2 admisiones pendientes (est. 15 y 22 de abril). 1 egreso planeado (30 de abril).', en: '37 of 40 beds occupied. 2 admissions pending (est. Apr 15 & Apr 22). 1 discharge planned (Apr 30).' },
        trend: { es: 'La ocupación va al alza desde 85% en octubre. Dos nuevas admisiones la llevarían a 97.5% si se confirman. La lista de espera tiene 4 solicitantes.', en: 'Occupancy trending up from 85% in Oct. Two new admissions will push to 97.5% if confirmed. Waitlist has 4 applicants.' },
    },
    {
        id: 'cashflow', label: { es: 'Posición Neta de Efectivo', en: 'Net Cash Position' }, value: 84500, previousValue: 78200,
        format: 'currency', sparkline: [62000, 68000, 71500, 75000, 78200, 84500],
        target: 90000, benchmark: 60000,
        detail: { es: 'Efectivo operativo: $84,500 | Por cobrar: $18,200 | Por pagar: $12,400 | Fondo de reserva: $45,000', en: 'Operating cash: $84,500 | Receivable: $18,200 | Payable: $12,400 | Reserve fund: $45,000' },
        trend: { es: 'La posición de efectivo mejora. Todas las cuentas por cobrar están al corriente (<30 días). El fondo de reserva cubre 3.2 meses de gastos operativos; la meta es 4 meses.', en: 'Cash position improving. All receivables current (<30 days). Reserve fund at 3.2 months of operating expenses -- target is 4 months.' },
    },
    {
        id: 'collections', label: { es: 'Tasa de Cobro', en: 'Collection Rate' }, value: 97.2, previousValue: 96.8,
        format: 'percent', sparkline: [94.5, 95.2, 96.0, 96.5, 96.8, 97.2],
        target: 98.0, benchmark: 95.0,
        detail: { es: 'Total facturado: $207,800 | Cobrado: $202,000 | Pendiente: $5,800 (2 familias >30 días)', en: 'Total billed: $207,800 | Collected: $202,000 | Outstanding: $5,800 (2 families >30 days)' },
        trend: { es: 'La tasa de cobro mejora. Se da seguimiento a dos cuentas pendientes. Se ofreció un plan de pagos a la Familia Rodríguez ($3,200 pendientes).', en: 'Collection rate improving. Two outstanding accounts being followed up. Payment plan offered to Familia Rodriguez ($3,200 outstanding).' },
    },
]

/* ================================================================
   P&L STATEMENT DATA
   ================================================================ */

const PNL_MONTHLY = [
    { month: 'Oct', revenue: 185000, clinicalStaff: 64750, nutrition: 27750, therapy: 22200, admin: 33300, facilities: 14000, profit: 23000 },
    { month: 'Nov', revenue: 188000, clinicalStaff: 65800, nutrition: 28200, therapy: 22560, admin: 33840, facilities: 14600, profit: 23000 },
    { month: 'Dec', revenue: 192000, clinicalStaff: 67200, nutrition: 28800, therapy: 23040, admin: 34560, facilities: 16400, profit: 22000 },
    { month: 'Jan', revenue: 195000, clinicalStaff: 66300, nutrition: 29250, therapy: 23400, admin: 33150, facilities: 15600, profit: 27300 },
    { month: 'Feb', revenue: 198000, clinicalStaff: 67320, nutrition: 29700, therapy: 23760, admin: 33660, facilities: 17560, profit: 26000 },
    { month: 'Mar', revenue: 202000, clinicalStaff: 68680, nutrition: 30300, therapy: 24240, admin: 32320, facilities: 19460, profit: 27000 },
]

const PNL_CATEGORIES = [
    { key: 'clinicalStaff', label: { es: 'Personal Clínico', en: 'Clinical Staff' }, icon: Stethoscope, color: '#8B3FD9' },
    { key: 'nutrition', label: { es: 'Nutrición y Cocina', en: 'Nutrition & Kitchen' }, icon: Utensils, color: '#2FD4C6' },
    { key: 'therapy', label: { es: 'Servicios de Terapia', en: 'Therapy Services' }, icon: HeartPulse, color: '#5B8DE5' },
    { key: 'admin', label: { es: 'Administración', en: 'Administrative' }, icon: Briefcase, color: '#6E2CA5' },
    { key: 'facilities', label: { es: 'Instalaciones y Mantenimiento', en: 'Facilities & Maintenance' }, icon: Wrench, color: '#241452' },
]

const REVENUE_BREAKDOWN = [
    { source: { es: 'Cuotas de Residentes', en: 'Resident Fees' }, amount: 168400, percent: 83.4, color: '#8B3FD9' },
    { source: { es: 'Subsidios Gubernamentales', en: 'Government Subsidies' }, amount: 22600, percent: 11.2, color: '#2FD4C6' },
    { source: { es: 'Programas de Actividades', en: 'Activity Programs' }, amount: 6200, percent: 3.1, color: '#5B8DE5' },
    { source: { es: 'Otros Ingresos', en: 'Other Revenue' }, amount: 4800, percent: 2.3, color: '#6E2CA5' },
]

/* ================================================================
   COST PER RESIDENT DATA
   ================================================================ */

const COST_BREAKDOWN = [
    { category: { es: 'Personal Clínico', en: 'Clinical Staff' }, daily: 42.50, percent: 35.0, monthly: 56100, icon: Stethoscope, color: '#8B3FD9', detail: { es: 'Enfermería ($28,400), Médicos ($15,200), Especialistas ($12,500)', en: 'Nursing ($28,400), Doctors ($15,200), Specialists ($12,500)' } },
    { category: { es: 'Nutrición y Cocina', en: 'Nutrition / Kitchen' }, daily: 18.20, percent: 15.0, monthly: 24024, icon: Utensils, color: '#2FD4C6', detail: { es: 'Alimentos ($14,200), Personal de cocina ($7,800), Suplementos ($2,024)', en: 'Raw food ($14,200), Kitchen staff ($7,800), Supplements ($2,024)' } },
    { category: { es: 'Servicios de Terapia', en: 'Therapy Services' }, daily: 14.50, percent: 12.0, monthly: 19140, icon: HeartPulse, color: '#5B8DE5', detail: { es: 'Fisioterapia ($8,400), Psicología ($5,600), Actividades ($5,140)', en: 'Physiotherapy ($8,400), Psychology ($5,600), Activities ($5,140)' } },
    { category: { es: 'Administración', en: 'Administrative' }, daily: 21.80, percent: 18.0, monthly: 28776, icon: Briefcase, color: '#6E2CA5', detail: { es: 'Dirección ($12,000), RH ($5,200), TI ($4,800), Seguros ($6,776)', en: 'Management ($12,000), HR ($5,200), IT ($4,800), Insurance ($6,776)' } },
    { category: { es: 'Instalaciones', en: 'Facilities' }, daily: 24.30, percent: 20.0, monthly: 32076, icon: Wrench, color: '#241452', detail: { es: 'Servicios ($11,200), Mantenimiento ($8,400), Equipo ($5,600), Limpieza ($6,876)', en: 'Utilities ($11,200), Maintenance ($8,400), Equipment ($5,600), Cleaning ($6,876)' } },
]

const COST_TREND = [
    { month: 'Oct', total: 128.50 },
    { month: 'Nov', total: 126.20 },
    { month: 'Dec', total: 124.80 },
    { month: 'Jan', total: 123.50 },
    { month: 'Feb', total: 122.80 },
    { month: 'Mar', total: 121.30 },
]

const RESIDENT_COST_COMPARISON = [
    { name: 'Elena Rodriguez', room: '101', dailyCost: 138.50, complexity: 'Alto', factors: { es: 'Manejo de diabetes, dieta especializada, fisioterapia diaria', en: 'Diabetes management, specialized diet, daily physio' }, trend: 'down' },
    { name: 'Carlos Mendez', room: '102', dailyCost: 142.80, complexity: 'Alto', factors: { es: 'Hidroterapia 3x/semana, medicamentos para artritis, mantenimiento de andadera', en: 'Aquatherapy 3x/week, arthritis medications, walker maintenance' }, trend: 'estable' },
    { name: 'María Silva', room: '103', dailyCost: 155.20, complexity: 'Muy Alto', factors: { es: 'Tratamiento de depresión, necesidad de apoyo 1:1, manejo del dolor', en: 'Depression treatment, 1:1 support needs, pain management' }, trend: 'up' },
    { name: 'Jorge Gutierrez', room: '104', dailyCost: 108.40, complexity: 'Bajo', factors: { es: 'Condición estable, necesidades mínimas de terapia', en: 'Stable condition, minimal therapy needs' }, trend: 'estable' },
    { name: 'Ana Morales', room: '105', dailyCost: 112.60, complexity: 'Bajo', factors: { es: 'Independiente en la mayoría de las AVD, solo programas sociales', en: 'Independent in most ADLs, social programs only' }, trend: 'down' },
    { name: 'Roberto Díaz', room: '106', dailyCost: 128.90, complexity: 'Medio', factors: { es: 'Programa de control de peso, monitoreo dietético', en: 'Weight management program, dietary monitoring' }, trend: 'down' },
    { name: 'Isabel Fernandez', room: '107', dailyCost: 118.30, complexity: 'Medio', factors: { es: 'Necesidades moderadas de terapia, medicamentos estables', en: 'Moderate therapy needs, stable medications' }, trend: 'estable' },
    { name: 'Fernando López', room: '108', dailyCost: 105.80, complexity: 'Bajo', factors: { es: 'Independiente, mínima intervención clínica', en: 'Independent, minimal clinical intervention' }, trend: 'estable' },
]

/* ================================================================
   BUDGET VS ACTUAL DATA
   ================================================================ */

const BUDGET_VS_ACTUAL = [
    { dept: 'Personal Clínico', budget: 67000, actual: 68680, variance: 2.5, icon: Stethoscope, notes: { es: 'Tiempo extra por cobertura del turno nocturno (+$1,200). Un reemplazo por incapacidad (+$480).', en: 'Overtime for night shift coverage (+$1,200). One sick leave replacement (+$480).' }, items: [
        { line: { es: 'Salarios de Enfermería', en: 'Nursing Salaries' }, budget: 28000, actual: 28400 },
        { line: { es: 'Honorarios Médicos', en: 'Physician Fees' }, budget: 14800, actual: 15200 },
        { line: { es: 'Contratos de Especialistas', en: 'Specialist Contracts' }, budget: 12200, actual: 12580 },
        { line: { es: 'Prestaciones y Seguros', en: 'Benefits & Insurance' }, budget: 8000, actual: 8200 },
        { line: { es: 'Capacitación', en: 'Training' }, budget: 4000, actual: 4300 },
    ]},
    { dept: 'Nutrición y Cocina', budget: 29000, actual: 30300, variance: 4.5, icon: Utensils, notes: { es: 'Incremento en precios de alimentos (+$800). Requerimientos dietéticos especiales para nuevas admisiones (+$500).', en: 'Increase in food prices (+$800). Special dietary requirements for new admissions (+$500).' }, items: [
        { line: { es: 'Alimentos y Suministros', en: 'Food & Supplies' }, budget: 13800, actual: 14200 },
        { line: { es: 'Personal de Cocina', en: 'Kitchen Staff' }, budget: 7600, actual: 7800 },
        { line: { es: 'Suplementos Dietéticos', en: 'Dietary Supplements' }, budget: 1800, actual: 2024 },
        { line: { es: 'Mantenimiento de Equipo', en: 'Equipment Maintenance' }, budget: 2400, actual: 2476 },
        { line: { es: 'Dietas Especiales', en: 'Special Diets' }, budget: 3400, actual: 3800 },
    ]},
    { dept: 'Servicios de Terapia', budget: 24000, actual: 23760, variance: -1.0, icon: HeartPulse, notes: { es: 'Por debajo del presupuesto. Se canceló un bloque de sesiones de terapia por enfermedad de un residente.', en: 'Under budget. One therapy session block cancelled due to resident illness.' }, items: [
        { line: { es: 'Fisioterapia', en: 'Physiotherapy' }, budget: 8800, actual: 8400 },
        { line: { es: 'Psicología', en: 'Psychology' }, budget: 5800, actual: 5600 },
        { line: { es: 'Programas de Actividades', en: 'Activity Programs' }, budget: 5200, actual: 5140 },
        { line: { es: 'Equipo y Suministros', en: 'Equipment & Supplies' }, budget: 2200, actual: 2320 },
        { line: { es: 'Especialistas Externos', en: 'External Specialists' }, budget: 2000, actual: 2300 },
    ]},
    { dept: 'Administrative', budget: 33000, actual: 32320, variance: -2.1, icon: Briefcase, notes: { es: 'Por debajo del presupuesto. Contrato de TI renegociado con ahorro de $400/mes. Honorarios legales menores a lo esperado.', en: 'Under budget. IT contract renegotiated saving $400/month. Legal fees lower than expected.' }, items: [
        { line: { es: 'Salarios Administrativos', en: 'Administrative Salaries' }, budget: 12200, actual: 12000 },
        { line: { es: 'RH y Reclutamiento', en: 'HR & Recruitment' }, budget: 5400, actual: 5200 },
        { line: { es: 'TI y Software', en: 'IT & Software' }, budget: 5200, actual: 4800 },
        { line: { es: 'Primas de Seguros', en: 'Insurance Premiums' }, budget: 6800, actual: 6776 },
        { line: { es: 'Legal y Cumplimiento', en: 'Legal & Compliance' }, budget: 3400, actual: 3544 },
    ]},
    { dept: 'Facilities', budget: 19000, actual: 19460, variance: 2.4, icon: Wrench, notes: { es: 'Reparación de plomería de emergencia ($800). Mantenimiento programado de elevador ($400 sobre presupuesto).', en: 'Emergency plumbing repair ($800). Scheduled elevator maintenance ($400 over budget).' }, items: [
        { line: { es: 'Servicios', en: 'Utilities' }, budget: 10800, actual: 11200 },
        { line: { es: 'Mantenimiento y Reparaciones', en: 'Maintenance & Repairs' }, budget: 7600, actual: 8400 },
        { line: { es: 'Depreciación de Equipo', en: 'Equipment Depreciation' }, budget: 5400, actual: 5600 },
        { line: { es: 'Servicios de Limpieza', en: 'Cleaning Services' }, budget: 6400, actual: 6876 },
        { line: { es: 'Seguridad y Cumplimiento', en: 'Security & Compliance' }, budget: 1800, actual: 1884 },
    ]},
]

/* ================================================================
   ROI DATA
   ================================================================ */

const CYCLE_ROI = [
    {
        cycle: { es: 'Ciclo 1', en: 'Cycle 1' }, period: 'Oct 2025 - Jan 2026', status: 'completed',
        investment: 68000, wellbeingGain: 18, incidentsAvoided: 4, familySat: 88, roi: 12.4, costSavings: 8432,
        details: { es: 'El primer ciclo estableció las líneas base. Se evitaron 4 incidentes de caídas mediante modificaciones del entorno, con un ahorro estimado de $8,432 en traslados hospitalarios y responsabilidad civil.', en: 'First cycle established baselines. 4 fall incidents avoided through environment modifications saved an estimated $8,432 in hospital transfers and liability.' },
        breakdown: [
            { item: { es: 'Prevención de Caídas', en: 'Fall Prevention' }, saving: 4200, description: { es: '4 incidentes evitados a un costo promedio de $1,050', en: '4 incidents avoided at $1,050 avg cost' } },
            { item: { es: 'Readmisiones Reducidas', en: 'Reduced Readmissions' }, saving: 2800, description: { es: '1 hospitalización prevenida', en: '1 hospitalization prevented' } },
            { item: { es: 'Eficiencia del Personal', en: 'Staff Efficiency' }, saving: 1432, description: { es: 'La optimización de horarios ahorró 86 horas', en: 'Optimized scheduling saved 86 hours' } },
        ]
    },
    {
        cycle: { es: 'Ciclo 2', en: 'Cycle 2' }, period: 'Nov 2025 - Feb 2026', status: 'completed',
        investment: 72000, wellbeingGain: 22, incidentsAvoided: 6, familySat: 91, roi: 15.2, costSavings: 10944,
        details: { es: 'El ciclo con mejor desempeño. La coordinación integrada de cuidados redujo los incidentes en 33%. La satisfacción familiar alcanzó 91%.', en: 'Best performing cycle. Integrated care coordination reduced incidents by 33%. Family satisfaction reached 91%.' },
        breakdown: [
            { item: { es: 'Prevención de Caídas', en: 'Fall Prevention' }, saving: 5250, description: { es: '5 incidentes evitados a un costo promedio de $1,050', en: '5 incidents avoided at $1,050 avg cost' } },
            { item: { es: 'Optimización de Medicamentos', en: 'Medication Optimization' }, saving: 2400, description: { es: 'La revisión del cuadro básico ahorró $600/trimestre', en: 'Formulary review saved $600/quarter' } },
            { item: { es: 'Readmisiones Reducidas', en: 'Reduced Readmissions' }, saving: 2100, description: { es: '1 hospitalización prevenida', en: '1 hospitalization prevented' } },
            { item: { es: 'Eficiencia del Personal', en: 'Staff Efficiency' }, saving: 1194, description: { es: 'Las mejoras de procesos ahorraron 72 horas', en: 'Process improvements saved 72 hours' } },
        ]
    },
    {
        cycle: { es: 'Ciclo 3', en: 'Cycle 3' }, period: 'Dec 2025 - Mar 2026', status: 'current',
        investment: 70000, wellbeingGain: 20, incidentsAvoided: 5, familySat: 89, roi: 13.8, costSavings: 9660,
        details: { es: 'El ciclo actual muestra rendimientos sólidos. La regresión de María Silva es la principal preocupación: aumentó los costos de apoyo 1:1. La rápida mejoría de Roberto Díaz lo compensa.', en: 'Current cycle showing solid returns. Maria Silva regression is the main concern -- increased 1:1 support costs. Roberto Diaz rapid improvement offsetting.' },
        breakdown: [
            { item: { es: 'Prevención de Caídas', en: 'Fall Prevention' }, saving: 4200, description: { es: '4 incidentes evitados a un costo promedio de $1,050', en: '4 incidents avoided at $1,050 avg cost' } },
            { item: { es: 'Eficiencia en Nutrición', en: 'Nutrition Efficiency' }, saving: 1800, description: { es: 'Ahorros del programa de reducción de desperdicio', en: 'Waste reduction program savings' } },
            { item: { es: 'Readmisiones Reducidas', en: 'Reduced Readmissions' }, saving: 2100, description: { es: '1 hospitalización prevenida', en: '1 hospitalization prevented' } },
            { item: { es: 'Eficiencia del Personal', en: 'Staff Efficiency' }, saving: 1560, description: { es: 'La optimización de horarios ahorró 94 horas', en: 'Scheduling optimization saved 94 hours' } },
        ]
    },
]

const CASH_FLOW_DATA = [
    { month: 'Oct', inflow: 185000, outflow: 162000, net: 23000, balance: 62000 },
    { month: 'Nov', inflow: 188000, outflow: 165000, net: 23000, balance: 68000 },
    { month: 'Dec', inflow: 192000, outflow: 170000, net: 22000, balance: 71500 },
    { month: 'Jan', inflow: 195000, outflow: 168000, net: 27000, balance: 75000 },
    { month: 'Feb', inflow: 198000, outflow: 172000, net: 26000, balance: 78200 },
    { month: 'Mar', inflow: 202000, outflow: 175000, net: 27000, balance: 84500 },
    { month: 'Apr*', inflow: 205000, outflow: 178000, net: 27000, balance: 88500 },
    { month: 'May*', inflow: 208000, outflow: 180000, net: 28000, balance: 92500 },
    { month: 'Jun*', inflow: 210000, outflow: 182000, net: 28000, balance: 96500 },
]

const CASH_SAFETY_THRESHOLD = 60000

/* ================================================================
   MONTH-END CHECKLIST
   ================================================================ */

const CLOSING_CHECKLIST = [
    { id: 'rec-bank', label: { es: 'Conciliación Bancaria', en: 'Bank Reconciliation' }, category: { es: 'Conciliación', en: 'Reconciliation' }, description: { es: 'Cotejar todas las transacciones bancarias contra los asientos del libro mayor', en: 'Match all bank transactions against ledger entries' } },
    { id: 'rec-ar', label: { es: 'Revisión de Cuentas por Cobrar', en: 'Accounts Receivable Review' }, category: { es: 'Conciliación', en: 'Reconciliation' }, description: { es: 'Verificar que todas las cuotas de residentes estén facturadas y los pagos recibidos', en: 'Verify all resident fees billed and payments received' } },
    { id: 'rec-ap', label: { es: 'Conciliación de Cuentas por Pagar', en: 'Accounts Payable Reconciliation' }, category: { es: 'Conciliación', en: 'Reconciliation' }, description: { es: 'Confirmar que todas las facturas de proveedores estén procesadas y programadas', en: 'Confirm all supplier invoices processed and scheduled' } },
    { id: 'rev-payroll', label: { es: 'Verificación de Nómina', en: 'Payroll Verification' }, category: { es: 'Verificación', en: 'Verification' }, description: { es: 'Verificar todas las horas del personal, tiempo extra y deducciones', en: 'Verify all staff hours, overtime, and deductions' } },
    { id: 'rev-budget', label: { es: 'Análisis de Variaciones Presupuestales', en: 'Budget Variance Analysis' }, category: { es: 'Verificación', en: 'Verification' }, description: { es: 'Documentar y explicar todas las variaciones mayores al 3%', en: 'Document and explain all variances over 3%' } },
    { id: 'rev-cash', label: { es: 'Actualización de Posición de Efectivo', en: 'Cash Position Update' }, category: { es: 'Verificación', en: 'Verification' }, description: { es: 'Actualizar el pronóstico de flujo de efectivo con cifras reales', en: 'Update cash flow forecast with actuals' } },
    { id: 'rep-pnl', label: { es: 'Generación del Estado de Resultados', en: 'P&L Report Generation' }, category: { es: 'Reportes', en: 'Reporting' }, description: { es: 'Generar el estado de resultados mensual para la dirección', en: 'Generate monthly P&L statement for management' } },
    { id: 'rep-kpi', label: { es: 'Actualización del Tablero de KPIs', en: 'KPI Dashboard Update' }, category: { es: 'Reportes', en: 'Reporting' }, description: { es: 'Actualizar todos los KPIs financieros con las cifras reales de marzo', en: 'Update all financial KPIs with March actuals' } },
    { id: 'rep-board', label: { es: 'Preparación del Resumen para el Consejo', en: 'Board Summary Preparation' }, category: { es: 'Reportes', en: 'Reporting' }, description: { es: 'Preparar el resumen ejecutivo para la revisión trimestral del consejo', en: 'Prepare executive summary for quarterly board review' } },
    { id: 'file-tax', label: { es: 'Verificación de Declaración Fiscal', en: 'Tax Filing Check' }, category: { es: 'Cumplimiento', en: 'Compliance' }, description: { es: 'Verificar las obligaciones fiscales trimestrales y las fechas límite de presentación', en: 'Verify quarterly tax obligations and filing deadlines' } },
    { id: 'file-audit', label: { es: 'Verificación de Pista de Auditoría', en: 'Audit Trail Verification' }, category: { es: 'Cumplimiento', en: 'Compliance' }, description: { es: 'Asegurar que todas las transacciones cuenten con la documentación adecuada', en: 'Ensure all transactions have proper documentation' } },
    { id: 'file-reg', label: { es: 'Reporte de Cumplimiento Regulatorio', en: 'Regulatory Compliance Report' }, category: { es: 'Cumplimiento', en: 'Compliance' }, description: { es: 'Enviar los reportes financieros requeridos a los organismos reguladores', en: 'Submit required financial reports to regulatory bodies' } },
]

/* ================================================================
   FINANCE ALERTS
   ================================================================ */

const FINANCE_ALERTS = [
    { id: 1, severity: 'warning', area: { es: 'Presupuesto', en: 'Budget' }, message: { es: 'Nutrición y Cocina por encima del presupuesto en 4.5%: aumento en precios de alimentos y necesidades dietéticas especiales', en: 'Nutrition & Kitchen over budget by 4.5% -- food price increases and special dietary needs' }, time: { es: 'hace 2d', en: '2d ago' } },
    { id: 2, severity: 'warning', area: { es: 'Cobranza', en: 'Collections' }, message: { es: '2 familias con saldos pendientes >30 días por un total de $5,800', en: '2 families with outstanding balances >30 days totaling $5,800' }, time: { es: 'hace 5d', en: '5d ago' } },
    { id: 3, severity: 'info', area: { es: 'Ingresos', en: 'Revenue' }, message: { es: 'Los ingresos de marzo superaron la meta de $200K: récord de la unidad', en: 'March revenue exceeded $200K target -- facility record' }, time: { es: 'hace 1sem', en: '1w ago' } },
    { id: 4, severity: 'info', area: { es: 'Ocupación', en: 'Occupancy' }, message: { es: 'La ocupación de camas alcanzó 92.5%: 2 admisiones pendientes la llevarán a 97.5%', en: 'Bed occupancy reached 92.5% -- 2 pending admissions will push to 97.5%' }, time: { es: 'hace 3d', en: '3d ago' } },
    { id: 5, severity: 'info', area: { es: 'Costos', en: 'Cost' }, message: { es: 'El costo por residente/día bajó de $122: el programa de optimización de costos está funcionando', en: 'Cost per resident/day dropped below $122 -- cost optimization program working' }, time: { es: 'hace 1sem', en: '1w ago' } },
    { id: 6, severity: 'critical', area: { es: 'Flujo de Efectivo', en: 'Cash Flow' }, message: { es: 'Fondo de reserva en 3.2 meses: por debajo de la meta de 4 meses. Plan de reposición para el Q3.', en: 'Reserve fund at 3.2 months -- below 4-month target. Plan to replenish by Q3.' }, time: { es: 'hace 1sem', en: '1w ago' } },
]

/* ================================================================
   HELPERS
   ================================================================ */

const fmt = (val, format) => {
    if (format === 'currency') return '$' + val.toLocaleString()
    if (format === 'currency-decimal') return '$' + val.toFixed(2)
    if (format === 'percent') return val.toFixed(1) + '%'
    return val
}

// Leadership: a department is RED only when OVER budget by >5% (under-budget is
// never escalated). Bands key off the SIGNED variance, not its absolute value.
const varianceStatus = (pct) => {
    if (pct > 5) return { label: { es: 'Alerta', en: 'Alert' }, color: 'red', bg: 'bg-red-500/10 text-red-700 border border-red-500/20' }
    if (pct > 3) return { label: { es: 'Vigilancia', en: 'Watch' }, color: 'amber', bg: 'bg-amber-500/10 text-amber-700 border border-amber-500/20' }
    return { label: { es: 'Normal', en: 'Normal' }, color: 'emerald', bg: 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20' }
}

const avgResidentCost = (RESIDENT_COST_COMPARISON.reduce((s, r) => s + r.dailyCost, 0) / RESIDENT_COST_COMPARISON.length).toFixed(2)

/* ================================================================
   PROFILE
   ================================================================ */
const PROFILE_STORAGE_KEY = 'longevai-finance-profile'
const DEFAULT_PROFILE = {
    name: 'Andrea Fuentes, CPA',
    title: 'Directora de Finanzas',
    license: 'CPA-8472-FIN',
    specialization: 'Gestión Financiera en Salud, Analítica de Costos y Control Presupuestal',
    email: 'a.fuentes@amatistalife.com',
    phone: '+34 611 890 123',
    office: 'Edificio A, Oficina de Finanzas 401',
    institution: 'Amatista Life -- Centro LongevAi',
    education: 'MBA en Finanzas de la Salud (IE Business School, Madrid)',
    certifications: 'Contador Público Certificado (CPA), Healthcare Financial Management Association',
    bio: 'Más de 10 años gestionando operaciones financieras en entornos de salud. Experta en analítica de costo por residente, pronóstico presupuestal y medición de ROI que conecta la eficiencia financiera con los resultados de bienestar clínico.',
    shiftStart: '09:00',
    shiftEnd: '17:00',
    yearsExperience: 10,
    residentsManaged: 10,
}
function loadProfile() {
    try { const d = localStorage.getItem(PROFILE_STORAGE_KEY); return d ? { ...DEFAULT_PROFILE, ...JSON.parse(d) } : DEFAULT_PROFILE } catch { return DEFAULT_PROFILE }
}
function saveProfile(p) { localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(p)) }

/* ================================================================
   MAIN COMPONENT
   ================================================================ */

export default function FinanceDashboard() {
  const { t, lang } = useLanguage()
    const [activeSection, setActiveSection] = useState('kpis')
    const [selectedKpi, setSelectedKpi] = useState(null)
    const [selectedDept, setSelectedDept] = useState(null)
    const [selectedCycle, setSelectedCycle] = useState(null)
    const [selectedCostResident, setSelectedCostResident] = useState(null)

    /* Profile */
    const [profile, setProfile] = useState(() => loadProfile())
    const [editingProfile, setEditingProfile] = useState(false)

    const [checklist, setChecklist] = useState(() => {
        try { return JSON.parse(localStorage.getItem('finance_checklist') || '{}') } catch { return {} }
    })
    const [finNotes, setFinNotes] = useState(() => {
        try { return JSON.parse(localStorage.getItem('finance_notes') || '[]') } catch { return [] }
    })

    const persistChecklist = (next) => { setChecklist(next); localStorage.setItem('finance_checklist', JSON.stringify(next)) }
    const persistNotes = (next) => { setFinNotes(next); localStorage.setItem('finance_notes', JSON.stringify(next)) }

    const toggleCheck = (id) => {
        const next = { ...checklist }
        if (next[id]) { delete next[id] } else { next[id] = new Date().toLocaleString() }
        persistChecklist(next)
    }

    const addNote = (text) => {
        persistNotes([...finNotes, { text, timestamp: new Date().toLocaleString() }])
    }

    const checklistCompleted = CLOSING_CHECKLIST.filter(c => checklist[c.id]).length
    const checklistTotal = CLOSING_CHECKLIST.length
    const checklistPct = Math.round((checklistCompleted / checklistTotal) * 100)

    const totalBudget = BUDGET_VS_ACTUAL.reduce((s, d) => s + d.budget, 0)
    const totalActual = BUDGET_VS_ACTUAL.reduce((s, d) => s + d.actual, 0)
    const totalVariancePct = ((totalActual - totalBudget) / totalBudget * 100).toFixed(1)

    const localizedAlerts = FINANCE_ALERTS.map(a => ({ ...a, message: t(a.message), area: t(a.area), time: t(a.time) }))
    const financeLive = flags.api.finance && !flags.demoMode

    return (
        <DashboardShell
            roleId="finance"
            roleTag={t({ es: 'Finanzas y Contabilidad -- Cierre Mensual', en: 'Finance & Accounting -- Monthly Closing' })}
            title={t({ es: 'Panel de Control Financiero y Eficiencia', en: 'Financial Control & Efficiency Dashboard' })}
            badges={[]}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            notifications={localizedAlerts}
        >
            {/* Date Bar + Profile Button */}
            <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-brand-accent" />
                    <span className="text-sm font-semibold text-brand-dark">{new Date().toLocaleDateString(lang === 'es' ? 'es-MX' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
                </div>
                <button onClick={() => setActiveSection('profile')} className="flex items-center gap-1.5 px-2.5 py-1 glass-btn rounded-xl">
                    <div className="w-5 h-5 rounded-full bg-brand-primary/10 flex items-center justify-center">
                        <UserCircle className="w-3.5 h-3.5 text-brand-primary" />
                    </div>
                    <span className="text-[11px] font-medium text-brand-dark hidden sm:inline">{profile.name.split(' ').slice(0, 2).join(' ')}</span>
                </button>
            </div>

            {/* Financial Pulse Bar — mock KPI figures; hidden when the real
                FinancePanel is live so the two revenue numbers never clash. */}
            {!financeLive && (
            <div className="glass-card p-4 mb-6">
                <div className="flex items-center gap-2 mb-3">
                    <Activity className="w-4 h-4 text-brand-accent" />
                    <span className="text-xs font-semibold text-brand-dark uppercase tracking-wider">{t({ es: 'Pulso Financiero', en: 'Financial Pulse' })} -- {t(CURRENT_PERIOD.month)}</span>
                    <span className="ml-auto text-[10px] text-brand-muted">{t({ es: 'Cierre', en: 'Closing' })}: {checklistCompleted}/{checklistTotal} ({checklistPct}%)</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                    {KPI_DATA.map(kpi => {
                        const change = kpi.format === 'percent' ? (kpi.value - kpi.previousValue).toFixed(1) : kpi.format === 'currency-decimal' ? (kpi.value - kpi.previousValue).toFixed(2) : (kpi.value - kpi.previousValue)
                        const isPositive = kpi.id === 'costPerResident' ? Number(change) < 0 : Number(change) > 0
                        return (
                            <div key={kpi.id} className="text-center">
                                <p className="text-[10px] text-brand-muted uppercase font-semibold tracking-wider truncate">{t(kpi.label)}</p>
                                <p className="text-lg font-bold text-brand-dark mt-0.5 font-display">{fmt(kpi.value, kpi.format)}</p>
                                <div className="flex items-center justify-center gap-1 mt-0.5">
                                    {isPositive ? <ArrowUpRight className="w-3 h-3 text-emerald-500" /> : <ArrowDownRight className="w-3 h-3 text-red-500" />}
                                    <span className={`text-[10px] font-semibold ${isPositive ? 'text-emerald-600' : 'text-red-600'}`}>{t({ es: 'vs ant.', en: 'vs prev' })}</span>
                                </div>
                            </div>
                        )
                    })}
                </div>
                <div className="mt-3 pt-3 border-t hairline">
                    <div className="flex items-center gap-3">
                        <span className="text-[10px] text-brand-muted font-medium">{t({ es: 'Avance de Cierre', en: 'Closing Progress' })}</span>
                        <div className="flex-1 bg-black/[0.06] rounded-full h-2">
                            <div className={`h-2 rounded-full transition-all ${checklistPct === 100 ? 'bg-emerald-500' : checklistPct >= 50 ? 'bg-brand-primary' : 'bg-amber-500'}`} style={{ width: checklistPct + '%' }} />
                        </div>
                        <span className="text-[10px] font-bold text-brand-dark">{checklistPct}%</span>
                    </div>
                </div>
            </div>
            )}

            {/* SECTION: KPI OVERVIEW */}
            {financeLive && activeSection === 'kpis' && <FinancePanel />}
            {activeSection === 'kpis' && (
                <div className="space-y-6">
                    {/* Mock KPI cards — the real FinancePanel above replaces them when live. */}
                    {!financeLive && (
                    <SectionCard title={t({ es: 'Indicadores Clave de Desempeño', en: 'Key Performance Indicators' })} icon={DollarSign} subtitle={t(CURRENT_PERIOD.month) + ' -- ' + t({ es: '6 métricas con tendencias de 6 meses', en: '6 metrics with 6-month trends' })}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {KPI_DATA.map(kpi => {
                                const isPositive = kpi.id === 'costPerResident' ? kpi.value < kpi.previousValue : kpi.value > kpi.previousValue
                                const atTarget = kpi.id === 'costPerResident' ? kpi.value <= kpi.target : kpi.value >= kpi.target
                                const aboveBenchmark = kpi.id === 'costPerResident' ? kpi.value <= kpi.benchmark : kpi.value >= kpi.benchmark
                                const sparkMax = Math.max(...kpi.sparkline)
                                const sparkMin = Math.min(...kpi.sparkline)
                                const sparkRange = sparkMax - sparkMin || 1
                                return (
                                    <div key={kpi.id} onClick={() => setSelectedKpi(kpi)} className="p-4 glass-panel glass-hover cursor-pointer">
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-[11px] text-brand-muted uppercase font-semibold tracking-wider">{t(kpi.label)}</span>
                                            <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full border ${atTarget ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20' : aboveBenchmark ? 'bg-amber-500/10 text-amber-700 border-amber-500/20' : 'bg-red-500/10 text-red-700 border-red-500/20'}`}>
                                                {atTarget ? t({ es: 'En Meta', en: 'At Target' }) : aboveBenchmark ? t({ es: 'Sobre Prom.', en: 'Above Avg' }) : t({ es: 'Bajo Prom.', en: 'Below Avg' })}
                                            </span>
                                        </div>
                                        <div className="flex items-baseline gap-2">
                                            <span className="text-2xl font-bold text-brand-dark font-display">{fmt(kpi.value, kpi.format)}</span>
                                            <div className="flex items-center gap-0.5">
                                                {isPositive ? <ArrowUpRight className="w-3 h-3 text-emerald-500" /> : <ArrowDownRight className="w-3 h-3 text-red-500" />}
                                                <span className={`text-[10px] font-semibold ${isPositive ? 'text-emerald-600' : 'text-red-600'}`}>{t({ es: 'vs ant.', en: 'vs prev' })}</span>
                                            </div>
                                        </div>
                                        <div className="flex items-end gap-0.5 mt-2 h-8">
                                            {kpi.sparkline.map((v, i) => (
                                                <div key={i} className="flex-1 rounded-sm" style={{ height: Math.max(4, ((v - sparkMin) / sparkRange) * 100) + '%', backgroundColor: i === kpi.sparkline.length - 1 ? '#8B3FD9' : '#8B3FD940' }} />
                                            ))}
                                        </div>
                                        <div className="flex justify-between mt-1 text-[10px] text-brand-muted">
                                            <span>{t({ es: 'Meta', en: 'Target' })}: {fmt(kpi.target, kpi.format)}</span>
                                            <span>{t({ es: 'Referencia', en: 'Benchmark' })}: {fmt(kpi.benchmark, kpi.format)}</span>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </SectionCard>
                    )}

                    <SectionCard title={t({ es: 'Lista de Verificación de Cierre Mensual', en: 'Month-End Closing Checklist' })} icon={ClipboardCheck} subtitle={checklistCompleted + ' ' + t({ es: 'de', en: 'of' }) + ' ' + checklistTotal + ' ' + t({ es: 'tareas completadas', en: 'tasks completed' })}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {CLOSING_CHECKLIST.map(item => (
                                <div key={item.id} onClick={() => toggleCheck(item.id)} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${checklist[item.id] ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-white/40 border-white/60 hover:bg-white/60'}`}>
                                    {checklist[item.id] ? <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" /> : <Circle className="w-4 h-4 text-gray-300 flex-shrink-0" />}
                                    <div className="flex-1 min-w-0">
                                        <p className={`text-xs font-medium ${checklist[item.id] ? 'text-emerald-700 line-through' : 'text-brand-dark'}`}>{t(item.label)}</p>
                                        <p className="text-[10px] text-brand-muted truncate">{t(item.category)}</p>
                                    </div>
                                    {checklist[item.id] && <span className="text-[9px] text-emerald-600 flex-shrink-0">{checklist[item.id]}</span>}
                                </div>
                            ))}
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* SECTION: P&L STATEMENT */}
            {financeLive && activeSection === 'pl' && <FinancePanel />}
            {!financeLive && activeSection === 'pl' && (
                <div className="space-y-6">
                    <SectionCard title={t({ es: 'Estado de Resultados Mensual', en: 'Monthly P&L Statement' })} icon={BarChart3} subtitle={t({ es: 'Ingresos vs. desglose de costos -- tendencia de 6 meses', en: 'Revenue vs. cost breakdown -- 6-month trend' })}>
                        <div className="h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={PNL_MONTHLY} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" tickFormatter={v => '$' + (v / 1000).toFixed(0) + 'k'} />
                                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={v => ['$' + v.toLocaleString(), '']} />
                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                    {PNL_CATEGORIES.map(cat => (
                                        <Bar key={cat.key} dataKey={cat.key} stackId="costs" fill={cat.color} name={t(cat.label)} />
                                    ))}
                                    <Bar dataKey="revenue" fill="none" stroke="#059669" strokeWidth={2} name={t({ es: 'Ingresos', en: 'Revenue' })} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-3">
                            {PNL_CATEGORIES.map(cat => (
                                <div key={cat.key} className="flex items-center gap-1.5 text-[10px] text-brand-muted">
                                    <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: cat.color }} />
                                    {t(cat.label)}
                                </div>
                            ))}
                        </div>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Composición de Ingresos', en: 'Revenue Composition' })} icon={CircleDollarSign} subtitle={t({ es: 'Total', en: 'Total' }) + ': $' + PNL_MONTHLY[PNL_MONTHLY.length - 1].revenue.toLocaleString()}>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="h-56">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={REVENUE_BREAKDOWN} cx="50%" cy="50%" outerRadius={80} innerRadius={50} dataKey="amount" nameKey="source" label={({ source, percent }) => t(source).split(' ')[0] + ' ' + percent + '%'} labelLine={false}>
                                            {REVENUE_BREAKDOWN.map((r, i) => <Cell key={i} fill={r.color} />)}
                                        </Pie>
                                        <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={v => ['$' + v.toLocaleString(), '']} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="space-y-2">
                                {REVENUE_BREAKDOWN.map((src, i) => (
                                    <div key={i} className="flex items-center gap-3 p-3 glass-panel">
                                        <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ backgroundColor: src.color }} />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-semibold text-brand-dark">{t(src.source)}</p>
                                            <div className="w-full bg-black/[0.06] rounded-full h-1.5 mt-1">
                                                <div className="h-1.5 rounded-full" style={{ width: src.percent + '%', backgroundColor: src.color }} />
                                            </div>
                                        </div>
                                        <div className="text-right flex-shrink-0">
                                            <p className="text-sm font-bold text-brand-dark font-display">${src.amount.toLocaleString()}</p>
                                            <p className="text-[10px] text-brand-muted">{src.percent}%</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Tendencia del Margen Operativo', en: 'Operating Margin Trend' })} icon={TrendingUp} subtitle={t({ es: 'Margen mensual con meta de 15%', en: 'Monthly margin with 15% target' })}>
                        <div className="h-56">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={PNL_MONTHLY.map(d => ({ month: d.month, margin: Number(((d.revenue - (d.clinicalStaff + d.nutrition + d.therapy + d.admin + d.facilities)) / d.revenue * 100).toFixed(1)) }))} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" domain={[0, 20]} tickFormatter={v => v + '%'} />
                                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={v => [v + '%', t({ es: 'Margen', en: 'Margin' })]} />
                                    <ReferenceLine y={15} stroke="#059669" strokeDasharray="4 4" label={{ value: t({ es: 'Meta 15%', en: 'Target 15%' }), fontSize: 10, fill: '#059669', position: 'right' }} />
                                    <Area type="monotone" dataKey="margin" stroke="#8B3FD9" fill="#8B3FD9" fillOpacity={0.15} strokeWidth={2} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* SECTION: COST PER RESIDENT */}
            {activeSection === 'cost' && (
                <div className="space-y-6">
                    <SectionCard title={t({ es: 'Costo por Residente por Día', en: 'Cost per Resident per Day' })} icon={PieChartIcon} subtitle={t({ es: 'Promedio', en: 'Average' }) + ': $' + COST_BREAKDOWN.reduce((s, c) => s + c.daily, 0).toFixed(2) + t({ es: '/día', en: '/day' })}>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={COST_BREAKDOWN} cx="50%" cy="50%" outerRadius={90} innerRadius={55} dataKey="daily" nameKey="category" label={({ category, percent }) => t(category).split('/')[0].trim().split(' ')[0] + ' ' + percent + '%'} labelLine={false}>
                                            {COST_BREAKDOWN.map((c, i) => <Cell key={i} fill={c.color} />)}
                                        </Pie>
                                        <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={v => ['$' + v.toFixed(2) + t({ es: '/día', en: '/day' }), '']} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="space-y-2">
                                {COST_BREAKDOWN.map((c, i) => {
                                    const CatIcon = c.icon
                                    return (
                                        <div key={i} className="flex items-center gap-3 p-3 glass-panel">
                                            <CatIcon className="w-4 h-4 flex-shrink-0" style={{ color: c.color }} />
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-semibold text-brand-dark">{t(c.category)}</p>
                                                <div className="w-full bg-black/[0.06] rounded-full h-1.5 mt-1">
                                                    <div className="h-1.5 rounded-full" style={{ width: c.percent + '%', backgroundColor: c.color }} />
                                                </div>
                                            </div>
                                            <div className="text-right flex-shrink-0">
                                                <p className="text-sm font-bold text-brand-dark font-display">${c.daily}</p>
                                                <p className="text-[10px] text-brand-muted">{c.percent}%</p>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Tendencia del Costo por Residente', en: 'Cost per Resident Trend' })} icon={TrendingDown} subtitle={t({ es: 'Tendencia de 6 meses -- meta $118/día', en: '6-month trend -- target $118/day' })}>
                        <div className="h-56">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={COST_TREND} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" domain={[100, 140]} tickFormatter={v => '$' + v} />
                                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={v => ['$' + v.toFixed(2), '']} />
                                    <ReferenceLine y={118} stroke="#059669" strokeDasharray="4 4" label={{ value: t({ es: 'Meta $118', en: 'Target $118' }), fontSize: 10, fill: '#059669', position: 'right' }} />
                                    <Line type="monotone" dataKey="total" stroke="#8B3FD9" strokeWidth={2} name={t({ es: 'Total $/día', en: 'Total $/day' })} dot={{ r: 4 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Comparación de Costo por Residente', en: 'Per-Resident Cost Comparison' })} icon={Users2} subtitle={t({ es: 'Costo diario por residente -- ordenado por complejidad', en: 'Daily cost by resident -- sorted by complexity' })}>
                        <div className="space-y-2">
                            {[...RESIDENT_COST_COMPARISON].sort((a, b) => b.dailyCost - a.dailyCost).map((r, i) => (
                                <div key={i} onClick={() => setSelectedCostResident(r)} className="flex items-center gap-3 p-3 glass-panel glass-hover cursor-pointer">
                                    <div className="w-9 h-9 rounded-lg bg-brand-primary/10 flex items-center justify-center text-brand-primary font-bold text-[10px] flex-shrink-0">{r.room}</div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-semibold text-brand-dark">{r.name}</span>
                                            <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full border ${r.complexity === 'Muy Alto' ? 'bg-red-500/10 text-red-700 border-red-500/20' : r.complexity === 'Alto' ? 'bg-amber-500/10 text-amber-700 border-amber-500/20' : r.complexity === 'Medio' ? 'bg-blue-500/10 text-blue-700 border-blue-500/20' : 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20'}`}>{t(COMPLEXITY_LABELS[r.complexity])}</span>
                                        </div>
                                        <p className="text-[10px] text-brand-muted line-clamp-1 mt-0.5">{t(r.factors)}</p>
                                    </div>
                                    <div className="flex items-center gap-2 flex-shrink-0">
                                        <span className="text-lg font-bold text-brand-dark font-display">${r.dailyCost}</span>
                                        {r.trend === 'down' ? <ArrowDownRight className="w-3.5 h-3.5 text-emerald-500" /> : r.trend === 'up' ? <ArrowUpRight className="w-3.5 h-3.5 text-red-500" /> : <Minus className="w-3.5 h-3.5 text-gray-400" />}
                                    </div>
                                    <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
                                </div>
                            ))}
                        </div>
                        <div className="mt-3 p-3 rounded-xl bg-brand-primary/5 border border-brand-primary/10 text-center">
                            <p className="text-xs text-brand-primary font-medium">{t({ es: 'Promedio de la unidad', en: 'Facility Average' })}: ${avgResidentCost}{t({ es: '/día', en: '/day' })} | {t({ es: 'Rango', en: 'Range' })}: ${Math.min(...RESIDENT_COST_COMPARISON.map(r => r.dailyCost))} - ${Math.max(...RESIDENT_COST_COMPARISON.map(r => r.dailyCost))}</p>
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* SECTION: BUDGET VS ACTUAL */}
            {financeLive && activeSection === 'budget' && <FinanceWritePanel />}
            {financeLive && activeSection === 'budget' && <FinancePanel />}
            {!financeLive && activeSection === 'budget' && (
                <div className="space-y-6">
                    <SectionCard title={t({ es: 'Presupuesto vs. Real por Departamento', en: 'Budget vs. Actual by Department' })} icon={Calculator} subtitle={t(CURRENT_PERIOD.month) + ' -- ' + t({ es: 'Variación total', en: 'Total variance' }) + ': ' + (Number(totalVariancePct) > 0 ? '+' : '') + totalVariancePct + '%'}>
                        <div className="grid grid-cols-3 gap-3 mb-5">
                            <div className="p-3 glass-panel text-center">
                                <p className="text-[10px] text-brand-muted uppercase font-semibold tracking-wider">{t({ es: 'Presupuesto Total', en: 'Total Budget' })}</p>
                                <p className="text-lg font-bold text-brand-dark font-display">${totalBudget.toLocaleString()}</p>
                            </div>
                            <div className="p-3 glass-panel text-center">
                                <p className="text-[10px] text-brand-muted uppercase font-semibold tracking-wider">{t({ es: 'Real Total', en: 'Total Actual' })}</p>
                                <p className="text-lg font-bold text-brand-dark font-display">${totalActual.toLocaleString()}</p>
                            </div>
                            <div className={`p-3 rounded-xl border text-center ${Number(totalVariancePct) > 3 ? 'bg-amber-500/10 border-amber-500/20' : 'bg-emerald-500/10 border-emerald-500/20'}`}>
                                <p className="text-[10px] text-brand-muted uppercase font-semibold tracking-wider">{t({ es: 'Variación Neta', en: 'Net Variance' })}</p>
                                <p className={`text-lg font-bold font-display ${Number(totalVariancePct) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{Number(totalVariancePct) > 0 ? '+' : ''}{totalVariancePct}%</p>
                            </div>
                        </div>
                        <div className="space-y-3">
                            {BUDGET_VS_ACTUAL.map((dept, i) => {
                                const status = varianceStatus(dept.variance)
                                const DeptIcon = dept.icon
                                return (
                                    <div key={i} onClick={() => setSelectedDept(dept)} className={`p-4 rounded-2xl border glass-hover cursor-pointer ${dept.variance > 5 ? 'border-red-500/20 bg-red-500/10' : dept.variance > 3 ? 'border-amber-500/20 bg-amber-500/10' : 'border-white/60 bg-white/40'}`}>
                                        <div className="flex items-center gap-3">
                                            <DeptIcon className="w-5 h-5 text-brand-muted flex-shrink-0" />
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-sm font-semibold text-brand-dark">{t(DEPT_LABELS[dept.dept])}</span>
                                                    <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full ${status.bg}`}>{t(status.label)}</span>
                                                </div>
                                                <p className="text-[10px] text-brand-muted line-clamp-1 mt-0.5">{t(dept.notes)}</p>
                                            </div>
                                            <div className="flex items-center gap-4 flex-shrink-0">
                                                <div className="text-right hidden sm:block">
                                                    <p className="text-[10px] text-brand-muted">{t({ es: 'Presupuesto', en: 'Budget' })}</p>
                                                    <p className="text-xs font-semibold text-brand-dark">${dept.budget.toLocaleString()}</p>
                                                </div>
                                                <div className="text-right hidden sm:block">
                                                    <p className="text-[10px] text-brand-muted">{t({ es: 'Real', en: 'Actual' })}</p>
                                                    <p className="text-xs font-semibold text-brand-dark">${dept.actual.toLocaleString()}</p>
                                                </div>
                                                <div className="text-right w-12">
                                                    <p className={`text-sm font-bold ${dept.variance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{dept.variance > 0 ? '+' : ''}{dept.variance}%</p>
                                                </div>
                                            </div>
                                            <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                        <div className="flex gap-3 mt-4 flex-wrap text-[10px] text-brand-muted">
                            <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full">{t({ es: '0-3%: Normal', en: '0-3%: Normal' })}</span>
                            <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 rounded-full">{t({ es: '3-5%: Vigilancia', en: '3-5%: Watch' })}</span>
                            <span className="px-2 py-0.5 bg-red-500/10 border border-red-500/20 rounded-full">{t({ es: '5%+: Alerta', en: '5%+: Alert' })}</span>
                        </div>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Comparación de Presupuesto por Departamento', en: 'Department Budget Comparison' })} icon={BarChart3} subtitle={t({ es: 'Presupuesto vs Real lado a lado', en: 'Budget vs Actual side by side' })}>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={BUDGET_VS_ACTUAL} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="dept" tick={{ fontSize: 10 }} stroke="#9ca3af" tickFormatter={v => t(DEPT_LABELS[v])} />
                                    <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" tickFormatter={v => '$' + (v / 1000).toFixed(0) + 'k'} />
                                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={v => ['$' + v.toLocaleString(), '']} />
                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                    <Bar dataKey="budget" fill="#8B3FD9" radius={[4, 4, 0, 0]} name={t({ es: 'Presupuesto', en: 'Budget' })} />
                                    <Bar dataKey="actual" fill="#2FD4C6" radius={[4, 4, 0, 0]} name={t({ es: 'Real', en: 'Actual' })} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* SECTION: CYCLE ROI */}
            {activeSection === 'roi' && (
                <div className="space-y-6">
                    <SectionCard title={t({ es: 'Análisis de ROI del Ciclo de 16 Semanas', en: '16-Week Cycle ROI Analysis' })} icon={RefreshCcw} subtitle={t({ es: 'Rendimiento de la inversión a través de resultados de calidad de cuidado', en: 'Investment returns through care quality outcomes' })}>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {CYCLE_ROI.map((c, i) => (
                                <div key={i} onClick={() => setSelectedCycle(c)} className={`p-4 rounded-2xl border glass-hover cursor-pointer ${c.status === 'current' ? 'border-brand-primary/30 bg-brand-primary/5' : 'border-white/60 bg-white/40'}`}>
                                    <div className="flex items-center justify-between mb-3">
                                        <h4 className="text-sm font-semibold text-brand-dark">{t(c.cycle)}</h4>
                                        <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full border ${c.status === 'current' ? 'bg-blue-500/10 text-blue-700 border-blue-500/20' : 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20'}`}>{t(CYCLE_STATUS_LABELS[c.status])}</span>
                                    </div>
                                    <p className="text-[10px] text-brand-muted mb-3">{c.period}</p>
                                    <div className="space-y-2 text-xs">
                                        <div className="flex justify-between"><span className="text-brand-muted flex items-center gap-1"><DollarSign className="w-3 h-3" /> {t({ es: 'Inversión', en: 'Investment' })}</span><span className="font-semibold text-brand-dark">${c.investment.toLocaleString()}</span></div>
                                        <div className="flex justify-between"><span className="text-brand-muted flex items-center gap-1"><Banknote className="w-3 h-3" /> {t({ es: 'Ahorro de Costos', en: 'Cost Savings' })}</span><span className="font-semibold text-emerald-600">${c.costSavings.toLocaleString()}</span></div>
                                        <div className="flex justify-between"><span className="text-brand-muted flex items-center gap-1"><TrendingUp className="w-3 h-3" /> {t({ es: 'Ganancia de Bienestar', en: 'Wellbeing Gain' })}</span><span className="font-semibold text-emerald-600">+{c.wellbeingGain}%</span></div>
                                        <div className="flex justify-between"><span className="text-brand-muted flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> {t({ es: 'Incidentes Evitados', en: 'Incidents Avoided' })}</span><span className="font-semibold text-brand-dark">{c.incidentsAvoided}</span></div>
                                        <div className="flex justify-between"><span className="text-brand-muted flex items-center gap-1"><Users2 className="w-3 h-3" />{t({ es: 'Satisfacción Familiar', en: 'Family Satisfaction' })}</span><span className="font-semibold text-brand-dark">{c.familySat}%</span></div>
                                        <div className="border-t hairline pt-2 flex justify-between items-center">
                                            <span className="font-semibold text-brand-muted">ROI</span>
                                            <span className="text-xl font-bold text-brand-primary font-display">{c.roi}%</span>
                                        </div>
                                    </div>
                                    <div className="mt-3 flex items-center justify-center gap-1 text-[10px] text-brand-muted"><Eye className="w-3 h-3" /> {t({ es: 'Clic para ver el desglose', en: 'Click for breakdown' })}</div>
                                </div>
                            ))}
                        </div>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Pronóstico de Flujo de Efectivo', en: 'Cash Flow Forecast' })} icon={Wallet} subtitle={t({ es: 'Historial de 6 meses + proyección de 3 meses (los meses con asterisco son pronósticos)', en: '6-month history + 3-month projection (starred months are forecasts)' })}>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={CASH_FLOW_DATA} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" tickFormatter={v => '$' + (v / 1000).toFixed(0) + 'k'} />
                                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={v => ['$' + v.toLocaleString(), '']} />
                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                    <ReferenceLine y={CASH_SAFETY_THRESHOLD} stroke="#dc2626" strokeDasharray="4 4" label={{ value: t({ es: 'Umbral de Seguridad', en: 'Safety Threshold' }), fontSize: 10, fill: '#dc2626', position: 'right' }} />
                                    <Area type="monotone" dataKey="balance" stroke="#8B3FD9" fill="#8B3FD9" fillOpacity={0.12} strokeWidth={2} name={t({ es: 'Saldo de Efectivo', en: 'Cash Balance' })} />
                                    <Line type="monotone" dataKey="inflow" stroke="#059669" strokeWidth={1.5} strokeDasharray="4 4" name={t({ es: 'Entradas', en: 'Inflow' })} dot={false} />
                                    <Line type="monotone" dataKey="outflow" stroke="#dc2626" strokeWidth={1.5} strokeDasharray="4 4" name={t({ es: 'Salidas', en: 'Outflow' })} dot={false} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-3">
                            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                                <p className="text-[10px] text-emerald-700 uppercase font-semibold">{t({ es: 'Neto Mensual Prom.', en: 'Avg Monthly Net' })}</p>
                                <p className="text-sm font-bold text-emerald-700">${Math.round(CASH_FLOW_DATA.filter(d => !d.month.includes('*')).reduce((s, d) => s + d.net, 0) / CASH_FLOW_DATA.filter(d => !d.month.includes('*')).length).toLocaleString()}</p>
                            </div>
                            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-center">
                                <p className="text-[10px] text-blue-700 uppercase font-semibold">{t({ es: 'Saldo Actual', en: 'Current Balance' })}</p>
                                <p className="text-sm font-bold text-blue-700">$84,500</p>
                            </div>
                            <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-center">
                                <p className="text-[10px] text-purple-700 uppercase font-semibold">{t({ es: 'Proyección Jun', en: 'Projected Jun' })}</p>
                                <p className="text-sm font-bold text-purple-700">$96,500</p>
                            </div>
                        </div>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Notas y Observaciones Financieras', en: 'Financial Notes & Observations' })} icon={FileText} subtitle={t({ es: 'Notas persistentes para la pista de auditoría y la revisión de cierre mensual', en: 'Persistent notes for audit trail and month-end review' })}>
                        <NoteSection notes={finNotes} onAddNote={addNote} />
                    </SectionCard>
                </div>
            )}

            {/* MODALS */}
            {selectedKpi && <Modal onClose={() => setSelectedKpi(null)}><KpiDetailModal kpi={selectedKpi} onClose={() => setSelectedKpi(null)} /></Modal>}
            {selectedDept && <Modal onClose={() => setSelectedDept(null)}><DeptDetailModal dept={selectedDept} onClose={() => setSelectedDept(null)} /></Modal>}
            {selectedCycle && <Modal onClose={() => setSelectedCycle(null)}><CycleDetailModal cycle={selectedCycle} onClose={() => setSelectedCycle(null)} /></Modal>}
            {selectedCostResident && <Modal onClose={() => setSelectedCostResident(null)}><ResidentCostModal resident={selectedCostResident} onClose={() => setSelectedCostResident(null)} /></Modal>}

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
                                <button onClick={() => setEditingProfile(true)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium glass-btn rounded-xl text-brand-dark">
                                    <Pencil className="w-3.5 h-3.5 text-brand-accent" /> {t({ es: 'Editar Perfil', en: 'Edit Profile' })}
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
        setText('')
        setShowForm(false)
        setJustSaved(true)
        setTimeout(() => setJustSaved(false), 2500)
    }
    return (
        <div>
            {notes.length > 0 && (
                <div className="space-y-2 mb-3">
                    {notes.map((note, i) => (
                        <div key={i} className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20">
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
            {notes.length === 0 && !showForm && <div className="p-3 glass-panel text-center mb-3"><p className="text-xs text-brand-muted">{t({ es: 'Aún no se han agregado notas financieras', en: 'No financial notes added yet' })}</p></div>}
            {showForm && (
                <div className="p-3 glass-panel space-y-2 mb-3">
                    <textarea autoFocus rows={3} value={text} onChange={e => setText(e.target.value)} className="glass-input w-full px-3 py-2 text-sm focus:outline-none resize-none text-brand-dark placeholder-brand-muted/50" placeholder={t({ es: 'Ingrese una observación financiera, explicación de variación o nota de auditoría...', en: 'Enter financial observation, variance explanation, or audit note...' })} />
                    <div className="flex items-center gap-2 justify-end">
                        <button onClick={() => { setShowForm(false); setText('') }} className="px-3 py-1.5 text-xs font-medium text-brand-muted hover:text-brand-dark transition-colors rounded-xl">{t({ es: 'Cancelar', en: 'Cancel' })}</button>
                        <button onClick={handleSave} disabled={!text.trim()} className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold transition-colors ${text.trim() ? 'btn-primary' : 'rounded-xl bg-black/[0.08] text-gray-400 cursor-not-allowed'}`}><Send className="w-3 h-3" /> {t({ es: 'Guardar Nota', en: 'Save Note' })}</button>
                    </div>
                </div>
            )}
            {justSaved && <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2 mb-3"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" /><p className="text-xs font-medium text-emerald-700">{t({ es: 'Nota financiera guardada', en: 'Financial note saved' })}</p></div>}
            <button onClick={() => setShowForm(true)} disabled={showForm} className={`w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-colors ${showForm ? 'bg-white/30 text-gray-400 border border-white/50 cursor-default' : 'glass-btn text-brand-dark'}`}><Plus className="w-3.5 h-3.5" /> {t({ es: 'Agregar Nota Financiera', en: 'Add Financial Note' })}</button>
        </div>
    )
}

/* ================================================================
   MODAL CONTENTS
   ================================================================ */

function KpiDetailModal({ kpi, onClose }) {
    const { t } = useLanguage()
    const change = kpi.format === 'percent' ? (kpi.value - kpi.previousValue).toFixed(1) : kpi.format === 'currency-decimal' ? (kpi.value - kpi.previousValue).toFixed(2) : (kpi.value - kpi.previousValue)
    const isPositive = kpi.id === 'costPerResident' ? Number(change) < 0 : Number(change) > 0
    const atTarget = kpi.id === 'costPerResident' ? kpi.value <= kpi.target : kpi.value >= kpi.target
    const chartData = kpi.sparkline.map((v, i) => ({ period: ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'][i] || 'P' + (i + 1), value: v }))
    return (
        <div>
            <div className="px-6 py-4 border-b hairline bg-white/40 flex items-center justify-between">
                <div className="flex items-center gap-3"><DollarSign className="w-5 h-5 text-brand-accent" /><div><h3 className="text-sm font-bold text-brand-dark">{t(kpi.label)}</h3><p className="text-[11px] text-brand-muted">{t({ es: 'Análisis de tendencia de 6 meses', en: '6-month trend analysis' })}</p></div></div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="text-center py-2">
                    <p className="text-4xl font-bold text-brand-dark font-display">{fmt(kpi.value, kpi.format)}</p>
                    <div className="flex items-center justify-center gap-2 mt-1">
                        {isPositive ? <ArrowUpRight className="w-4 h-4 text-emerald-500" /> : <ArrowDownRight className="w-4 h-4 text-red-500" />}
                        <span className={`text-sm font-semibold ${isPositive ? 'text-emerald-600' : 'text-red-600'}`}>{kpi.format === 'currency' ? '$' + Math.abs(Number(change)).toLocaleString() : kpi.format === 'currency-decimal' ? '$' + Math.abs(Number(change)).toFixed(2) : Math.abs(Number(change)).toFixed(1) + '%'} {t({ es: 'vs anterior', en: 'vs previous' })}</span>
                    </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                    <MetricBox label={t({ es: 'Actual', en: 'Current' })} value={fmt(kpi.value, kpi.format)} color={atTarget ? 'emerald' : 'amber'} />
                    <MetricBox label={t({ es: 'Meta', en: 'Target' })} value={fmt(kpi.target, kpi.format)} color="gray" />
                    <MetricBox label={t({ es: 'Referencia', en: 'Benchmark' })} value={fmt(kpi.benchmark, kpi.format)} color="brand" />
                </div>
                <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                            <XAxis dataKey="period" tick={{ fontSize: 10 }} stroke="#9ca3af" />
                            <YAxis tick={{ fontSize: 10 }} stroke="#9ca3af" />
                            <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={v => [fmt(v, kpi.format), t(kpi.label)]} />
                            <ReferenceLine y={kpi.target} stroke="#059669" strokeDasharray="4 4" label={{ value: t({ es: 'Meta', en: 'Target' }), fontSize: 10, fill: '#059669' }} />
                            <Line type="monotone" dataKey="value" stroke="#8B3FD9" strokeWidth={2} dot={{ r: 5, fill: '#8B3FD9' }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
                <div><p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Desglose', en: 'Breakdown' })}</p><div className="p-3 glass-panel"><p className="text-sm text-brand-dark leading-relaxed">{t(kpi.detail)}</p></div></div>
                <div><p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Análisis de Tendencia', en: 'Trend Analysis' })}</p><div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20"><p className="text-sm text-blue-800 leading-relaxed">{t(kpi.trend)}</p></div></div>
            </div>
        </div>
    )
}

function DeptDetailModal({ dept, onClose }) {
    const { t } = useLanguage()
    const status = varianceStatus(dept.variance)
    const DeptIcon = dept.icon
    return (
        <div>
            <div className={`px-6 py-4 border-b flex items-center justify-between ${Math.abs(dept.variance) > 5 ? 'bg-red-500/10 border-red-500/20' : Math.abs(dept.variance) > 3 ? 'bg-amber-500/10 border-amber-500/20' : 'bg-white/40 hairline'}`}>
                <div className="flex items-center gap-3"><DeptIcon className="w-5 h-5 text-brand-muted" /><div><h3 className="text-sm font-bold text-brand-dark">{t(DEPT_LABELS[dept.dept])} -- {t({ es: 'Detalle de Presupuesto', en: 'Budget Detail' })}</h3><p className="text-[11px] text-brand-muted">{t(CURRENT_PERIOD.month)} | {t({ es: 'Variación', en: 'Variance' })}: {dept.variance > 0 ? '+' : ''}{dept.variance}%</p></div></div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                    <MetricBox label={t({ es: 'Presupuesto', en: 'Budget' })} value={'$' + dept.budget.toLocaleString()} color="gray" />
                    <MetricBox label={t({ es: 'Real', en: 'Actual' })} value={'$' + dept.actual.toLocaleString()} color={dept.variance > 3 ? 'red' : dept.variance > 0 ? 'amber' : 'emerald'} />
                    <MetricBox label={t({ es: 'Variación', en: 'Variance' })} value={(dept.variance > 0 ? '+' : '') + dept.variance + '%'} color={status.color} />
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Detalle por Partida', en: 'Line Item Detail' })}</p>
                    <div className="space-y-1">
                        {dept.items.map((item, i) => {
                            const itemVar = ((item.actual - item.budget) / item.budget * 100).toFixed(1)
                            return (
                                <div key={i} className="flex items-center gap-3 p-2.5 glass-panel">
                                    <span className="text-xs text-brand-dark flex-1">{t(item.line)}</span>
                                    <span className="text-[10px] text-brand-muted">${item.budget.toLocaleString()}</span>
                                    <span className="text-xs font-semibold text-brand-dark">${item.actual.toLocaleString()}</span>
                                    <span className={`text-[10px] font-bold w-10 text-right ${Number(itemVar) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{Number(itemVar) > 0 ? '+' : ''}{itemVar}%</span>
                                </div>
                            )
                        })}
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Explicación de la Variación', en: 'Variance Explanation' })}</p>
                    <div className={`p-3 rounded-xl border ${Math.abs(dept.variance) > 3 ? 'bg-amber-500/10 border-amber-500/20' : 'bg-white/40 border-white/60'}`}>
                        <p className={`text-sm leading-relaxed ${Math.abs(dept.variance) > 3 ? 'text-amber-800' : 'text-brand-dark'}`}>{t(dept.notes)}</p>
                    </div>
                </div>
            </div>
        </div>
    )
}

function CycleDetailModal({ cycle, onClose }) {
    const { t } = useLanguage()
    return (
        <div>
            <div className={`px-6 py-4 border-b flex items-center justify-between ${cycle.status === 'current' ? 'bg-blue-500/10 border-blue-500/20' : 'bg-white/40 hairline'}`}>
                <div className="flex items-center gap-3"><RefreshCcw className="w-5 h-5 text-brand-accent" /><div><h3 className="text-sm font-bold text-brand-dark">{t(cycle.cycle)} -- {t({ es: 'Desglose de ROI', en: 'ROI Breakdown' })}</h3><p className="text-[11px] text-brand-muted">{cycle.period}</p></div></div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="text-center py-2"><p className="text-4xl font-bold text-brand-primary font-display">{cycle.roi}%</p><p className="text-xs text-brand-muted mt-1">{t({ es: 'Retorno de Inversión', en: 'Return on Investment' })}</p></div>
                <div className="grid grid-cols-2 gap-3">
                    <MetricBox label={t({ es: 'Inversión', en: 'Investment' })} value={'$' + cycle.investment.toLocaleString()} color="gray" />
                    <MetricBox label={t({ es: 'Ahorro de Costos', en: 'Cost Savings' })} value={'$' + cycle.costSavings.toLocaleString()} color="emerald" />
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Desglose de Ahorros', en: 'Savings Breakdown' })}</p>
                    <div className="space-y-2">
                        {cycle.breakdown.map((b, i) => (
                            <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                                <div className="flex-1 min-w-0"><p className="text-xs font-semibold text-brand-dark">{t(b.item)}</p><p className="text-[10px] text-brand-muted">{t(b.description)}</p></div>
                                <span className="text-sm font-bold text-emerald-600 flex-shrink-0">${b.saving.toLocaleString()}</span>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                    <MetricBox label={t({ es: 'Bienestar', en: 'Wellbeing' })} value={'+' + cycle.wellbeingGain + '%'} color="emerald" />
                    <MetricBox label={t({ es: 'Incidentes Evitados', en: 'Incidents Avoided' })} value={String(cycle.incidentsAvoided)} color="brand" />
                    <MetricBox label={t({ es: 'Satisf. Familiar', en: 'Family Sat.' })} value={cycle.familySat + '%'} color="emerald" />
                </div>
                <div><p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Análisis', en: 'Analysis' })}</p><div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20"><p className="text-sm text-blue-800 leading-relaxed">{t(cycle.details)}</p></div></div>
            </div>
        </div>
    )
}

function ResidentCostModal({ resident, onClose }) {
    const { t } = useLanguage()
    const diff = resident.dailyCost - Number(avgResidentCost)
    return (
        <div>
            <div className="px-6 py-4 border-b hairline bg-white/40 flex items-center justify-between">
                <div className="flex items-center gap-3"><Users2 className="w-5 h-5 text-brand-accent" /><div><h3 className="text-sm font-bold text-brand-dark">{resident.name} -- {t({ es: 'Detalle de Costo', en: 'Cost Detail' })}</h3><p className="text-[11px] text-brand-muted">{t({ es: 'Habitación', en: 'Room' })} {resident.room} | {t({ es: 'Complejidad', en: 'Complexity' })}: {t(COMPLEXITY_LABELS[resident.complexity])}</p></div></div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="text-center py-2">
                    <p className="text-4xl font-bold text-brand-dark font-display">${resident.dailyCost}</p>
                    <p className="text-xs text-brand-muted mt-1">{t({ es: 'por día', en: 'per day' })}</p>
                    <div className="flex items-center justify-center gap-1 mt-1">
                        {resident.trend === 'down' ? <ArrowDownRight className="w-4 h-4 text-emerald-500" /> : resident.trend === 'up' ? <ArrowUpRight className="w-4 h-4 text-red-500" /> : <Minus className="w-4 h-4 text-gray-400" />}
                        <span className={`text-xs font-semibold ${resident.trend === 'down' ? 'text-emerald-600' : resident.trend === 'up' ? 'text-red-600' : 'text-gray-500'}`}>{resident.trend === 'down' ? t({ es: 'Disminuyendo', en: 'Decreasing' }) : resident.trend === 'up' ? t({ es: 'Aumentando', en: 'Increasing' }) : t({ es: 'Estable', en: 'Stable' })}</span>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <MetricBox label={t({ es: 'Est. Mensual', en: 'Monthly Est.' })} value={'$' + (resident.dailyCost * 30).toLocaleString()} color="gray" />
                    <MetricBox label={t({ es: 'Complejidad', en: 'Complexity' })} value={t(COMPLEXITY_LABELS[resident.complexity])} color={resident.complexity === 'Muy Alto' ? 'red' : resident.complexity === 'Alto' ? 'amber' : 'emerald'} />
                </div>
                <div><p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Factores de Costo', en: 'Cost Drivers' })}</p><div className="p-3 glass-panel"><p className="text-sm text-brand-dark leading-relaxed">{t(resident.factors)}</p></div></div>
                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                    <div className="flex items-start gap-2">
                        <Info className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                        <p className="text-xs text-blue-800 leading-relaxed">{t({ es: `El promedio de la unidad es de $${avgResidentCost}/día. Este residente está ${diff > 0 ? '$' + diff.toFixed(2) + ' por encima' : '$' + Math.abs(diff).toFixed(2) + ' por debajo'} del promedio. Los costos más altos se correlacionan con la complejidad clínica y las necesidades de cuidado especializado.`, en: `Facility average is $${avgResidentCost}/day. This resident is ${diff > 0 ? '$' + diff.toFixed(2) + ' above' : '$' + Math.abs(diff).toFixed(2) + ' below'} average. Higher costs correlate with clinical complexity and specialized care needs.` })}</p>
                    </div>
                </div>
            </div>
        </div>
    )
}

function MetricBox({ label, value, color }) {
    const colors = { emerald: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700', amber: 'bg-amber-500/10 border-amber-500/20 text-amber-700', red: 'bg-red-500/10 border-red-500/20 text-red-700', gray: 'bg-white/40 border-white/60 text-gray-700', brand: 'bg-brand-primary/10 border-brand-primary/20 text-brand-primary' }
    return (
        <div className={`p-3 rounded-xl border text-center ${colors[color] || colors.gray}`}>
            <p className="text-[10px] uppercase font-semibold tracking-wider opacity-70">{label}</p>
            <p className="text-lg font-bold mt-0.5">{value}</p>
        </div>
    )
}

function ProfileField({ icon: Icon, label, value, valueColor }) {
    return (
        <div className="flex items-start gap-2.5 p-3 glass-panel">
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
        { key: 'name', label: { es: 'Nombre Completo', en: 'Full Name' }, type: 'text' }, { key: 'title', label: { es: 'Título / Puesto', en: 'Title / Role' }, type: 'text' },
        { key: 'license', label: { es: 'Número de Licencia', en: 'License Number' }, type: 'text' }, { key: 'specialization', label: { es: 'Especialización', en: 'Specialization' }, type: 'text' },
        { key: 'email', label: { es: 'Correo', en: 'Email' }, type: 'email' }, { key: 'phone', label: { es: 'Teléfono', en: 'Phone' }, type: 'tel' },
        { key: 'office', label: { es: 'Ubicación de Oficina', en: 'Office Location' }, type: 'text' }, { key: 'institution', label: { es: 'Institución', en: 'Institution' }, type: 'text' },
        { key: 'education', label: { es: 'Formación', en: 'Education' }, type: 'text' }, { key: 'certifications', label: { es: 'Certificaciones', en: 'Certifications' }, type: 'text' },
        { key: 'shiftStart', label: { es: 'Inicio de Turno', en: 'Shift Start' }, type: 'time' }, { key: 'shiftEnd', label: { es: 'Fin de Turno', en: 'Shift End' }, type: 'time' },
    ]
    return (
        <div>
            <div className="px-6 py-4 border-b hairline flex items-center justify-between bg-white/40">
                <div className="flex items-center gap-3">
                    <Pencil className="w-5 h-5 text-brand-accent" />
                    <div><h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Editar Perfil', en: 'Edit Profile' })}</h3><p className="text-[11px] text-brand-muted">{t({ es: 'Actualiza tu información personal y profesional', en: 'Update your personal and professional information' })}</p></div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {fields.map(f => (
                        <div key={f.key}>
                            <label className="block text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t(f.label)}</label>
                            <input type={f.type} value={form[f.key] || ''} onChange={e => update(f.key, e.target.value)} className="glass-input w-full px-3 py-2 text-sm focus:outline-none text-brand-dark" />
                        </div>
                    ))}
                </div>
                <div>
                    <label className="block text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Biografía', en: 'Bio' })}</label>
                    <textarea rows={3} value={form.bio || ''} onChange={e => update('bio', e.target.value)} className="glass-input w-full px-3 py-2 text-sm focus:outline-none resize-none text-brand-dark" />
                </div>
            </div>
            <div className="px-6 py-4 border-t hairline flex justify-end gap-2">
                <button onClick={onClose} className="glass-btn px-4 py-2 text-sm font-medium text-brand-dark">{t({ es: 'Cancelar', en: 'Cancel' })}</button>
                <button onClick={() => onSave(form)} className="btn-primary flex items-center gap-2 px-5 py-2 text-sm font-semibold transition-colors"><Save className="w-4 h-4" /> {t({ es: 'Guardar Cambios', en: 'Save Changes' })}</button>
            </div>
        </div>
    )
}
