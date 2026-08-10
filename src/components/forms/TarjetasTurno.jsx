import { useEffect, useState } from 'react'
import { Lock, Check, X, Clock3, BellRing, Video, UserRound, ClipboardList } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { useTarjetas, marcarTarjeta, ahoraMs } from '../../data/tarjetas'
import {
  ANATOMIA_TARJETA,
  MOTIVOS_NO_HECHO,
  HORAS_REGLA_DE_ORO,
  NO_HECHAS_PARA_ALERTA,
  NUESTRO_RACHA,
  rompeReglaDeOro,
  alertaPorNoHechas,
} from './tarjetas'
import { adherenciaDe, faltaPersonalRepetida, motivoMasFrecuente } from './planes'
import { TURNOS_ORDEN, TURNO_LABEL } from '../../data/turnos'

/**
 * F-06's main view — «El sistema muestra las tarjetas generadas por los
 * especialistas... Cada tarjeta tiene dos botones grandes.»
 *
 * With the Manual §6 plan engine in F-01, cards now exist: the physiotherapist
 * generates them from Block 6 and this screen marks them. Two published rules
 * run live — a "no hecho" is not accepted without a catalog reason, and three
 * consecutive "no hechas" raise the prescriber alert (shown, not sent: there
 * is no server). The 24-hour golden rule shows as a badge on the card that
 * broke it.
 *
 * What remains genuinely missing is «Cómo se hace»: the 15-second video needs
 * the institutional catalog, so the slot renders locked with that reason.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

function Tarjeta({ tarjeta, ahora, residentId }) {
  const { lang } = useLanguage()
  const [eligiendoMotivo, setEligiendoMotivo] = useState(false)

  const marcas = tarjeta.marcas ?? []
  const ultima = marcas[marcas.length - 1] ?? null
  const alerta = alertaPorNoHechas(marcas)
  const rota = ahora != null && rompeReglaDeOro(tarjeta, ahora)

  const [fallo, setFallo] = useState(false)

  const commit = (estado, motivo = undefined) => {
    // The store stamps time and shift; the screen only reports the choice.
    // A false here means the device could not store it (quota, private mode):
    // the card would simply not change and the nurse would have no way to tell
    // a lost mark from a slow one.
    const guardado = marcarTarjeta(residentId, tarjeta.id, estado, motivo)
    setFallo(!guardado)
    setEligiendoMotivo(false)
  }

  return (
    <div className="rounded-2xl bg-white/45 border border-white/60 px-4 py-3 mb-2.5">
      {fallo && (
        <div className="mb-2 rounded-xl border border-red-500/45 bg-red-500/10 px-3 py-2 text-[12px] text-red-900">
          {lang === 'en'
            ? 'The mark could NOT be stored on this device (storage full or private mode). It is not recorded — try again or report it.'
            : 'La marca NO se pudo guardar en este dispositivo (almacenamiento lleno o modo privado). No queda registrada — inténtelo de nuevo o repórtelo.'}
        </div>
      )}
      {/* Título */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display font-semibold text-[15px] text-ink">{t(tarjeta.titulo, lang)}</span>
        {rota && (
          <span
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-pill bg-red-500/15 border border-red-500/40 text-[11px] text-red-800"
            title={
              lang === 'en'
                ? `Golden rule broken: no card is left unmarked for more than ${HORAS_REGLA_DE_ORO} hours. The window restarts at each mark.`
                : `Regla de oro rota: ninguna tarjeta queda sin marcar más de ${HORAS_REGLA_DE_ORO} horas. La ventana reinicia con cada marca.`
            }
          >
            <Clock3 className="w-3 h-3" />
            {lang === 'en' ? `over ${HORAS_REGLA_DE_ORO} h unmarked` : `más de ${HORAS_REGLA_DE_ORO} h sin marcar`}
          </span>
        )}
      </div>

      {/* Quién la indicó · Especialista y fecha */}
      <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-brand-muted">
        <UserRound className="w-3 h-3" />
        {tarjeta.indicadoPor?.especialista} · {tarjeta.indicadoPor?.fecha}
        {tarjeta.indicadoPor?.formatoNuestro && (
          <span className="glass-chip px-1.5 py-0.5 text-[10px]" title={lang === 'en' ? 'Ours: the published content is the specialist and the date' : 'Nuestro: el contenido publicado es el especialista y la fecha'}>
            ✚ {tarjeta.indicadoPor.formato}
          </span>
        )}
        <span>
          · {(tarjeta.dias ?? []).join(' ')} · {t(TURNO_LABEL[tarjeta.turno] ?? { es: tarjeta.turno }, lang)}
        </span>
      </p>

      {/* Cómo se hace — the genuinely missing piece, shown as such */}
      <p className="mt-1.5 flex items-start gap-1.5 text-[11.5px] text-brand-muted">
        <Video className="w-3 h-3 shrink-0 mt-0.5" />
        {/* F-06 p.2 (y=1398) publica la celda entera: «Video de 15 segundos
            O IMAGEN del catálogo institucional». La alternativa importa: una
            imagen es mucho más barata de producir que 60 videos, así que
            omitirla encarecía el hueco que se le pide a Dirección. */}
        {lang === 'en'
          ? '15-second video or image from the institutional catalog — pending that catalog (requested from Clinical Direction)'
          : 'Video de 15 segundos o imagen del catálogo institucional — pendiente de ese catálogo (solicitado a Dirección Clínica)'}
      </p>

      {/* Cuándo detener · «Señales de alarma explícitas» — explicit means the
          nurse reads WHICH ones here, not that they exist somewhere else. */}
      <div className="mt-1.5 text-[12px] leading-snug">
        <span className="text-brand-muted">{lang === 'en' ? 'When to stop' : 'Cuándo detener'}: </span>
        <span className="text-ink">{tarjeta.senalDetener}</span>
        {(tarjeta.senalesAlarma ?? []).length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1.5">
            {tarjeta.senalesAlarma.map((sa) => (
              <span
                key={sa.valor}
                className="px-2.5 py-1 rounded-pill bg-amber-500/15 border border-amber-500/40 text-[11.5px] text-amber-900"
              >
                {t(sa.label, lang)}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Progresión — «cómo progresar» */}
      {tarjeta.progresion && (
        <p className="mt-1 text-[12px] leading-snug">
          <span className="text-brand-muted">{lang === 'en' ? 'Progression' : 'Progresión'}: </span>
          <span className="text-ink">{tarjeta.progresion}</span>
        </p>
      )}

      {/* Botones — the two big ones */}
      {!eligiendoMotivo ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => commit('HECHO')}
            className="min-h-[48px] px-5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-800 text-[14px] font-medium inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            {lang === 'en' ? 'Done' : 'Hecho'}
          </button>
          <button
            type="button"
            onClick={() => setEligiendoMotivo(true)}
            className="min-h-[48px] px-5 rounded-2xl bg-white/50 border border-white/70 text-ink text-[14px] font-medium inline-flex items-center gap-2"
          >
            <X className="w-4 h-4 text-brand-muted" />
            {lang === 'en' ? 'Not done' : 'No hecho'}
          </button>
          {ultima && (
            <span className="text-[11.5px] text-brand-muted">
              {marcas.length} {lang === 'en' ? 'marks · last' : 'marcas · última'}:{' '}
              {ultima.estado === 'HECHO' ? (lang === 'en' ? 'done' : 'hecha') : lang === 'en' ? 'not done' : 'no hecha'} (
              {t(TURNO_LABEL[ultima.turno] ?? { es: ultima.turno }, lang)})
            </span>
          )}
        </div>
      ) : (
        <div className="mt-2.5">
          <p className="text-[12px] text-ink mb-1.5">
            {lang === 'en' ? 'Mandatory reason, from the closed catalog:' : 'Motivo obligatorio, del catálogo cerrado:'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {MOTIVOS_NO_HECHO.map((m) => (
              <button
                key={m.valor}
                type="button"
                onClick={() => commit('NO_HECHO', m.valor)}
                className="min-h-[44px] px-3.5 rounded-pill bg-white/50 border border-white/70 text-[12.5px] text-ink"
              >
                {t(m.label, lang)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setEligiendoMotivo(false)}
              className="min-h-[44px] px-3.5 rounded-pill text-[12.5px] text-brand-muted"
            >
              {lang === 'en' ? 'Cancel' : 'Cancelar'}
            </button>
          </div>
        </div>
      )}

      {/* Tres «no hechas» consecutivas — the prescriber alert, shown not sent */}
      {alerta && (
        <div className="mt-2.5 rounded-2xl border border-amber-500/40 bg-amber-500/12 px-3 py-2.5 flex gap-2">
          <BellRing className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="text-[12px] leading-relaxed text-amber-900">
            {lang === 'en'
              ? `${alerta.racha} consecutive "not done" marks: automatic alert to the specialist who prescribed it, before their next visit. `
              : `${alerta.racha} «no hechas» consecutivas: alerta automática al especialista que la prescribió, antes de su siguiente visita. `}
            <b>
              {lang === 'en'
                ? 'Not sent — there is no server. Tell them yourself.'
                : 'No se ha enviado — no hay servidor. Avísele usted mismo.'}
            </b>
          </p>
        </div>
      )}
    </div>
  )
}

export default function TarjetasTurno({ bloque, residentId }) {
  const { lang } = useLanguage()
  const tarjetas = useTarjetas(residentId)

  // Render-time "now" for the 24-hour badge. Initialised through the store's
  // opaque helper and refreshed by a subscription tick, so the component body
  // never calls an impure clock itself.
  const [ahora, setAhora] = useState(ahoraMs)
  useEffect(() => {
    const id = setInterval(() => setAhora(ahoraMs()), 60_000)
    return () => clearInterval(id)
  }, [])

  const adherencia = adherenciaDe(tarjetas)
  const plantilla = faltaPersonalRepetida(tarjetas)
  const frecuente = motivoMasFrecuente(tarjetas)

  /* ── With cards: the real shift view ─────────────────────────────────── */
  if (residentId && tarjetas.length > 0) {
    return (
      <div>
        <div className="rounded-2xl border border-turquesa/45 bg-turquesa/12 px-4 py-3 mb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-white/60 border border-white/70 text-[12.5px] text-ink tabular-nums">
              <ClipboardList className="w-3.5 h-3.5 text-turquesa-txt" />
              {tarjetas.length} {lang === 'en' ? 'cards' : 'tarjetas'}
            </span>
            {adherencia.pct != null ? (
              <span className="text-[12.5px] text-ink">
                {lang === 'en' ? 'Adherence' : 'Adherencia'} <b className="tabular-nums">{adherencia.pct} %</b>{' '}
                <span className="text-brand-muted">
                  ({adherencia.hechas} {lang === 'en' ? 'done' : 'hechas'} / {adherencia.registradas}{' '}
                  {lang === 'en' ? 'recorded' : 'registradas'})
                </span>
              </span>
            ) : (
              <span className="text-[12.5px] text-brand-muted">
                {lang === 'en' ? 'No marks recorded yet' : 'Sin marcas registradas todavía'}
              </span>
            )}
            {frecuente && (
              <span className="text-[11.5px] text-brand-muted">
                {lang === 'en' ? 'most frequent reason' : 'motivo más frecuente'}: {t(frecuente.label, lang)} ×{frecuente.veces}
              </span>
            )}
          </div>
          {plantilla && (
            <p className="mt-2 text-[12px] leading-relaxed text-amber-900">
              {lang === 'en'
                ? `"Short-staffed" repeated ×${plantilla.veces}: alert to the nursing supervisor and the direction dashboard — a staffing problem, not a clinical one. Not sent: there is no server.`
                : `«Falta de personal» repetido ×${plantilla.veces}: alerta al supervisor de enfermería y al tablero de dirección — es un problema de plantilla, no clínico. No se ha enviado: no hay servidor.`}
            </p>
          )}
          <p className="mt-2 text-[11.5px] text-brand-muted">
            {lang === 'en'
              ? `Golden rule: no card unmarked over ${HORAS_REGLA_DE_ORO} h; ${NO_HECHAS_PARA_ALERTA} consecutive "not done" alert the prescriber.`
              : `Regla de oro: ninguna tarjeta más de ${HORAS_REGLA_DE_ORO} h sin marcar; ${NO_HECHAS_PARA_ALERTA} «no hechas» consecutivas alertan al prescriptor.`}
          </p>
        </div>

        {/* «agrupadas por residente y por hora». The panel already shows one
            resident. The hour cannot be grouped on: FIS-PLAN-03 publishes
            «Turno», not an hour, so a card has no hour to group by — two
            published documents disagree, and the gap is declared rather than
            resolved by inventing a schedule. Grouping runs at the granularity
            the plan actually carries. */}
        {TURNOS_ORDEN.filter((turno) => tarjetas.some((tj) => tj.turno === turno)).map((turno) => (
          <div key={turno} className="mb-3">
            <p className="text-[11.5px] uppercase tracking-wide text-brand-muted mb-1.5">
              {lang === 'en' ? 'Shift' : 'Turno'} {t(TURNO_LABEL[turno], lang)}
            </p>
            {tarjetas
              .filter((tj) => tj.turno === turno)
              .map((tj) => (
                <Tarjeta key={tj.id} tarjeta={tj} ahora={ahora} residentId={residentId} />
              ))}
          </div>
        ))}
        {/* A card whose shift is not one of the three still has to appear. */}
        {tarjetas
          .filter((tj) => !TURNOS_ORDEN.includes(tj.turno))
          .map((tj) => (
            <Tarjeta key={tj.id} tarjeta={tj} ahora={ahora} residentId={residentId} />
          ))}

        <p className="text-[11.5px] text-brand-muted">
          ✚{' '}
          {lang === 'en'
            ? 'F-06 says the cards are grouped "by resident and by hour", but F-01’s FIS-PLAN-03 captures a shift, not an hour, so there is no hour to group by. Grouped by shift and requested from Clinical Direction.'
            : 'F-06 dice que las tarjetas van «agrupadas por residente y por hora», pero FIS-PLAN-03 de F-01 captura turno, no hora, así que no hay hora por la cual agrupar. Se agrupan por turno y está solicitado a Dirección Clínica.'}
        </p>
        <p className="text-[11px] text-brand-muted mt-1">
          {lang === 'en'
            ? '✚ The shift boundaries (06–14 / 14–22 / 22–06) are ours, taken from the nursing dashboard — no document publishes them. Pending confirmation from Dirección de Enfermería.'
            : '✚ Los horarios de turno (06–14 / 14–22 / 22–06) son nuestros, tomados del tablero de enfermería — ningún documento los publica. Pendientes de confirmación de Dirección de Enfermería.'}
        </p>
      </div>
    )
  }

  /* ── Without cards: what the view is, and why it is empty ────────────── */
  return (
    <div>
      <div className="rounded-2xl border border-brand-muted/35 bg-white/40 px-4 py-4 flex gap-3 mb-3">
        <Lock className="w-4 h-4 text-brand-muted shrink-0 mt-0.5" />
        <div>
          <p className="font-display font-semibold text-[13.5px] text-ink mb-1">
            {lang === 'en' ? 'No cards for this resident' : 'Sin tarjetas para este residente'}
          </p>
          <p className="text-[12.5px] leading-relaxed text-brand-muted">{t(bloque.bloqueado.motivo, lang)}</p>
        </div>
      </div>

      {/* What a card will carry, in the order the cuadernillo fixes. */}
      <div className="rounded-2xl bg-white/45 border border-white/60 px-4 py-3 mb-3">
        <p className="font-display font-semibold text-[13px] text-ink mb-2">
          {lang === 'en' ? 'What every card shows' : 'Qué muestra cada tarjeta'}
        </p>
        <ul className="space-y-1.5">
          {ANATOMIA_TARJETA.map((a) => (
            <li key={a.clave} className="flex gap-2 text-[12.5px] leading-snug">
              <span className="text-ink shrink-0 min-w-[120px]">{t(a.elemento, lang)}</span>
              <span className="text-brand-muted">{t(a.contenido, lang)}</span>
            </li>
          ))}
        </ul>
        <div className="flex gap-2 mt-3">
          <span className="min-h-[44px] px-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-800 text-[13.5px] inline-flex items-center gap-1.5">
            <Check className="w-4 h-4" />
            {lang === 'en' ? 'Done' : 'Hecho'}
          </span>
          <span className="min-h-[44px] px-4 rounded-2xl bg-white/50 border border-white/70 text-ink text-[13.5px] inline-flex items-center gap-1.5">
            <X className="w-4 h-4 text-brand-muted" />
            {lang === 'en' ? 'Not done' : 'No hecho'}
          </span>
        </div>
      </div>

      {/* The closed catalog. It is what turns "not done" into information. */}
      <div className="rounded-2xl bg-white/45 border border-white/60 px-4 py-3 mb-3">
        <p className="font-display font-semibold text-[13px] text-ink mb-1">
          {lang === 'en' ? 'If it is "Not done", the reason is mandatory' : 'Si es «No hecho», el motivo es obligatorio'}
        </p>
        <p className="text-[11.5px] text-brand-muted mb-2">
          {lang === 'en' ? 'Closed catalog, six values' : 'Catálogo cerrado, seis valores'}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {MOTIVOS_NO_HECHO.map((m) => (
            <span key={m.valor} className="px-3 py-1.5 rounded-pill bg-white/60 border border-white/70 text-[12.5px] text-ink">
              {t(m.label, lang)}
            </span>
          ))}
        </div>
      </div>

      {/* «Regla de oro» — the sentence that makes the whole module falsifiable. */}
      <div className="rounded-2xl border border-turquesa/45 bg-turquesa/12 px-4 py-3">
        <p className="font-display font-semibold text-[13px] text-ink mb-2">
          {lang === 'en' ? 'Golden rule' : 'Regla de oro'}
        </p>
        <ul className="space-y-2">
          <li className="flex gap-2 text-[12.5px] leading-snug text-ink">
            <Clock3 className="w-3.5 h-3.5 text-turquesa-txt shrink-0 mt-0.5" />
            {lang === 'en'
              ? `No card is left unmarked for more than ${HORAS_REGLA_DE_ORO} hours.`
              : `Ninguna tarjeta queda sin marcar más de ${HORAS_REGLA_DE_ORO} horas.`}
          </li>
          <li className="flex gap-2 text-[12.5px] leading-snug text-ink">
            <BellRing className="w-3.5 h-3.5 text-turquesa-txt shrink-0 mt-0.5" />
            {lang === 'en'
              ? `${NO_HECHAS_PARA_ALERTA} consecutive "not done" marks on the same card raise an automatic alert to the specialist who prescribed it, before their next visit. This is how therapeutic failure is told apart from execution failure, which call for different decisions.`
              : `Tres «no hechas» consecutivas de la misma tarjeta generan alerta automática al especialista que la prescribió, antes de su siguiente visita. Así se distingue el fracaso terapéutico del fracaso de ejecución, que exigen decisiones distintas.`}
          </li>
        </ul>
        <p className="mt-2 text-[11.5px] text-brand-muted">✚ {t(NUESTRO_RACHA.nota, lang)}</p>
        <p className="mt-2 text-[11.5px] text-amber-700">
          {lang === 'en'
            ? 'Both rules run on this screen as soon as cards exist, but nothing routes the alerts: there is no server.'
            : 'Las dos reglas corren en esta pantalla en cuanto hay tarjetas, pero nada encamina las alertas: no hay servidor.'}
        </p>
      </div>
    </div>
  )
}
