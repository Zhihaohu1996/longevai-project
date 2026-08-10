import { useState } from 'react'
import { Lock, CircleAlert } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { useAuth } from '../../auth/AuthContext'
import { useResidentCareCycle } from '../../data/carecycle'
import { ahoraMs } from '../../data/tarjetas'
import {
  CAMPOS_IDENTIFICACION,
  TIPOS_DE_VISITA,
  TENSION_TIPO_VISITA,
  CLAVE_TIPO_VISITA,
  resolverIdentificacion,
  fechaHoraLocal,
} from './bloque0'

/**
 * Bloque 0 rendered from what the platform actually holds.
 *
 * Until now this block printed «autollenado por el sistema» under every one of
 * its eight fields and filled none of them — the label was a promise, not a
 * behaviour. Manual §2.2 makes the block load-bearing: hallazgo 2 («las fechas
 * las pone el sistema, no se escriben») and hallazgo 4 («sexo y edad vienen
 * precargados… y son de sólo lectura») are both fixed by this block working.
 *
 * Four fields are live, one is a value the booklet itself prints, two are
 * declared gaps with their owner, and one carries a contradiction between the
 * documents that engineering must not resolve.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

function Campo({ label, children, nota }) {
  return (
    <div className="px-3 py-2 rounded-2xl bg-white/45 border border-white/60">
      <div className="text-[10.5px] uppercase tracking-wide text-brand-muted">{label}</div>
      {children}
      {nota}
    </div>
  )
}

export default function Identificacion({ bloque, residente, residentId, responses, onChange, showFieldId }) {
  const { lang } = useLanguage()
  const { user } = useAuth()
  // Loading and failure are not "no active cycle": the block used to state
  // «Sin ciclo de 16 semanas activo» while the query was still in flight or had
  // errored, which reads as a clinical fact about the resident.
  const { cycle, isLoading: cargaCiclo, isError: errCiclo } = useResidentCareCycle(residentId)

  // «Timestamp automático» — stamped once when the capture opens, through the
  // store's opaque helper so the component body never calls an impure clock.
  // The definitive timestamp belongs to signing, which is disabled.
  const [abiertoEn] = useState(ahoraMs)

  const valores = resolverIdentificacion({ residente, cycle, usuario: user, ahora: abiertoEn })
  const tipoVisita = responses?.[CLAVE_TIPO_VISITA] ?? null

  return (
    <div>
      <div className="grid sm:grid-cols-2 gap-2">
        {bloque.campos.map((c) => {
          const meta = CAMPOS_IDENTIFICACION[c.clave]
          const label = (
            <span className="flex items-center gap-1.5 flex-wrap">
              {showFieldId && <span className="font-mono text-[9.5px] text-brand-muted/80">{c.clave}</span>}
              {t(c.label, lang)}
            </span>
          )

          /* ── The field the documents contradict each other about ───────── */
          if (meta?.origen === 'CAPTURA') {
            return (
              <div key={c.clave} className="px-3 py-2 rounded-2xl bg-white/45 border border-white/60 sm:col-span-2">
                <div className="text-[10.5px] uppercase tracking-wide text-brand-muted mb-1.5">{label}</div>
                <div className="flex flex-wrap gap-1.5">
                  {TIPOS_DE_VISITA.map((tv) => (
                    <button
                      key={tv.valor}
                      type="button"
                      aria-pressed={tipoVisita === tv.valor}
                      aria-label={`${t(c.label, lang)} ${t(tv.label, lang)}`}
                      onClick={() => onChange(CLAVE_TIPO_VISITA, tv.valor)}
                      className={`min-h-[44px] px-4 rounded-pill border text-[12.5px] ${
                        tipoVisita === tv.valor
                          ? 'bg-turquesa/25 border-turquesa/60 text-ink'
                          : 'bg-white/45 border-white/60 text-brand-muted'
                      }`}
                    >
                      {t(tv.label, lang)}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-snug text-amber-700">
                  <CircleAlert className="w-3 h-3 shrink-0 mt-0.5" />
                  {t(TENSION_TIPO_VISITA.nota, lang)}
                </p>
              </div>
            )
          }

          /* ── Published in the booklet as a value ───────────────────────── */
          if (meta?.origen === 'PUBLICADO') {
            return (
              <Campo key={c.clave} label={label}>
                <div className="text-[13.5px] text-ink">{meta.valor}</div>
              </Campo>
            )
          }

          /* ── In the booklet, absent from the data model ────────────────── */
          if (meta?.origen === 'SIN_MODELAR') {
            return (
              <Campo
                key={c.clave}
                label={label}
                nota={
                  <p className="mt-1 flex items-start gap-1.5 text-[11px] leading-snug text-amber-700">
                    <Lock className="w-3 h-3 shrink-0 mt-0.5" />
                    {t(meta.falta, lang)}
                  </p>
                }
              >
                <div className="text-[13.5px] text-brand-muted">
                  {lang === 'en' ? 'not modelled' : 'sin modelar'}
                </div>
              </Campo>
            )
          }

          /* ── Filled by the platform ────────────────────────────────────── */
          const valor = c.clave === 'fechaHora' ? fechaHoraLocal(valores.fechaHora, lang) : valores[c.clave]
          return (
            <Campo
              key={c.clave}
              label={label}
              nota={
                valor == null ? (
                  <p className="mt-0.5 text-[11px] text-brand-muted">
                    {c.clave === 'cicloSemana'
                      ? cargaCiclo
                        ? lang === 'en'
                          ? 'Reading the cycle…'
                          : 'Leyendo el ciclo…'
                        : errCiclo
                          ? lang === 'en'
                            ? 'The cycle could not be read (network or server error) — unknown, not absent.'
                            : 'No se pudo leer el ciclo (error de red o del servidor) — se desconoce, no está ausente.'
                          : lang === 'en'
                            ? 'No active 16-week cycle for this resident.'
                            : 'Sin ciclo de 16 semanas activo para este residente.'
                      : lang === 'en'
                        ? 'Select a resident.'
                        : 'Seleccione un residente.'}
                  </p>
                ) : null
              }
            >
              <div className={`text-[13.5px] ${valor == null ? 'text-brand-muted italic' : 'text-ink'}`}>
                {valor ?? (lang === 'en' ? 'not available' : 'sin dato')}
              </div>
            </Campo>
          )
        })}
      </div>

      <p className="mt-2 text-[11.5px] text-brand-muted">
        {lang === 'en'
          ? 'Read-only. The date is stamped by the system and never typed — Manual §2.2, finding 2. The definitive timestamp is the signature’s, and signing is disabled.'
          : 'Sólo lectura. La fecha la pone el sistema y nunca se escribe — Manual §2.2, hallazgo 2. El timestamp definitivo es el de la firma, y la firma está deshabilitada.'}
      </p>
    </div>
  )
}
