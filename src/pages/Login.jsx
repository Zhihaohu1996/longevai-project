import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Home } from 'lucide-react'
import { RoleIcon } from '../components/RoleIcons'
import { LogoMark } from '../components/Logo'
import { useLanguage } from '../i18n/LanguageContext'
import LanguageSelector from '../components/LanguageSelector'

export default function Login() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState('')
    const navigate = useNavigate()
    const { t } = useLanguage()

    const handleSubmit = (e) => {
        e.preventDefault()
        if (!email || !password) {
            setError(t({ es: 'Por favor complete todos los campos', en: 'Please fill in all fields' }))
            return
        }
        localStorage.setItem('longevai-auth', 'true')
        navigate('/hub')
    }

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

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
                    <div className="glass-card p-7">
                        <h2 className="text-xl font-semibold text-brand-dark mb-1">{t({ es: 'Bienvenido de nuevo', en: 'Welcome back' })}</h2>
                        <p className="text-brand-muted text-sm mb-5">{t({ es: 'Inicie sesión para acceder a sus paneles', en: 'Sign in to access your dashboards' })}</p>

                        {error && (
                            <div className="bg-red-500/10 border border-red-500/20 text-red-700 text-sm rounded-xl px-4 py-3 mb-4">
                                {error}
                            </div>
                        )}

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
                                <button type="button" className="text-brand-accent hover:text-brand-accent-dark transition-colors">
                                    {t({ es: '¿Olvidó su contraseña?', en: 'Forgot password?' })}
                                </button>
                            </div>

                            <button
                                type="submit"
                                className="btn-primary w-full py-3 text-[15px]"
                            >
                                {t({ es: 'Iniciar Sesión', en: 'Sign In' })}
                            </button>
                        </form>
                    </div>

                    <div className="glass-card p-6">
                        <p className="text-brand-muted text-xs font-semibold uppercase tracking-wider mb-3">{t({ es: 'Acceso Rápido · Modo Dev', en: 'Quick Access · Dev Mode' })}</p>
                        <div className="grid grid-cols-2 gap-2">
                            {[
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
                                { id: 'patient-360', label: t({ es: 'Paciente 360°', en: 'Patient 360°' }) },
                                { id: 'patient-portal', label: t({ es: 'Portal del Paciente', en: 'Patient Portal' }) },
                            ].map((d) => (
                                <button
                                    key={d.id}
                                    onClick={() => {
                                        localStorage.setItem('longevai-auth', 'true')
                                        navigate(`/dashboard/${d.id}`)
                                    }}
                                    className="glass-btn flex items-center gap-2 px-3 py-2 text-left text-sm text-brand-dark"
                                >
                                    <RoleIcon roleId={d.id} size={16} className="flex-shrink-0" />
                                    <span className="truncate">{d.label}</span>
                                </button>
                            ))}
                            <button
                                onClick={() => {
                                    localStorage.setItem('longevai-auth', 'true')
                                    navigate('/hub')
                                }}
                                className="col-span-2 flex items-center justify-center gap-2 px-3 py-2 bg-brand-accent/15 hover:bg-brand-accent/25 border border-brand-accent/25 rounded-xl text-sm font-medium text-brand-accent-dark hover:text-brand-dark transition-all"
                            >
                                <Home className="w-4 h-4" /> {t({ es: 'Panel Principal', en: 'Dashboard Hub' })}
                            </button>
                        </div>
                    </div>
                </div>

                <p className="text-center text-brand-muted/60 text-xs mt-6">
                    LongevAi v2.0 · © 2025 Amatista Life
                </p>
            </div>
        </div>
    )
}
