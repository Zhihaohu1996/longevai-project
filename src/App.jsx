import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LanguageProvider } from './i18n/LanguageContext'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { routeForRole, ROUTE_ROLE } from './lib/roleRoutes'
import { LogoMark } from './components/Logo'
import Login from './pages/Login'
import DashboardHub from './pages/DashboardHub'
import CEODashboard from './pages/CEODashboard'
import GerontologistDashboard from './pages/GerontologistDashboard'
import GeriatricianDashboard from './pages/GeriatricianDashboard'
import FamilyDoctorDashboard from './pages/FamilyDoctorDashboard'
import PsychologistDashboard from './pages/PsychologistDashboard'
import PhysiotherapistDashboard from './pages/PhysiotherapistDashboard'
import NutritionistDashboard from './pages/NutritionistDashboard'
import ChefDashboard from './pages/ChefDashboard'
import NursingDashboard from './pages/NursingDashboard'
import FinanceDashboard from './pages/FinanceDashboard'
import FamilyPortal from './pages/FamilyPortal'
import Patient360Dashboard from './pages/Patient360Dashboard'
import PatientPortal from './pages/PatientPortal'
import DummyDashboard from './pages/DummyDashboard'
import ResidentReport from './pages/ResidentReport'
import ResetPassword from './pages/ResetPassword'
import AuditLog from './pages/AuditLog'
import AdminUsers from './pages/AdminUsers'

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
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/reset-password" element={<ResetPassword />} />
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
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  )
}
