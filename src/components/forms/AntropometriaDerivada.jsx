import { Calculator, AlertTriangle, Info } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import {
  imc,
  interpretacionPantorrilla,
  esPesoEstimado,
  INCERTIDUMBRE_ESTIMADO_KG,
  ALERTAS_PESO,
  UMBRAL_PANTORRILLA_CM,
} from './antropometria'

/**
 * F-02 §3.1 — «IMC, porcentaje de cambio de peso a 1, 3 y 6 meses: cálculo
 * automático del sistema».
 *
 * Half of that is computable here and half is not, and the difference is worth
 * being loud about. BMI needs only the two numbers just captured. The 1/3/6
 * month deltas need a weight history joined to this assessment, which does not
 * exist while assessments are not persisted — so the panel says so instead of
 * showing a blank that looks like "no change".
 *
 * The estimated-weight asterisk is the rule that makes the rest honest: «si es
 * estimado, el sistema marca el dato con un asterisco en todas las gráficas y
 * advierte que puede variar entre 2 y 5 kg, para que no se interprete como
 * cambio real». A 5 % alert computed from a formula-estimated weight is exactly
 * the false alarm that would teach the team to ignore the alerts.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

const SEMAFORO = {
  GREEN: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-800',
  AMBER: 'bg-amber-500/15 border-amber-500/40 text-amber-800',
  RED: 'bg-red-500/15 border-red-500/40 text-red-800',
}

export default function AntropometriaDerivada({ responses }) {
  const { lang } = useLanguage()

  const peso = responses['NUT-ANT-01a']
  const talla = responses['NUT-ANT-01b']
  const pantorrilla = responses['NUT-ANT-01c']
  const metodo = responses['NUT-ANT-01']
  const edema = responses['NUT-ANT-03']

  const bmi = imc(peso, talla)
  const estimado = esPesoEstimado(metodo)
  const pant = interpretacionPantorrilla(pantorrilla, edema)

  return (
    <div className="mt-1 mb-5 rounded-2xl bg-white/45 border border-white/60 px-4 py-3">
      <div className="flex items-center gap-2 mb-2">
        <Calculator className="w-4 h-4 text-turquesa-txt" />
        <span className="font-display font-semibold text-[13.5px] text-ink">
          {lang === 'en' ? 'Calculated by the system' : 'Cálculo automático del sistema'}
        </span>
        <span className="text-[11px] text-brand-muted">
          {lang === 'en' ? 'derived, not captured' : 'derivado, no se captura'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="px-3 py-1.5 rounded-pill bg-white/60 border border-white/70 text-[12.5px] text-ink">
          IMC{' '}
          <b className="tabular-nums">
            {bmi ?? '—'}
            {bmi && estimado ? '*' : ''}
          </b>
          {bmi == null && (
            <span className="text-brand-muted">
              {' '}
              · {lang === 'en' ? 'needs weight and height' : 'faltan peso y talla'}
            </span>
          )}
        </span>

        {pant && (
          <span
            className={`px-3 py-1.5 rounded-pill border text-[12.5px] font-medium ${
              pant.semaforo ? SEMAFORO[pant.semaforo] : 'bg-white/50 border-brand-muted/30 text-brand-muted'
            }`}
          >
            {t(pant.label, lang)}
          </span>
        )}
        {pantorrilla != null && (
          <span className="text-[11.5px] text-brand-muted">
            {lang === 'en' ? 'calf cut-off' : 'corte de pantorrilla'} {UMBRAL_PANTORRILLA_CM} cm
          </span>
        )}
      </div>

      {/* §3.1 enumera lo que el sistema calcula solo, y son tres cosas: «IMC,
          porcentaje de cambio de peso a 1, 3 y 6 meses: cálculo automático del
          sistema» (p.3, y=513.00). La interpretación de la pantorrilla NO está
          en esa lista — el cuadernillo la publica como PREGUNTA al especialista,
          NUT-ANT-02, con sus tres opciones impresas. Adelantársela bajo el
          rótulo «Cálculo automático del sistema» la presentaba como una de las
          tres, con un color que el Manual §5 nunca publica y con una redacción
          para el edema que no es ninguna de las tres opciones. */}
      {pant && (
        <p className="mt-2 text-[11px] leading-snug text-brand-muted">
          {lang === 'en'
            ? '✚ Ours: NUT-ANT-02 is a question for the specialist, not one of the three automatic calculations §3.1 lists (BMI and weight change at 1, 3 and 6 months). We derive it from the published 31 cm cut-off; the colour, and the oedema rule that suppresses it, are ours. Pending confirmation from Clinical Direction.'
            : '✚ Nuestro: NUT-ANT-02 es una pregunta al especialista, no uno de los tres cálculos automáticos que enumera §3.1 (IMC y cambio de peso a 1, 3 y 6 meses). Lo derivamos del corte publicado de 31 cm; el color, y la regla de edema que lo suprime, son nuestros. Pendiente de confirmación de Dirección Clínica.'}
        </p>
      )}

      {estimado && (
        <p className="mt-2 flex items-start gap-1.5 text-[11.5px] text-amber-700">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          {lang === 'en'
            ? `Weight estimated by formula. It is marked with an asterisk on every chart and may vary by ${INCERTIDUMBRE_ESTIMADO_KG[0]} to ${INCERTIDUMBRE_ESTIMADO_KG[1]} kg, so it must not be read as a real change.`
            : `Peso estimado por fórmula. Se marca con asterisco en todas las gráficas y puede variar entre ${INCERTIDUMBRE_ESTIMADO_KG[0]} y ${INCERTIDUMBRE_ESTIMADO_KG[1]} kg, así que no debe interpretarse como cambio real.`}
        </p>
      )}

      {edema && edema !== 'NO' && (
        <p className="mt-2 flex items-start gap-1.5 text-[11.5px] text-amber-700">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          {lang === 'en'
            ? 'Oedema is declared, so the calf measurement is recorded but not read as muscle mass — a 35 cm swollen calf followed by 31 cm is not a 4 cm muscle loss.'
            : 'Hay edema declarado, así que la pantorrilla se registra pero no se lee como masa muscular — 35 cm hinchada seguidos de 31 cm no son una pérdida de 4 cm de músculo.'}
        </p>
      )}

      <p className="mt-2 flex items-start gap-1.5 text-[11.5px] text-brand-muted">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        {lang === 'en'
          ? `The 1, 3 and 6-month weight change is not computed: it needs a weight history joined to this assessment, and assessments are not persisted in this prototype. The published alerts — loss over ${ALERTAS_PESO[0].pct} % in ${ALERTAS_PESO[0].meses} months or ${ALERTAS_PESO[1].pct} % in ${ALERTAS_PESO[1].meses} — are implemented in antropometria.js and will fire as soon as there is history.`
          : `El cambio de peso a 1, 3 y 6 meses no se calcula: necesita un histórico de peso unido a esta valoración, y en este prototipo las valoraciones no se persisten. Las alertas publicadas —pérdida mayor a ${ALERTAS_PESO[0].pct} % en ${ALERTAS_PESO[0].meses} meses o ${ALERTAS_PESO[1].pct} % en ${ALERTAS_PESO[1].meses}— están implementadas en antropometria.js y dispararán en cuanto exista el histórico.`}
      </p>
    </div>
  )
}
