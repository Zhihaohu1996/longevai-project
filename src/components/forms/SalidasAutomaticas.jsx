import { FileOutput, Lock, Quote } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { SALIDAS_AUTOMATICAS, REGLA_INFORME_FAMILIA, salidasGenerables } from './salidas'

/**
 * Manual §9 — the six documents the module is supposed to produce on its own.
 *
 * It belongs beside the signature because the first of them, «Nota de
 * valoración por especialista», is triggered «al firmar»: this is the list of
 * what a signature sets in motion, and today it sets nothing in motion.
 *
 * Each one carries its own blocker rather than a shared apology. They are
 * waiting on different things, and «pending persistence» would hide that the
 * direction dashboard is actually waiting on a weighting decision nobody in
 * engineering is entitled to make.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

export default function SalidasAutomaticas() {
  const { lang } = useLanguage()
  const generables = salidasGenerables().length

  return (
    <div className="rounded-2xl bg-white/45 border border-white/60 px-4 py-3 mb-3">
      <div className="flex items-center gap-2 mb-1">
        <FileOutput className="w-4 h-4 text-turquesa-txt" />
        <span className="font-display font-semibold text-[13.5px] text-ink">
          {lang === 'en' ? 'What signing produces' : 'Qué produce la firma'}
        </span>
        <span className="text-[11px] text-brand-muted">Manual §9</span>
      </div>
      <p className="text-[11.5px] text-brand-muted mb-2">
        {lang === 'en'
          ? `${SALIDAS_AUTOMATICAS.length} documents the module generates from data already captured. ${generables} of them can be generated today.`
          : `${SALIDAS_AUTOMATICAS.length} documentos que el módulo genera a partir de los datos ya capturados. Hoy se pueden generar ${generables}.`}
      </p>

      <ul className="space-y-2">
        {SALIDAS_AUTOMATICAS.map((s) => (
          <li key={s.clave} className="rounded-2xl bg-white/50 border border-white/60 px-3 py-2">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[12.5px] text-ink font-medium">{t(s.documento, lang)}</span>
              <span className="text-[11.5px] text-brand-muted">
                {t(s.cuando, lang)} · {t(s.recibe, lang)}
              </span>
            </div>
            <p className="text-[11.5px] text-brand-muted">{t(s.contiene, lang)}</p>
            {s.bloqueadoPor && (
              <p className="mt-1 flex items-start gap-1.5 text-[11.5px] leading-snug text-amber-700">
                <Lock className="w-3 h-3 shrink-0 mt-0.5" />
                {t(s.bloqueadoPor, lang)}
              </p>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-2 rounded-2xl border border-turquesa/45 bg-turquesa/12 px-3 py-2 flex gap-2">
        <Quote className="w-3.5 h-3.5 text-turquesa-txt shrink-0 mt-0.5" />
        <p className="text-[12px] leading-relaxed text-ink">{t(REGLA_INFORME_FAMILIA, lang)}</p>
      </div>
    </div>
  )
}
