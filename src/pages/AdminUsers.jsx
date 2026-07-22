import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, UserPlus, Users, Mail, Check, Lock, Loader2, ShieldCheck, UserX, FileCheck, XCircle } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { LogoMark } from '../components/Logo'
import LanguageSelector from '../components/LanguageSelector'
import { useUsers, useCreateStaff, useUpdateUser, useInviteFamily } from '../data/users'
import { useResidents } from '../data/nursing'
import { useResidentConsents, useCaptureConsent, useRevokeConsent } from '../data/consents'

const CONSENT_TYPES = [
  { id: 'PRIVACY_NOTICE', es: 'Aviso de privacidad', en: 'Privacy notice' },
  { id: 'DATA_PROCESSING', es: 'Tratamiento de datos', en: 'Data processing' },
  { id: 'INTL_TRANSFER_AI', es: 'Transferencia internacional (IA · Claude)', en: 'Intl. transfer (AI · Claude)' },
]

const STAFF_ROLES = [
  { id: 'GERONTOLOGIST', es: 'Gerontólogo', en: 'Gerontologist' },
  { id: 'GERIATRICIAN', es: 'Geriatra', en: 'Geriatrician' },
  { id: 'FAMILY_DOCTOR', es: 'Médico Familiar', en: 'Family Doctor' },
  { id: 'PSYCHOLOGIST', es: 'Psicólogo', en: 'Psychologist' },
  { id: 'PHYSIOTHERAPIST', es: 'Fisioterapeuta', en: 'Physiotherapist' },
  { id: 'NUTRITIONIST', es: 'Nutriólogo', en: 'Nutritionist' },
  { id: 'CHEF', es: 'Chef', en: 'Chef' },
  { id: 'NURSE', es: 'Enfermería', en: 'Nursing' },
  { id: 'FINANCE', es: 'Finanzas', en: 'Finance' },
  { id: 'CEO', es: 'CEO', en: 'CEO' },
  { id: 'OWNER', es: 'Propietario/Admin', en: 'Owner/Admin' },
]
const roleLabel = (id) => STAFF_ROLES.find((r) => r.id === id) ?? { es: id, en: id }

function Banner({ ok, children }) {
  return (
    <div className={`flex items-center gap-2 text-[13px] rounded-lg px-3 py-2 border ${ok ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-red-700 bg-red-50 border-red-200'}`}>
      {ok ? <Check className="w-4 h-4 flex-shrink-0" /> : <UserX className="w-4 h-4 flex-shrink-0" />}
      {children}
    </div>
  )
}

export default function AdminUsers() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const { users, isLoading, isError, error } = useUsers()
  const { residents } = useResidents()
  const createStaff = useCreateStaff()
  const updateUser = useUpdateUser()
  const inviteFamily = useInviteFamily()

  const [staff, setStaff] = useState({ email: '', fullName: '', role: 'NURSE', language: 'ES' })
  const [fam, setFam] = useState({ residentId: '', email: '', fullName: '', relation: '', language: 'ES' })
  const [consentResidentId, setConsentResidentId] = useState('')
  const [grantedByName, setGrantedByName] = useState('')
  const { status: consentStatus } = useResidentConsents(consentResidentId)
  const captureConsent = useCaptureConsent()
  const revokeConsent = useRevokeConsent()

  const loc = 'es-MX'
  const isForbidden = error?.status === 403

  const submitStaff = (e) => {
    e.preventDefault()
    if (!staff.email || !staff.fullName) return
    createStaff.mutate(staff, { onSuccess: () => setStaff({ email: '', fullName: '', role: 'NURSE', language: 'ES' }) })
  }
  const submitFam = (e) => {
    e.preventDefault()
    if (!fam.residentId || !fam.email || !fam.fullName) return
    inviteFamily.mutate(fam, { onSuccess: () => setFam({ residentId: '', email: '', fullName: '', relation: '', language: 'ES' }) })
  }

  if (isForbidden) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-center px-6">
        <Lock className="w-10 h-10 text-slate-400" />
        <p className="text-slate-600">{t({ es: 'Solo el propietario/administrador puede gestionar usuarios.', en: 'Only the owner/admin can manage users.' })}</p>
        <button onClick={() => navigate(-1)} className="text-brand-accent underline text-sm">{t({ es: 'Volver', en: 'Back' })}</button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-5 py-3 flex items-center justify-between">
          <button onClick={() => navigate('/hub')} className="flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900">
            <ArrowLeft className="w-4 h-4" /> {t({ es: 'Panel Principal', en: 'Dashboard Hub' })}
          </button>
          <LanguageSelector variant="light" />
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-5 py-6">
        <div className="flex items-center gap-3 mb-5">
          <LogoMark size={36} radius="rounded-xl" />
          <div>
            <h1 className="text-lg font-bold text-brand-dark flex items-center gap-2"><Users className="w-5 h-5 text-brand-accent" /> {t({ es: 'Gestión de usuarios', en: 'User management' })}</h1>
            <p className="text-xs text-slate-500">{t({ es: 'Altas de personal y familiares. Cada cuenta recibe un enlace por correo para configurar su contraseña.', en: 'Provision staff and family. Each account gets an emailed link to set its password.' })}</p>
          </div>
        </div>

        {/* Forms */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {/* Create staff */}
          <form onSubmit={submitStaff} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h2 className="text-sm font-bold text-brand-dark flex items-center gap-2"><UserPlus className="w-4 h-4 text-brand-accent" /> {t({ es: 'Alta de personal', en: 'Add staff' })}</h2>
            <input type="email" required placeholder={t({ es: 'Correo', en: 'Email' })} value={staff.email} onChange={(e) => setStaff({ ...staff, email: e.target.value })} className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2" />
            <input type="text" required placeholder={t({ es: 'Nombre completo', en: 'Full name' })} value={staff.fullName} onChange={(e) => setStaff({ ...staff, fullName: e.target.value })} className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2" />
            <div className="flex gap-2">
              <select value={staff.role} onChange={(e) => setStaff({ ...staff, role: e.target.value })} className="flex-1 text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white">
                {STAFF_ROLES.map((r) => <option key={r.id} value={r.id}>{t(r)}</option>)}
              </select>
              <select value={staff.language} onChange={(e) => setStaff({ ...staff, language: e.target.value })} className="w-24 text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white">
                <option value="ES">ES</option><option value="EN">EN</option>
              </select>
            </div>
            <button type="submit" disabled={createStaff.isPending} className="btn-primary w-full py-2 text-sm rounded-lg disabled:opacity-60 flex items-center justify-center gap-2">
              {createStaff.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
              {t({ es: 'Crear y enviar invitación', en: 'Create & send invite' })}
            </button>
            {createStaff.isSuccess && <Banner ok>{t({ es: 'Invitación enviada a', en: 'Invite sent to' })} <b>{createStaff.data?.user?.email}</b> · {t({ es: 'bandeja de salida', en: 'outbox' })}</Banner>}
            {createStaff.isError && <Banner ok={false}>{createStaff.error?.status === 409 ? t({ es: 'Ese correo ya existe.', en: 'That email already exists.' }) : t({ es: 'No se pudo crear el usuario.', en: 'Could not create the user.' })}</Banner>}
          </form>

          {/* Invite family */}
          <form onSubmit={submitFam} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h2 className="text-sm font-bold text-brand-dark flex items-center gap-2"><UserPlus className="w-4 h-4 text-turquesa-txt" /> {t({ es: 'Invitar familiar', en: 'Invite family' })}</h2>
            <select required value={fam.residentId} onChange={(e) => setFam({ ...fam, residentId: e.target.value })} className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white">
              <option value="">{t({ es: 'Residente…', en: 'Resident…' })}</option>
              {residents.map((r) => <option key={r.id} value={r.id}>{r.name}{r.room ? ` · ${r.room}` : ''}</option>)}
            </select>
            <input type="email" required placeholder={t({ es: 'Correo del familiar', en: 'Family email' })} value={fam.email} onChange={(e) => setFam({ ...fam, email: e.target.value })} className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2" />
            <div className="flex gap-2">
              <input type="text" required placeholder={t({ es: 'Nombre', en: 'Name' })} value={fam.fullName} onChange={(e) => setFam({ ...fam, fullName: e.target.value })} className="flex-1 text-sm border border-slate-300 rounded-lg px-3 py-2" />
              <input type="text" placeholder={t({ es: 'Parentesco', en: 'Relation' })} value={fam.relation} onChange={(e) => setFam({ ...fam, relation: e.target.value })} className="w-28 text-sm border border-slate-300 rounded-lg px-3 py-2" />
            </div>
            <button type="submit" disabled={inviteFamily.isPending} className="btn-primary w-full py-2 text-sm rounded-lg disabled:opacity-60 flex items-center justify-center gap-2">
              {inviteFamily.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
              {t({ es: 'Invitar y vincular', en: 'Invite & link' })}
            </button>
            {inviteFamily.isSuccess && <Banner ok>{t({ es: 'Familiar invitado y vinculado al residente.', en: 'Family invited and linked to the resident.' })}</Banner>}
            {inviteFamily.isError && <Banner ok={false}>{inviteFamily.error?.status === 409 ? t({ es: 'Ese correo pertenece a otra cuenta.', en: 'That email belongs to another account.' }) : t({ es: 'No se pudo invitar.', en: 'Could not invite.' })}</Banner>}
          </form>
        </div>

        {/* Consent capture (LFPDPPP) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6">
          <h2 className="text-sm font-bold text-brand-dark flex items-center gap-2 mb-3"><FileCheck className="w-4 h-4 text-brand-accent" /> {t({ es: 'Consentimientos (LFPDPPP)', en: 'Consents (LFPDPPP)' })}</h2>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <select value={consentResidentId} onChange={(e) => setConsentResidentId(e.target.value)} className="text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white">
              <option value="">{t({ es: 'Residente…', en: 'Resident…' })}</option>
              {residents.map((r) => <option key={r.id} value={r.id}>{r.name}{r.room ? ` · ${r.room}` : ''}</option>)}
            </select>
            {consentResidentId && (
              <input type="text" placeholder={t({ es: 'Nombre del representante legal', en: 'Legal representative name' })} value={grantedByName} onChange={(e) => setGrantedByName(e.target.value)} className="flex-1 min-w-[220px] text-sm border border-slate-300 rounded-lg px-3 py-2" />
            )}
          </div>

          {consentResidentId && consentStatus && (
            <ul className="flex flex-col gap-2">
              {CONSENT_TYPES.map((ct) => {
                const s = consentStatus[ct.id] ?? { granted: false, id: null }
                return (
                  <li key={ct.id} className="flex items-center justify-between gap-3 border border-slate-200 rounded-lg px-3 py-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {s.granted
                        ? <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        : <XCircle className="w-4 h-4 text-slate-300 flex-shrink-0" />}
                      <div className="min-w-0">
                        <div className="text-sm text-slate-800">{t(ct)}</div>
                        <div className="text-[11px] text-slate-400">
                          {s.granted
                            ? t({ es: 'Otorgado', en: 'Granted' }) + (s.grantedByName ? ` · ${s.grantedByName}` : '')
                            : t({ es: 'No otorgado', en: 'Not granted' })}
                        </div>
                      </div>
                    </div>
                    {s.granted ? (
                      <button
                        onClick={() => revokeConsent.mutate({ id: s.id, residentId: consentResidentId })}
                        disabled={revokeConsent.isPending}
                        className="text-[11px] font-semibold px-2.5 py-1 rounded-full border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors disabled:opacity-50"
                      >
                        {t({ es: 'Revocar', en: 'Revoke' })}
                      </button>
                    ) : (
                      <button
                        onClick={() => captureConsent.mutate({ residentId: consentResidentId, type: ct.id, grantedByName: grantedByName || 'Representante legal' })}
                        disabled={captureConsent.isPending}
                        className="text-[11px] font-semibold px-2.5 py-1 rounded-full border border-brand-accent/30 text-brand-accent hover:bg-brand-accent/[0.06] transition-colors disabled:opacity-50"
                      >
                        {t({ es: 'Registrar', en: 'Record' })}
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          {consentResidentId && (
            <p className="text-[11px] text-slate-400 mt-2">{t({ es: 'La transferencia internacional (IA) es requisito para que el Copiloto envíe datos del residente a Claude.', en: "International transfer (AI) is required before the Copilot may send this resident's data to Claude." })}</p>
          )}
        </div>

        {/* User list */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{t({ es: 'Cuentas', en: 'Accounts' })}</span>
            <span className="text-xs text-slate-400">{users.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-200">
                  <th className="px-4 py-2 font-semibold">{t({ es: 'Nombre', en: 'Name' })}</th>
                  <th className="px-4 py-2 font-semibold">{t({ es: 'Correo', en: 'Email' })}</th>
                  <th className="px-4 py-2 font-semibold">{t({ es: 'Rol', en: 'Role' })}</th>
                  <th className="px-4 py-2 font-semibold">{t({ es: 'Último acceso', en: 'Last login' })}</th>
                  <th className="px-4 py-2 font-semibold text-right">{t({ es: 'Estado', en: 'Status' })}</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400"><Loader2 className="w-5 h-5 animate-spin inline" /></td></tr>
                ) : isError ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-red-600">{t({ es: 'No se pudieron cargar las cuentas.', en: 'Could not load accounts.' })}</td></tr>
                ) : users.map((u) => (
                  <tr key={u.id} className="border-b border-slate-100 hover:bg-slate-50/60">
                    <td className="px-4 py-2.5 text-slate-800">{u.fullName}</td>
                    <td className="px-4 py-2.5 text-slate-500">{u.email}</td>
                    <td className="px-4 py-2.5"><span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">{t(roleLabel(u.role))}</span></td>
                    <td className="px-4 py-2.5 text-slate-400 text-xs tabular-nums">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString(loc, { dateStyle: 'short', timeStyle: 'short' }) : t({ es: 'nunca', en: 'never' })}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        onClick={() => updateUser.mutate({ id: u.id, isActive: !u.isActive })}
                        disabled={updateUser.isPending}
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border transition-colors disabled:opacity-50 ${u.isActive ? 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-red-50 hover:text-red-700 hover:border-red-200' : 'text-slate-500 bg-slate-50 border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200'}`}
                        title={t({ es: u.isActive ? 'Desactivar' : 'Reactivar', en: u.isActive ? 'Deactivate' : 'Reactivate' })}
                      >
                        {u.isActive ? <ShieldCheck className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}
                        {t({ es: u.isActive ? 'Activo' : 'Inactivo', en: u.isActive ? 'Active' : 'Inactive' })}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
