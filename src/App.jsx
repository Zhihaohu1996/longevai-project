import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LanguageProvider } from './i18n/LanguageContext'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { routeForRole, ROUTE_ROLE } from './lib/roleRoutes'
import { LogoMark } from './components/Logo'
// Login stays eager — it's the unauthenticated entry point, so the first paint
// is instant. Every other page is code-split (React.lazy): each dashboard
// becomes its own chunk fetched on navigation, so the initial bundle no longer
// carries all ~13 dashboards + report/admin/audit at once.
import Login from './pages/Login'

const DashboardHub = lazy(() => import('./pages/DashboardHub'))
const CEODashboard = lazy(() => import('./pages/CEODashboard'))
const GerontologistDashboard = lazy(() => import('./pages/GerontologistDashboard'))
const GeriatricianDashboard = lazy(() => import('./pages/GeriatricianDashboard'))
const FamilyDoctorDashboard = lazy(() => import('./pages/FamilyDoctorDashboard'))
const PsychologistDashboard = lazy(() => import('./pages/PsychologistDashboard'))
const PhysiotherapistDashboard = lazy(() => import('./pages/PhysiotherapistDashboard'))
const NutritionistDashboard = lazy(() => import('./pages/NutritionistDashboard'))
const ChefDashboard = lazy(() => import('./pages/ChefDashboard'))
const NursingDashboard = lazy(() => import('./pages/NursingDashboard'))
const FinanceDashboard = lazy(() => import('./pages/FinanceDashboard'))
const FamilyPortal = lazy(() => import('./pages/FamilyPortal'))
const Patient360Dashboard = lazy(() => import('./pages/Patient360Dashboard'))
const PatientPortal = lazy(() => import('./pages/PatientPortal'))
const DummyDashboard = lazy(() => import('./pages/DummyDashboard'))
const ResidentReport = lazy(() => import('./pages/ResidentReport'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
// Módulo 3 · Etapa 2 — component bench. Renders no resident data and calls no
// API, so it needs no session; remove once the F-01 form is assembled.
const CapturePreview = lazy(() => import('./pages/CapturePreview'))
const FormPreview = lazy(() => import('./pages/FormPreview'))
import { F01 } from './forms/f01-fisioterapia'
import { F02 } from './forms/f02-nutricion'
import { F05 } from './forms/f05-geriatria'
import { F06 } from './forms/f06-enfermeria'
const AuditLog = lazy(() => import('./pages/AuditLog'))
const AdminUsers = lazy(() => import('./pages/AdminUsers'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
})

function FullscreenLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <LogoMark size={56} radius="rounded-3xl" />
      <div className="w-6 h-6 border-2 border-brand-primary/30 border-t-brand-primary rounded-full animate-spin" />
    </div>
  )
}

/**
 * Real auth gate. While the boot /auth/me is in flight we show a loader (so a
 * refresh doesn't flash the login screen). Unauthenticated -> /login.
 * When `role` is given, a user of the wrong role is bounced to their own
 * dashboard (OWNER is the admin and may view any).
 */
function ProtectedRoute({ role, children }) {
  const { isAuthed, loading, user } = useAuth()
  if (loading) return <FullscreenLoader />
  if (!isAuthed) return <Navigate to="/login" replace />
  if (role && user.role !== role && user.role !== 'OWNER') {
    return <Navigate to={routeForRole(user.role)} replace />
  }
  return children
}

// The catch-all /dashboard/:id ("under development") screen keeps its own role
// guard: an authed user may see the placeholder, but only for a route not
// otherwise claimed. It also enforces the role map for any known id.
function GuardedDummy() {
  const { dashboardId } = useParams()
  const role = ROUTE_ROLE[dashboardId]
  return (
    <ProtectedRoute role={role}>
      <DummyDashboard />
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            {/* One Suspense boundary for all lazy routes — shows the branded
                loader (same as the auth-boot loader) while a chunk downloads. */}
            <Suspense fallback={<FullscreenLoader />}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/preview/captura" element={<CapturePreview />} />
              <Route path="/preview/f-01" element={<FormPreview form={F01} />} />
              <Route path="/preview/f-02" element={<FormPreview form={F02} />} />
              <Route path="/preview/f-05" element={<FormPreview form={F05} />} />
              <Route path="/preview/f-06" element={<FormPreview form={F06} />} />
              <Route path="/hub" element={<ProtectedRoute><DashboardHub /></ProtectedRoute>} />
              <Route path="/dashboard/ceo" element={<ProtectedRoute role="CEO"><CEODashboard /></ProtectedRoute>} />
              <Route path="/dashboard/gerontologist" element={<ProtectedRoute role="GERONTOLOGIST"><GerontologistDashboard /></ProtectedRoute>} />
              <Route path="/dashboard/geriatrician" element={<ProtectedRoute role="GERIATRICIAN"><GeriatricianDashboard /></ProtectedRoute>} />
              <Route path="/dashboard/family-doctor" element={<ProtectedRoute role="FAMILY_DOCTOR"><FamilyDoctorDashboard /></ProtectedRoute>} />
              <Route path="/dashboard/psychologist" element={<ProtectedRoute role="PSYCHOLOGIST"><PsychologistDashboard /></ProtectedRoute>} />
              <Route path="/dashboard/physiotherapist" element={<ProtectedRoute role="PHYSIOTHERAPIST"><PhysiotherapistDashboard /></ProtectedRoute>} />
              <Route path="/dashboard/nutritionist" element={<ProtectedRoute role="NUTRITIONIST"><NutritionistDashboard /></ProtectedRoute>} />
              <Route path="/dashboard/chef" element={<ProtectedRoute role="CHEF"><ChefDashboard /></ProtectedRoute>} />
              <Route path="/dashboard/nursing" element={<ProtectedRoute role="NURSE"><NursingDashboard /></ProtectedRoute>} />
              <Route path="/dashboard/finance" element={<ProtectedRoute role="FINANCE"><FinanceDashboard /></ProtectedRoute>} />
              <Route path="/dashboard/family" element={<ProtectedRoute role="FAMILY"><FamilyPortal /></ProtectedRoute>} />
              {/* Patient 360 is a shared clinician record — any authed staff may view. */}
              <Route path="/dashboard/patient-360" element={<ProtectedRoute><Patient360Dashboard /></ProtectedRoute>} />
              <Route path="/dashboard/patient-portal" element={<ProtectedRoute role="RESIDENT"><PatientPortal /></ProtectedRoute>} />
              {/* Printable resident report — any authed staff with resident access. */}
              <Route path="/report/:residentId" element={<ProtectedRoute><ResidentReport /></ProtectedRoute>} />
              <Route path="/audit" element={<ProtectedRoute><AuditLog /></ProtectedRoute>} />
              <Route path="/admin/users" element={<ProtectedRoute><AdminUsers /></ProtectedRoute>} />
              <Route path="/dashboard/:dashboardId" element={<GuardedDummy />} />
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  )
}
