import { CalendarDays } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { DISCIPLINAS, HITOS, DECISION_FRECUENCIAS, calendarioMaestro } from './calendario'

/**
 * Manual §11's master calendar, with this form's own weeks picked out.
 *
 * It sits behind the cadence line in the capture panel because it is that line
 * elaborated: a specialist opening F-01 sees not only "weeks 2, 6, 10 and 14"
 * but who else is with them in week 2 and what milestone that week has to
 * produce. «Planes activos» in week 2 is a commitment three disciplines share.
 *
 * It is a table, not a schedule: no resident is placed on it, because the
 * frequencies are still Manual §12.1 decision 1 and nothing persists a cycle
 * start date. The pending decision is printed under it rather than resolved.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

export default function CalendarioMaestro({ formato }) {
  const { lang } = useLanguage()
  const semanas = calendarioMaestro()
  const mia = DISCIPLINAS.find((d) => d.formato === formato)

  return (
    <details className="rounded-2xl border border-brand-muted/30 bg-white/40 px-4 py-3">
      <summary className="min-h-[44px] flex items-center gap-2 cursor-pointer text-[12.5px] text-brand-muted">
        <CalendarDays className="w-4 h-4 text-turquesa-txt" />
        {lang === 'en'
          ? 'Master calendar of the cycle — who else works each week, and its milestone'
          : 'Calendario maestro del ciclo — quién más trabaja cada semana y su hito'}
        <span className="text-[11px]">Manual §11</span>
      </summary>

      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-[12px] border-collapse">
          <thead>
            <tr className="text-left text-brand-muted">
              <th className="font-normal py-1 pr-2">{lang === 'en' ? 'Wk' : 'Sem'}</th>
              {DISCIPLINAS.map((d) => (
                <th key={d.clave} className="font-normal py-1 px-2 whitespace-nowrap">
                  {t(d.label, lang)}
                </th>
              ))}
              <th className="font-normal py-1 pl-2">{lang === 'en' ? 'Milestone' : 'Hito'}</th>
            </tr>
          </thead>
          <tbody>
            {semanas.map((s) => {
              const esMia = mia?.semanas.includes(s.semana)
              return (
                <tr
                  key={s.semana}
                  className={esMia ? 'bg-turquesa/12' : undefined}
                >
                  <td className="py-1 pr-2 tabular-nums text-ink">{s.semana}</td>
                  {DISCIPLINAS.map((d) => {
                    const v = s.visitas.find((x) => x.disciplina === d.clave)
                    return (
                      <td key={d.clave} className="py-1 px-2 whitespace-nowrap">
                        {v && (
                          <span className={d.formato === formato ? 'text-ink font-medium' : 'text-brand-muted'}>
                            {/* Hollow for the geriatrician's week-8 cut, filled
                                for a full visit — the table's own distinction. */}
                            {v.parcial ? '○' : '●'}
                            {v.anotacion && ` ${t(v.anotacion, lang)}`}
                          </span>
                        )}
                      </td>
                    )
                  })}
                  <td className="py-1 pl-2 text-ink">{HITOS[s.semana] ? t(HITOS[s.semana], lang) : ''}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-[11.5px] leading-relaxed text-amber-700">
        <b>
          {lang === 'en'
            ? `Pending decision ${DECISION_FRECUENCIAS.numero} · ${t(DECISION_FRECUENCIAS.decide, lang)}.`
            : `Decisión pendiente ${DECISION_FRECUENCIAS.numero} · ${t(DECISION_FRECUENCIAS.decide, lang)}.`}
        </b>{' '}
        {t(DECISION_FRECUENCIAS.texto, lang)}
      </p>
      <p className="mt-1.5 text-[11.5px] leading-relaxed text-brand-muted">{t(DECISION_FRECUENCIAS.notaAdicional, lang)}</p>
    </details>
  )
}
