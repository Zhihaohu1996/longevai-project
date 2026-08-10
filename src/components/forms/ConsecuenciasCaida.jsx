import { ArrowRightCircle } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { CONSECUENCIAS_CAIDA, HORAS_REGISTRO_EVENTO } from './tarjetas'

/**
 * «Cada caída registrada dispara automáticamente…» — the three things F-06 says
 * happen on their own when a fall is recorded. The same rule is row 8 of the
 * Manual §8 cross-trigger table.
 *
 * Shown, not sent. Nothing routes them, and a nurse who believes physiotherapy
 * has already been told will not tell them.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

export default function ConsecuenciasCaida() {
  const { lang } = useLanguage()

  return (
    <div className="rounded-2xl border border-violeta/35 bg-violeta/10 px-4 py-3">
      <p className="font-display font-semibold text-[13px] text-ink mb-2">
        {lang === 'en' ? 'A recorded fall triggers automatically' : 'Una caída registrada dispara automáticamente'}
      </p>
      <ul className="space-y-1.5">
        {CONSECUENCIAS_CAIDA.map((c) => (
          <li key={c.clave} className="flex gap-2 text-[12.5px] leading-snug text-ink">
            <ArrowRightCircle className="w-3.5 h-3.5 text-violeta shrink-0 mt-0.5" />
            {t(c.texto, lang)}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11.5px] text-amber-700">
        {lang === 'en'
          ? `None of the three has been triggered: this prototype has no server. The record itself is mandatory within ${HORAS_REGISTRO_EVENTO} hour — raise the three yourself.`
          : `Ninguna de las tres se ha disparado: este prototipo no tiene servidor. El registro es obligatorio en menos de ${HORAS_REGISTRO_EVENTO} hora — levante usted mismo las tres.`}
      </p>
    </div>
  )
}
