import { CalendarClock, CircleAlert } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { proximaVisita, DECISION_FRECUENCIAS } from './calendario'

/**
 * «Fecha de la próxima visita programada (autocalculada por el sistema)» — el
 * último reactivo del Bloque 7 en F-01, F-03, F-04 y F-05.
 *
 * Estaba bloqueado en los cinco formatos «hasta que Dirección cierre el
 * calendario maestro», y eso era pasarse de prudente: §11 SÍ publica las
 * semanas de cada disciplina, y el ciclo del residente da la fecha de inicio.
 * La fecha es aritmética sobre dos datos publicados.
 *
 * Lo que sigue abierto es la decisión 1 — si el anclaje a semanas es la
 * política definitiva frente a un intervalo puro — así que la fecha se muestra
 * CON esa nota. F-02 sí sigue bloqueado: su frecuencia es justamente la mitad
 * sin resolver de esa decisión.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

export default function ProximaVisita({ formato, cycle, ahora, cargando = false, error = false }) {
  const { lang } = useLanguage()

  if (cargando) {
    return (
      <p className="text-[12.5px] text-brand-muted">
        {lang === 'en' ? 'Reading the resident’s cycle…' : 'Leyendo el ciclo del residente…'}
      </p>
    )
  }
  if (error) {
    return (
      <p className="flex items-start gap-1.5 text-[12.5px] text-red-800">
        <CircleAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        {lang === 'en'
          ? 'The cycle could not be read (network or server error), so the date cannot be derived — unknown, not absent.'
          : 'No se pudo leer el ciclo (error de red o del servidor), así que la fecha no se puede derivar — se desconoce, no está ausente.'}
      </p>
    )
  }

  const r = proximaVisita({ formato, cycle, ahora })

  const semanas = r.semanas?.length
    ? (lang === 'en' ? 'Published weeks: ' : 'Semanas publicadas: ') + r.semanas.join(', ')
    : null

  if (r.estado === 'SIN_CICLO' || r.estado === 'SIN_DISCIPLINA') {
    return (
      <div className="text-[12.5px] text-brand-muted">
        {r.estado === 'SIN_CICLO'
          ? lang === 'en'
            ? 'No active 16-week cycle for this resident, so there is no calendar to read the next visit from.'
            : 'Sin ciclo de 16 semanas activo para este residente, así que no hay calendario del cual leer la próxima visita.'
          : lang === 'en'
            ? 'This format is not one of the five disciplines the master calendar schedules.'
            : 'Este formato no es una de las cinco disciplinas que agenda el calendario maestro.'}
        {semanas && <div className="mt-0.5">{semanas}</div>}
      </div>
    )
  }

  if (r.estado === 'FUERA_DEL_CICLO') {
    return (
      <div className="text-[12.5px] text-ink">
        {lang === 'en'
          ? `Week ${r.semanaActual} of 16 — this discipline's last visit of the cycle was week ${r.ultima}. The next one belongs to the following cycle, which has not started.`
          : `Semana ${r.semanaActual} de 16 — la última visita de esta disciplina en el ciclo fue la semana ${r.ultima}. La siguiente pertenece al ciclo que aún no empieza.`}
        <div className="mt-0.5 text-brand-muted">{semanas}</div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <CalendarClock className="w-4 h-4 text-turquesa-txt shrink-0" />
        <span className="font-display font-semibold text-[15px] text-ink tabular-nums">{r.fecha}</span>
        <span className="px-2.5 py-1 rounded-pill bg-turquesa/18 border border-turquesa/50 text-[12px] text-ink">
          {lang === 'en' ? `week ${r.semana}` : `semana ${r.semana}`}
          {r.anotacion ? ` · ${t(r.anotacion, lang)}` : ''}
        </span>
        {r.parcial && (
          <span className="text-[11.5px] text-brand-muted">
            {lang === 'en' ? 'a cut, not a full visit' : 'un corte, no una visita completa'}
          </span>
        )}
      </div>
      <div className="mt-1 text-[11.5px] text-brand-muted">
        {lang === 'en' ? `Currently week ${r.semanaActual} of 16. ` : `Hoy es la semana ${r.semanaActual} de 16. `}
        {semanas}
      </div>
      {/* La fecha sale del calendario publicado; el anclaje a semanas sigue a
          revisión, y quien lea la fecha tiene que saberlo. */}
      <p className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-snug text-amber-700">
        <CircleAlert className="w-3 h-3 shrink-0 mt-0.5" />
        {lang === 'en'
          ? `Derived from the master calendar (Manual §11) and this resident's cycle. Pending decision ${DECISION_FRECUENCIAS.numero} — whether visits stay anchored to cycle weeks — is still with ${t(DECISION_FRECUENCIAS.decide, lang)}.`
          : `Derivada del calendario maestro (Manual §11) y del ciclo de este residente. La decisión pendiente ${DECISION_FRECUENCIAS.numero} — si las visitas siguen ancladas a las semanas del ciclo — sigue en ${t(DECISION_FRECUENCIAS.decide, lang)}.`}
      </p>
    </div>
  )
}
