import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Home } from 'lucide-react'
import { RoleIcon } from '../components/RoleIcons'
import { LogoMark } from '../components/Logo'
import { useLanguage } from '../i18n/LanguageContext'
import { useAuth } from '../auth/AuthContext'
import { api } from '../lib/apiClient'
import { routeForRole, DEV_ACCOUNTS, DEV_PASSWORD } from '../lib/roleRoutes'
import LanguageSelector from '../components/LanguageSelector'

export default function Login() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [mode, setMode] = useState('login') // 'login' | 'forgot'
    const [notice, setNotice] = useState('')
    const navigate = useNavigate()
    const { t } = useLanguage()
    const { login } = useAuth()

    const mapError = (e) => {
        if (e?.code === 'NETWORK') return t({ es: 'Sin conexión con el servidor', en: 'No connection to the server' })
        if (e?.status === 401) return t({ es: 'Correo o contraseña incorrectos', en: 'Incorrect email or password' })
        if (e?.status === 429) return t({ es: 'Demasiados intentos, espere un momento', en: 'Too many attempts, please wait a moment' })
        return t({ es: 'No se pudo iniciar sesión', en: 'Could not sign in' })
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!email || !password) {
            setError(t({ es: 'Por favor complete todos los campos', en: 'Please fill in all fields' }))
            return
        }
        setSubmitting(true)
        setError('')
        try {
            const data = await login(email, password)
            navigate(routeForRole(data.user.role))
        } catch (err) {
            setError(mapError(err))
        } finally {
            setSubmitting(false)
        }
    }

    // Request a password-reset link. Always shows the same confirmation (the
    // server never reveals whether the email exists — no account enumeration).
    const handleForgot = async (e) => {
        e.preventDefault()
        if (!email) {
            setError(t({ es: 'Ingrese su correo electrónico', en: 'Enter your email' }))
            return
        }
        setSubmitting(true)
        setError('')
        let requestReached = true
        try {
            await api.post('/auth/forgot-password', { email })
        } catch (err) {
            // Server errors are swallowed (never signal account existence), but
            // a NETWORK failure means nothing was sent — saying "link sent"
            // would strand the user waiting for a mail that cannot arrive.
            if (err?.code === 'NETWORK') {
                requestReached = false
                setError(t({ es: 'Sin conexión con el servidor. Intente de nuevo.', en: 'No connection to the server. Please try again.' }))
            }
        } finally {
            setSubmitting(false)
            if (requestReached) {
                setNotice(t({
                    es: 'Si el correo está registrado, le enviamos un enlace para restablecer su contraseña (válido 30 minutos).',
                    en: "If the email is registered, we've sent a link to reset your password (valid 30 minutes).",
                }))
            }
        }
    }

    // DEV ONLY: quick-access buttons perform a REAL login against the seeded
    // accounts, then route by the role the server returns.
    const runDevLogin = async (loginEmail, destOverride) => {
        setError('')
        setSubmitting(true)
        try {
            const data = await login(loginEmail, DEV_PASSWORD)
            navigate(destOverride ?? routeForRole(data.user.role))
        } catch (err) {
            setError(mapError(err))
        } finally {
            setSubmitting(false)
        }
    }

    const devButtons = [
        { id: 'gerontologist', label: t({ es: 'Gerontólogo', en: 'Gerontologist' }) },
        { id: 'geriatrician', label: t({ es: 'Geriatra', en: 'Geriatrician' }) },
        { id: 'family-doctor', label: t({ es: 'Médico Familiar', en: 'Family Doctor' }) },
        { id: 'psychologist', label: t({ es: 'Psicólogo', en: 'Psychologist' }) },
        { id: 'physiotherapist', label: t({ es: 'Fisioterapeuta', en: 'Physiotherapist' }) },
        { id: 'nutritionist', label: t({ es: 'Nutriólogo', en: 'Nutritionist' }) },
        { id: 'chef', label: 'Chef' },
        { id: 'nursing', label: t({ es: 'Enfermería', en: 'Nursing' }) },
        { id: 'ceo', label: t({ es: 'CEO Ejecutivo', en: 'CEO Executive' }) },
        { id: 'finance', label: t({ es: 'Finanzas', en: 'Finance' }) },
        { id: 'family', label: t({ es: 'Portal Familiar', en: 'Family Portal' }) },
    ].filter((d) => DEV_ACCOUNTS[d.id])

    return (
        <div className="min-h-screen bg-transparent relative overflow-y-auto">
            {/* Soft brand blobs layered over the ambient mesh */}
            <div className="fixed inset-0 opacity-60 pointer-events-none">
                <div className="absolute top-16 left-16 w-72 h-72 bg-brand-primary/20 rounded-full blur-[130px]" />
                <div className="absolute bottom-16 right-16 w-96 h-96 bg-brand-accent/25 rounded-full blur-[150px]" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-brand-primary-light/15 rounded-full blur-[140px]" />
            </div>

            <div className="relative z-10 w-full max-w-4xl mx-auto px-6 py-10">
                {/* Language Selector */}
                <div className="flex justify-end mb-4">
                    <LanguageSelector variant="light" />
                </div>

                <div className="text-center mb-8">
                    <LogoMark size={72} radius="rounded-3xl" className="mb-3" />
                    <h1 className="text-3xl font-bold text-brand-dark tracking-tight">
                        Longev<span className="text-gradient">Ai</span>
                    </h1>
                    <p className="text-brand-muted text-sm mt-1">{t({ es: 'Amatista Life · Plataforma de Inteligencia en Cuidado', en: 'Amatista Life · Care Intelligence Platform' })}</p>
                </div>

                <div className={`grid grid-cols-1 ${import.meta.env.DEV ? 'md:grid-cols-2' : ''} gap-5 items-start ${import.meta.env.DEV ? '' : 'max-w-md mx-auto'}`}>
                    <div className="glass-card p-7">
                        <h2 className="text-xl font-semibold text-brand-dark mb-1">
                            {mode === 'forgot'
                                ? t({ es: 'Restablecer contraseña', en: 'Reset password' })
                                : t({ es: 'Bienvenido de nuevo', en: 'Welcome back' })}
                        </h2>
                        <p className="text-brand-muted text-sm mb-5">
                            {mode === 'forgot'
                                ? t({ es: 'Le enviaremos un enlace para restablecerla', en: "We'll email you a link to reset it" })
                                : t({ es: 'Inicie sesión para acceder a sus paneles', en: 'Sign in to access your dashboards' })}
                        </p>

                        {error && (
                            <div className="bg-red-500/10 border border-red-500/20 text-red-700 text-sm rounded-xl px-4 py-3 mb-4">
                                {error}
                            </div>
                        )}
                        {notice && (
                            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 text-sm rounded-xl px-4 py-3 mb-4">
                                {notice}
                            </div>
                        )}

                        {mode === 'forgot' ? (
                            <form onSubmit={handleForgot} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-brand-dark mb-1.5">{t({ es: 'Correo electrónico', en: 'Email' })}</label>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => { setEmail(e.target.value); setError(''); setNotice('') }}
                                        className="glass-input w-full px-4 py-2.5 text-sm text-brand-dark placeholder-brand-muted/50 focus:outline-none"
                                        placeholder="you@amatista.life"
                                    />
                                </div>
                                <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-[15px] disabled:opacity-60 disabled:cursor-not-allowed">
                                    {submitting ? t({ es: 'Enviando…', en: 'Sending…' }) : t({ es: 'Enviar enlace', en: 'Send reset link' })}
                                </button>
                                <button type="button" onClick={() => { setMode('login'); setError(''); setNotice('') }} className="w-full text-center text-sm text-brand-accent hover:text-brand-accent-dark transition-colors">
                                    {t({ es: '← Volver a iniciar sesión', en: '← Back to sign in' })}
                                </button>
                            </form>
                        ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-brand-dark mb-1.5">{t({ es: 'Correo electrónico', en: 'Email' })}</label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => { setEmail(e.target.value); setError('') }}
                                    className="glass-input w-full px-4 py-2.5 text-sm text-brand-dark placeholder-brand-muted/50 focus:outline-none"
                                    placeholder="you@amatista.life"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-brand-dark mb-1.5">{t({ es: 'Contraseña', en: 'Password' })}</label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={password}
                                        onChange={(e) => { setPassword(e.target.value); setError('') }}
                                        className="glass-input w-full px-4 py-2.5 text-sm text-brand-dark placeholder-brand-muted/50 focus:outline-none pr-12"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-dark transition-colors"
                                    >
                                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                    </button>
                                </div>
                            </div>

                            <div className="flex items-center justify-between text-sm">
                                <label className="flex items-center gap-2 text-brand-muted cursor-pointer">
                                    <input type="checkbox" className="rounded border-brand-muted/30 bg-white/60 text-brand-accent focus:ring-brand-accent" />
                                    {t({ es: 'Recordarme', en: 'Remember me' })}
                                </label>
                                <button type="button" onClick={() => { setMode('forgot'); setError(''); setNotice('') }} className="text-brand-accent hover:text-brand-accent-dark transition-colors">
                                    {t({ es: '¿Olvidó su contraseña?', en: 'Forgot password?' })}
                                </button>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="btn-primary w-full py-3 text-[15px] disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {submitting
                                    ? t({ es: 'Iniciando…', en: 'Signing in…' })
                                    : t({ es: 'Iniciar Sesión', en: 'Sign In' })}
                            </button>
                        </form>
                        )}
                    </div>

                    {import.meta.env.DEV && (
                        <div className="glass-card p-6">
                            <p className="text-brand-muted text-xs font-semibold uppercase tracking-wider mb-3">{t({ es: 'Acceso Rápido · Modo Dev', en: 'Quick Access · Dev Mode' })}</p>
                            <div className="grid grid-cols-2 gap-2">
                                {devButtons.map((d) => (
                                    <button
                                        key={d.id}
                                        disabled={submitting}
                                        onClick={() => runDevLogin(DEV_ACCOUNTS[d.id])}
                                        className="glass-btn flex items-center gap-2 px-3 py-2 text-left text-sm text-brand-dark disabled:opacity-60"
                                    >
                                        <RoleIcon roleId={d.id} size={16} className="flex-shrink-0" />
                                        <span className="truncate">{d.label}</span>
                                    </button>
                                ))}
                                <button
                                    disabled={submitting}
                                    onClick={() => runDevLogin('owner@longevai.test', '/hub')}
                                    className="col-span-2 flex items-center justify-center gap-2 px-3 py-2 bg-brand-accent/15 hover:bg-brand-accent/25 border border-brand-accent/25 rounded-xl text-sm font-medium text-brand-accent-dark hover:text-brand-dark transition-all disabled:opacity-60"
                                >
                                    <Home className="w-4 h-4" /> {t({ es: 'Panel Principal', en: 'Dashboard Hub' })}
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <p className="text-center text-brand-muted/60 text-xs mt-6">
                    LongevAi v2.0 · © 2025 Amatista Life
                </p>
            </div>
        </div>
    )
}
