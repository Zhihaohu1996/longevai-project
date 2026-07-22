import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { Eye, EyeOff, CheckCircle2, ShieldAlert } from 'lucide-react'
import { LogoMark } from '../components/Logo'
import { useLanguage } from '../i18n/LanguageContext'
import { api } from '../lib/apiClient'
import LanguageSelector from '../components/LanguageSelector'

export default function ResetPassword() {
    const [params] = useSearchParams()
    const token = params.get('token') || ''
    const { t } = useLanguage()
    const navigate = useNavigate()

    const [password, setPassword] = useState('')
    const [confirm, setConfirm] = useState('')
    const [show, setShow] = useState(false)
    const [error, setError] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [done, setDone] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (password.length < 10) {
            setError(t({ es: 'La contraseña debe tener al menos 10 caracteres', en: 'Password must be at least 10 characters' }))
            return
        }
        if (password !== confirm) {
            setError(t({ es: 'Las contraseñas no coinciden', en: 'Passwords do not match' }))
            return
        }
        setSubmitting(true)
        setError('')
        try {
            await api.post('/auth/reset-password', { token, password })
            setDone(true)
            setTimeout(() => navigate('/login'), 2500)
        } catch (err) {
            setError(err?.status === 401
                ? t({ es: 'El enlace es inválido o expiró. Solicite uno nuevo.', en: 'The link is invalid or expired. Request a new one.' })
                : t({ es: 'No se pudo restablecer la contraseña', en: 'Could not reset the password' }))
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="min-h-screen bg-transparent relative overflow-y-auto">
            <div className="fixed inset-0 opacity-60 pointer-events-none">
                <div className="absolute top-16 left-16 w-72 h-72 bg-brand-primary/20 rounded-full blur-[130px]" />
                <div className="absolute bottom-16 right-16 w-96 h-96 bg-brand-accent/25 rounded-full blur-[150px]" />
            </div>

            <div className="relative z-10 w-full max-w-md mx-auto px-6 py-10">
                <div className="flex justify-end mb-4"><LanguageSelector variant="light" /></div>
                <div className="text-center mb-8">
                    <LogoMark size={64} radius="rounded-3xl" className="mb-3" />
                    <h1 className="text-2xl font-bold text-brand-dark tracking-tight">Longev<span className="text-gradient">Ai</span></h1>
                </div>

                <div className="glass-card p-7">
                    {done ? (
                        <div className="text-center py-4">
                            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
                            <h2 className="text-lg font-semibold text-brand-dark mb-1">{t({ es: 'Contraseña actualizada', en: 'Password updated' })}</h2>
                            <p className="text-brand-muted text-sm">{t({ es: 'Redirigiéndolo a iniciar sesión…', en: 'Redirecting you to sign in…' })}</p>
                        </div>
                    ) : !token ? (
                        <div className="text-center py-4">
                            <ShieldAlert className="w-12 h-12 text-amber-500 mx-auto mb-3" />
                            <h2 className="text-lg font-semibold text-brand-dark mb-1">{t({ es: 'Enlace inválido', en: 'Invalid link' })}</h2>
                            <p className="text-brand-muted text-sm mb-4">{t({ es: 'Falta el token de restablecimiento.', en: 'The reset token is missing.' })}</p>
                            <Link to="/login" className="text-brand-accent hover:text-brand-accent-dark text-sm">{t({ es: '← Volver a iniciar sesión', en: '← Back to sign in' })}</Link>
                        </div>
                    ) : (
                        <>
                            <h2 className="text-xl font-semibold text-brand-dark mb-1">{t({ es: 'Nueva contraseña', en: 'New password' })}</h2>
                            <p className="text-brand-muted text-sm mb-5">{t({ es: 'Elija una contraseña de al menos 10 caracteres', en: 'Choose a password of at least 10 characters' })}</p>

                            {error && (
                                <div className="bg-red-500/10 border border-red-500/20 text-red-700 text-sm rounded-xl px-4 py-3 mb-4">{error}</div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-brand-dark mb-1.5">{t({ es: 'Nueva contraseña', en: 'New password' })}</label>
                                    <div className="relative">
                                        <input
                                            type={show ? 'text' : 'password'}
                                            value={password}
                                            onChange={(e) => { setPassword(e.target.value); setError('') }}
                                            className="glass-input w-full px-4 py-2.5 text-sm text-brand-dark placeholder-brand-muted/50 focus:outline-none pr-12"
                                            placeholder="••••••••"
                                        />
                                        <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-dark">
                                            {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-brand-dark mb-1.5">{t({ es: 'Confirmar contraseña', en: 'Confirm password' })}</label>
                                    <input
                                        type={show ? 'text' : 'password'}
                                        value={confirm}
                                        onChange={(e) => { setConfirm(e.target.value); setError('') }}
                                        className="glass-input w-full px-4 py-2.5 text-sm text-brand-dark placeholder-brand-muted/50 focus:outline-none"
                                        placeholder="••••••••"
                                    />
                                </div>
                                <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-[15px] disabled:opacity-60 disabled:cursor-not-allowed">
                                    {submitting ? t({ es: 'Guardando…', en: 'Saving…' }) : t({ es: 'Restablecer contraseña', en: 'Reset password' })}
                                </button>
                            </form>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}
