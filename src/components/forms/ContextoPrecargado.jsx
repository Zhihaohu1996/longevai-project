import { useState } from 'react'
import { ArrowDown, ArrowUp, CircleAlert, Loader2, Minus } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { useIncidents } from '../../data/incidents'
import { useResidentMedications } from '../../data/medications'
import { useMealAdherence } from '../../data/meals'
import { useLatestVitals, useVitalSeries, fechaDeVital } from '../../data/nursing'
import { useResidentNotes } from '../../data/notes'
import { useResidentAssessments, useLatestAssessments } from '../../data/assessments'
import { useTarjetas, ahoraMs } from '../../data/tarjetas'
import { useBitacora } from '../../data/bitacora'
import { resolverFila } from './contexto'
import MiniTendencia from './MiniTendencia'

/**
 * Bloque 1 · Contexto precargado, reading what the platform already holds.
 *
 * «El especialista NO captura nada de este bloque. Lo lee. Aquí está el ahorro
 *  de tiempo del modelo» — and «si el módulo se construye sin el Bloque 1, la
 *  valoración no cabe en 15 minutos y el modelo entero deja de ser viable».
 *
 * This panel used to be F-01's alone, its seven rows written by hand in JSX,
 * and it was rendered for every form that had a resident selected — so F-02,
 * F-03 and F-04 silently showed F-01's context. It now renders whatever rows a
 * form publishes and resolves each through the shared sources in contexto.js.
 * A row the platform cannot supply keeps its published `falta`, so a clinician
 * can tell "not built yet, and why" from "nothing on file for this resident".
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

const fecha = (iso, lang) =>
  iso ? new Date(iso).toLocaleDateString(lang === 'en' ? 'en-GB' : 'es-MX', { day: 'numeric', month: 'short' }) : ''

/**
 * Una fecha SIN hora («2026-08-08»), que es como la bitácora de enfermería
 * archiva cada turno.
 *
 * `new Date('2026-08-08')` la interpreta como medianoche UTC, así que al
 * imprimirla en hora local al oeste de Greenwich retrocede un día: el registro
 * de hoy salía rotulado «7 ago». Añadir la hora la vuelve local y el día es el
 * que enfermería capturó. El repo ya conocía la trampa —la columna «Desde» de
 * la medicación la fuerza a UTC por lo mismo—, y aun así volvió a aparecer.
 */
const fechaDia = (ymd, lang) =>
  ymd
    ? new Date(`${ymd}T00:00:00`).toLocaleDateString(lang === 'en' ? 'en-GB' : 'es-MX', {
        day: 'numeric',
        month: 'short',
      })
    : ''

const SEMAFORO = {
  GREEN: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-800',
  AMBER: 'bg-amber-500/15 border-amber-500/40 text-amber-800',
  RED: 'bg-red-500/15 border-red-500/40 text-red-800',
}

function Row({ fila, resuelto, cargando, children }) {
  const { lang } = useLanguage()
  // Live when its source answered. Otherwise the row falls back to what the
  // form definition declared — never to something better than the truth.
  const estado =
    resuelto?.estado ?? (fila.disponible === 'PARCIAL' || fila.disponible === true ? 'PARCIAL' : 'PENDIENTE')
  const dot = estado === 'VIVO' ? 'bg-emerald-500' : estado === 'PARCIAL' ? 'bg-amber-500' : 'bg-brand-muted/40'
  const falta = resuelto?.falta ?? fila.falta

  return (
    <div className="flex items-start gap-3 px-3 py-2.5 rounded-2xl bg-white/45 border border-white/60">
      <span className={`shrink-0 mt-1.5 w-2 h-2 rounded-full ${dot}`} />
      <div className="flex-1 min-w-0">
        <div className="text-[13.5px] text-ink">{t(fila.dato, lang)}</div>
        {/* F-01, F-02 y F-03 publican su Bloque 1 como tabla con encabezado
            «Dato | Fuente | Se muestra como», así que ahí la fuente es del
            cuadernillo. F-04 lo publica como una lista corrida separada por
            «·», sin columna de fuente: la suya la escribimos nosotros y lleva
            ✚, porque un médico que compara la pantalla contra su papel
            encuentra una columna que su papel no tiene. */}
        {fila.fuente && (
          <div className="text-[11.5px] text-brand-muted">
            {fila.fuenteEsNuestra && <span className="mr-1">✚</span>}
            {t(fila.fuente, lang)}
          </div>
        )}
        {/* F-02 is the only block whose rows publish a trigger. */}
        {fila.alertaSi && (
          <div className="text-[11.5px] text-ink mt-0.5">
            <span className="text-brand-muted">{lang === 'en' ? 'Automatic alert if' : 'Alerta automática si'}: </span>
            {t(fila.alertaSi, lang)}
          </div>
        )}
        {/* A PARCIAL row is exactly the one that shows a value AND still owes an
            explanation, so the gap is hidden only once the row is fully live.
            A source that answered may replace the published gap with a sharper
            one — "the plan produced cards, nobody has marked them" is not the
            same fact as "there is no plan engine". */}
        {falta && estado !== 'VIVO' && <div className="text-[11.5px] text-amber-700 mt-0.5">{t(falta, lang)}</div>}
        {/* A row whose source came back empty and which declares no gap would
            otherwise render blank — silence reads as "nothing to report". */}
        {!resuelto && !fila.falta && (
          <div className="text-[11.5px] text-brand-muted mt-0.5">
            {lang === 'en' ? 'Nothing on file for this resident.' : 'Sin registro para este residente.'}
          </div>
        )}
        {cargando ? (
          <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-brand-muted">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            {lang === 'en' ? 'Reading…' : 'Leyendo…'}
          </div>
        ) : (
          children && <div className="mt-1.5">{children}</div>
        )}
      </div>
      {estado !== 'VIVO' && (
        <span className="shrink-0 text-[11px] text-brand-muted">
          {estado === 'PARCIAL' ? (lang === 'en' ? 'partial' : 'parcial') : lang === 'en' ? 'pending' : 'pendiente'}
        </span>
      )}
    </div>
  )
}

const pill = (txt, cls = 'bg-white/60 border-white/70 text-ink') => (
  <span className={`px-2.5 py-1 rounded-pill border text-[12px] ${cls}`}>{txt}</span>
)

/**
 * Una cifra de signos vitales, con la ventana publicada de 7 días aplicada.
 *
 * Dentro de ventana se pinta como cualquier otra píldora. Fuera, atenuada y con
 * su fecha, porque el rótulo de la fila dice «de los últimos 7 días» y una toma
 * de hace tres semanas mostrada sin marca convierte ese rótulo en mentira.
 */
const signo = (texto, v, lang) =>
  v.dentro ? (
    pill(texto)
  ) : (
    <span
      key={texto}
      className="px-2.5 py-1 rounded-pill border border-dashed border-brand-muted/45 bg-white/35 text-[12px] text-brand-muted"
      title={lang === 'en' ? 'Outside the published 7-day window' : 'Fuera de la ventana publicada de 7 días'}
    >
      {texto}
      <span className="ml-1.5 text-[11px]">
        {lang === 'en' ? 'from' : 'del'} {fecha(v.fecha, lang)}
      </span>
    </span>
  )

/**
 * The band LABEL is published (Anexo A/B, the cuadernillo's own strata); the
 * COLOUR is not. Manual §5 lists `semaforo` as an attribute of every scale and
 * never gives the rule, so 🟢🟡🔴 here is our conservative reading of the
 * published bands. A coloured pill with no such line reads as if Dirección had
 * assigned the colour, which is precisely the confusion we are asked to avoid.
 */
function ColorDerivado() {
  const { lang } = useLanguage()
  return (
    <p className="mt-1 text-[11px] text-brand-muted">
      {lang === 'en'
        ? '✚ The band name is the booklet’s; its colour is ours — Manual §5 never publishes the traffic-light rule. Pending confirmation from Clinical Direction.'
        : '✚ El nombre de la banda es del cuadernillo; su color es nuestro — el Manual §5 no publica la regla del semáforo. Pendiente de confirmación de Dirección Clínica.'}
    </p>
  )
}

/** The vitals F-04's row charts, each on its own scale. */
const SIGNOS = [
  { clave: 'BP_SYSTOLIC', unidad: 'mmHg', etiqueta: { es: 'TA sistólica', en: 'Systolic BP' } },
  { clave: 'BP_DIASTOLIC', unidad: 'mmHg', etiqueta: { es: 'TA diastólica', en: 'Diastolic BP' } },
  { clave: 'HEART_RATE', unidad: 'lpm', etiqueta: { es: 'Frecuencia cardíaca', en: 'Heart rate' } },
  { clave: 'SPO2', unidad: '%', etiqueta: { es: 'SpO₂', en: 'SpO₂' } },
  { clave: 'GLUCOSE', unidad: 'mg/dL', etiqueta: { es: 'Glucosa', en: 'Glucose' } },
  { clave: 'TEMPERATURE', unidad: '°C', etiqueta: { es: 'Temperatura', en: 'Temperature' } },
]

/** Spanish agrees in number; "1 caídas" on a clinical screen is just sloppy. */
const cuenta = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`

/** What each live source looks like once resolved. */
function Valor({ vivo, r, lang }) {
  switch (vivo) {
    case 'CAIDAS':
      return r.n === 0 ? (
        <span className="text-[12.5px] text-brand-muted">
          {lang === 'en' ? 'No falls on file' : 'Sin caídas registradas'}
        </span>
      ) : (
        <div className="flex flex-wrap gap-2 items-center">
          {pill(cuenta(r.n, lang === 'en' ? 'fall' : 'caída', lang === 'en' ? 'falls' : 'caídas'), SEMAFORO.RED)}
          {/* «Número + fecha + lugar + lesión». El lugar lo publica la fila y
              el modelo lo tiene (Incident.location); no se pintaba, así que de
              las cuatro piezas la pantalla daba dos. La cuarta, «lesión», no
              está modelada y el `falta` de la fila lo dice. */}
          {r.items.slice(0, 3).map((i) => (
            <span key={i.id} className="text-[11.5px] text-brand-muted">
              {fecha(i.occurredAt, lang)}
              {i.location ? ` · ${i.location}` : ''}
            </span>
          ))}
        </div>
      )

    /* ── La bitácora de enfermería, leída de F-06 ─────────────────────── */

    case 'LIQUIDOS_DIA': {
      // Las bandas se suman como INTERVALO, nunca como cifra: el reactivo
      // publica «Menos de 300 ml · 300-600 · 600-900 · Más de 900» y la fila
      // publica su alerta en mililitros. Inventar un punto medio para poder
      // sumar produciría un número que enfermería nunca capturó, y lo produciría
      // justo al lado de un umbral clínico.
      const d = r.ultimo
      const rango = d.max == null ? `≥ ${d.min} ml` : d.min === d.max ? `${d.min} ml` : `${d.min}–${d.max} ml`
      const dicho = {
        BAJO: { es: 'por debajo del corte publicado', en: 'below the published cut-off' },
        SUFICIENTE: { es: 'alcanza el corte publicado', en: 'meets the published cut-off' },
        INDETERMINADO: { es: 'el intervalo cruza el corte: no se puede afirmar', en: 'the interval crosses the cut-off: cannot be stated' },
      }[d.veredicto]
      return (
        <div className="flex flex-wrap gap-2 items-center">
          <span className="font-display font-semibold text-[15px] text-ink tabular-nums">{rango}</span>
          {pill(t(dicho, lang), d.veredicto === 'BAJO' ? SEMAFORO.RED : d.veredicto === 'SUFICIENTE' ? SEMAFORO.GREEN : undefined)}
          <span className="text-[11.5px] text-brand-muted">
            {fechaDia(d.fecha, lang)} · {d.turnos} {lang === 'en' ? 'shift(s) captured' : 'turno(s) capturado(s)'} ·{' '}
            {r.dias.length} {lang === 'en' ? 'days on file' : 'días registrados'}
          </span>
        </div>
      )
    }

    case 'PATRON_INTESTINAL':
      return (
        <div className="flex flex-wrap gap-2 items-center">
          {pill(
            r.dias === 0
              ? lang === 'en' ? 'Bowel movement today' : 'Evacuó hoy'
              : `${r.dias} ${lang === 'en' ? 'day(s) without a bowel movement' : 'día(s) sin evacuar'}`,
            r.alerta ? SEMAFORO.RED : undefined,
          )}
          <span className="text-[11.5px] text-brand-muted">
            {r.diasConCaptura} {lang === 'en' ? 'days on file' : 'días registrados'}
          </span>
        </div>
      )

    case 'ANIMO_SUENO': {
      const lista = (c, etiquetas) =>
        Object.entries(c)
          .sort((a, b) => b[1] - a[1])
          .map(([k, n]) => `${t(etiquetas[k] ?? { es: k }, lang)} ×${n}`)
          .join(' · ')
      const ANIMO = {
        BIEN: { es: 'Bien', en: 'Well' }, NEUTRO: { es: 'Neutro', en: 'Neutral' },
        DECAIDO: { es: 'Decaído', en: 'Low' }, IRRITABLE: { es: 'Irritable', en: 'Irritable' },
        ANSIOSO: { es: 'Ansioso', en: 'Anxious' },
      }
      const SUENO = {
        BIEN: { es: 'Durmió bien', en: 'Slept well' },
        DESPERTO_1_2: { es: 'Se despertó una o dos veces', en: 'Woke once or twice' },
        DESPERTO_MUCHAS: { es: 'Se despertó muchas veces', en: 'Woke many times' },
        CASI_NO: { es: 'Casi no durmió', en: 'Barely slept' },
      }
      return (
        <div className="text-[12.5px] text-ink space-y-0.5">
          <div><span className="text-brand-muted">{lang === 'en' ? 'Mood' : 'Ánimo'}: </span>{lista(r.animo, ANIMO) || '—'}</div>
          <div><span className="text-brand-muted">{lang === 'en' ? 'Sleep' : 'Sueño'}: </span>{lista(r.sueno, SUENO) || '—'}</div>
          <div className="text-[11.5px] text-brand-muted">
            {r.turnos} {lang === 'en' ? 'shifts in the last' : 'turnos en los últimos'} {r.dias}{' '}
            {lang === 'en' ? 'days' : 'días'}
          </div>
        </div>
      )
    }

    case 'DOLOR_SEMANA':
      // «Se muestra como: Promedio 0-10», tal cual lo publica F-01.
      return (
        <div className="flex flex-wrap gap-2 items-center">
          <span className="font-display font-semibold text-[16px] text-ink tabular-nums">
            {r.promedio.toFixed(1)}
          </span>
          <span className="text-[11.5px] text-brand-muted">
            {lang === 'en' ? 'weekly average, 0-10' : 'promedio semanal, 0-10'} ·{' '}
            {lang === 'en' ? 'peak' : 'máximo'} {r.maximo} · {r.tomas}{' '}
            {lang === 'en' ? 'readings' : 'tomas'}
          </span>
        </div>
      )

    case 'EVENTOS':
      return (
        <div className="space-y-1">
          {r.n === 0 ? (
            <span className="text-[12.5px] text-brand-muted">
              {lang === 'en' ? 'No events on file' : 'Sin eventos registrados'}
            </span>
          ) : (
            <div className="flex flex-wrap gap-2 items-center">
              {pill(cuenta(r.n, lang === 'en' ? 'event' : 'evento', lang === 'en' ? 'events' : 'eventos'))}
              {r.items.slice(0, 3).map((i) => (
                <span key={i.id} className="text-[11.5px] text-brand-muted">
                  {i.type} · {fecha(i.occurredAt, lang)}
                </span>
              ))}
            </div>
          )}
          {/* «0 hospitalizaciones» and «hospitalizaciones no se registran» look
              identical unless the row says which kinds it cannot distinguish. */}
          {r.sinModelar?.length > 0 && (
            <div className="text-[11.5px] text-amber-700">
              {lang === 'en'
                ? `The event registry cannot distinguish: ${r.sinModelar.join(', ')}`
                : `El registro de eventos no distingue: ${r.sinModelar.join(', ')}`}
            </div>
          )}
        </div>
      )

    case 'MEDICACION':
    case 'MEDICACION_SIN_CLASIFICAR':
      return (
        <div className="flex flex-wrap gap-1.5 items-center">
          {pill(
            cuenta(
              r.n,
              lang === 'en' ? 'active drug' : 'fármaco activo',
              lang === 'en' ? 'active drugs' : 'fármacos activos',
            ),
            r.n >= 5 ? SEMAFORO.AMBER : undefined,
          )}
          {r.items.slice(0, 4).map((m) => (
            <span key={m.id} className="text-[11.5px] text-brand-muted">
              {m.name}
            </span>
          ))}
        </div>
      )

    case 'CHAROLA':
      return (
        <div>
          <div className="flex flex-wrap gap-2 items-center">
            <span className="font-display font-semibold text-[16px] text-ink tabular-nums">
              {r.promedio.toFixed(0)} %
            </span>
            {r.banda && pill(t(r.banda.label, lang), SEMAFORO[r.banda.semaforo])}
            <span className="text-[11.5px] text-brand-muted">
              {r.dias} {lang === 'en' ? 'days on file' : 'días registrados'}
            </span>
          </div>
          {/* F-02 publishes only the 75 % cut-off. The «disminuida» /
              «muy disminuida» split is inferred from the ENF-DIA-01 capture
              bands, and the Revisión Automática panel already says so — this
              row was showing the same inferred band with nothing said. */}
          {r.banda && r.banda.publicado === false && (
            <p className="mt-1 text-[11px] text-amber-700">
              {lang === 'en'
                ? '✚ Only the 75 % cut-off is published (F-02). The split between «reduced» and «greatly reduced» is inferred from the ENF-DIA-01 capture bands and awaits confirmation.'
                : '✚ Sólo el corte de 75 % está publicado (F-02). El límite entre «disminuida» y «muy disminuida» se infiere de las bandas de captura ENF-DIA-01 y está pendiente de confirmación.'}
            </p>
          )}
        </div>
      )

    case 'PESO':
      return (
        <div>
          <div className="flex flex-wrap gap-2 items-center">
            <span className="font-display font-semibold text-[16px] text-ink tabular-nums">{r.ultimo.value} kg</span>
            <span className="text-[11.5px] text-brand-muted">{fecha(fechaDeVital(r.ultimo), lang)}</span>
            {r.cambio3m && (
              <span
                className={`px-2.5 py-1 rounded-pill border text-[12px] ${
                  r.cambio3m.veredicto === 'PERDIDA' ? SEMAFORO.RED : r.cambio3m.veredicto === 'GANANCIA' ? SEMAFORO.AMBER : 'bg-white/60 border-white/70 text-ink'
                }`}
              >
                {r.cambio3m.pct > 0 ? '+' : ''}
                {r.cambio3m.pct?.toFixed(1)} %{' '}
                {lang === 'en' ? 'vs' : 'vs'} {fecha(r.cambio3m.desde, lang)}
              </span>
            )}
          </div>
          {/* «Curva de peso de 6 meses» — the row's own published chart. */}
          <MiniTendencia serie={r.serie} unidad="kg" />
        </div>
      )

    case 'SIGNOS_7D':
      return (
        <div>
          {/* Cada cifra dice si cae dentro de los 7 días que publica la fila.
              Una toma de hace tres semanas bajo el rótulo «últimos 7 días» no
              es un dato viejo: es una afirmación falsa sobre esta semana. Fuera
              de ventana se muestra atenuada y CON su fecha, no se esconde — el
              valor sigue siendo información, deja de ser una afirmación. */}
          <div className="flex flex-wrap gap-1.5 items-center">
            {r.sistolica &&
              r.diastolica &&
              signo(`TA ${r.sistolica.value}/${r.diastolica.value}`, r.sistolica, lang)}
            {r.fc && signo(`FC ${r.fc.value}`, r.fc, lang)}
            {r.spo2 && signo(`SpO₂ ${r.spo2.value} %`, r.spo2, lang)}
            {r.temp && signo(`${r.temp.value} °C`, r.temp, lang)}
            <span className="text-[11.5px] text-brand-muted">
              {r.enVentana} {lang === 'en' ? 'charted readings in 7 days' : 'tomas graficadas en 7 días'}
            </span>
          </div>
          {/* Small multiples, not four lines on one axis: mmHg, bpm, % and °C
              have no shared scale, and one axis would make each shape lie about
              the others. Each chart names its own measure. */}
          <div className="grid sm:grid-cols-2 gap-x-4">
            {SIGNOS.map(({ clave, etiqueta, unidad }) =>
              r.series?.[clave] ? (
                <MiniTendencia
                  key={clave}
                  serie={r.series[clave]}
                  unidad={unidad}
                  etiqueta={etiqueta}
                />
              ) : null,
            )}
          </div>
          {/* An empty space where a published chart should be reads as "nothing
              to report". It is not: it is one reading, and one reading has no
              trend to draw. */}
          {Object.keys(r.series ?? {}).length === 0 && (
            <div className="text-[11.5px] text-brand-muted mt-1">
              {r.conUnaSolaToma > 0
                ? lang === 'en'
                  ? 'Only one reading per type inside the 7-day window — not enough for the chart the booklet asks for.'
                  : 'Sólo una toma por tipo dentro de la ventana de 7 días — no alcanza para la gráfica que pide el cuadernillo.'
                : // Ni una toma en la ventana. Un «0» suelto se lee como «este
                  // residente está bien»; lo que dice de verdad es que nadie ha
                  // medido en siete días, que es justo lo contrario.
                  lang === 'en'
                  ? 'No readings at all inside the published 7-day window — the values above are older than that. Nobody has charted this resident in a week.'
                  : 'Ninguna toma dentro de la ventana publicada de 7 días — los valores de arriba son anteriores. Nadie ha graficado a este residente en una semana.'}
            </div>
          )}
        </div>
      )

    case 'NOTAS':
      return (
        <div className="flex flex-wrap gap-2 items-center">
          {pill(`${r.n} ${lang === 'en' ? 'notes' : 'notas'}`)}
          {r.items.map((n) => (
            <span key={n.id} className="text-[11.5px] text-brand-muted">
              {fecha(n.createdAt, lang)}
            </span>
          ))}
        </div>
      )

    case 'ADHERENCIA':
      // No marks is "we do not know", never 0 % — so the percentage is simply
      // absent until nursing records something.
      return (
        <div className="flex flex-wrap gap-2 items-center">
          {r.pct != null && (
            <span className="font-display font-semibold text-[16px] text-ink tabular-nums">{r.pct} %</span>
          )}
          <span className="text-[11.5px] text-brand-muted">
            {r.pct == null
              ? cuenta(r.sinMarcar, lang === 'en' ? 'card' : 'tarjeta', lang === 'en' ? 'cards' : 'tarjetas')
              : `${r.hechas} ${lang === 'en' ? 'done' : 'hechas'} / ${r.registradas} ${
                  lang === 'en' ? 'sessions recorded' : 'sesiones registradas'
                }`}
          </span>
        </div>
      )

    case 'GDS': {
      // Anexo C, verbatim: «GDS-15 — 2 puntos o cambio de categoría», and the
      // engine already carries both halves, so the arrow follows its verdict.
      const { diff, veredicto } = r.cambio
      const Flecha = veredicto === 'MEJORA' ? ArrowUp : veredicto === 'DETERIORO' ? ArrowDown : Minus
      const dicho = {
        SIN_COMPARACION: { es: 'sin visita previa', en: 'no previous visit' },
        ESTABLE: { es: 'estable', en: 'stable' },
        MEJORA: { es: 'mejoría', en: 'improvement' },
        DETERIORO: { es: 'deterioro', en: 'deterioration' },
        SIN_UMBRAL: { es: 'sin umbral publicado', en: 'no published threshold' },
      }[veredicto]
      return (
        <div>
          <div className="flex flex-wrap gap-2 items-center">
            <span className="font-display font-semibold text-[16px] text-ink tabular-nums">
              {r.actual.score}/{r.rango[1]}
            </span>
            {r.banda && pill(t(r.banda.label, lang), SEMAFORO[r.banda.semaforo])}
            <span className="inline-flex items-center gap-1 text-[12px] text-brand-muted">
              <Flecha className="w-3.5 h-3.5" />
              {diff != null && <span className="tabular-nums">{diff > 0 ? `+${diff}` : diff}</span>}
              {t(dicho, lang)}
            </span>
            {diff != null && (
              <span className="text-[11px] text-brand-muted">
                {lang === 'en'
                  ? `Anexo C threshold: ${r.umbral} points or a change of category`
                  : `Umbral Anexo C: ${r.umbral} puntos o cambio de categoría`}
              </span>
            )}
          </div>
          {r.banda && <ColorDerivado />}
          <MiniTendencia
            serie={r.serie}
            dominio={r.rango}
            corte={r.corte}
            corteLabel={
              r.corte != null
                ? { es: `Corte clínico (${r.corte})`, en: `Clinical cut-off (${r.corte})` }
                : null
            }
          />
        </div>
      )
    }

    case 'BARTHEL': {
      // «Puntaje /100 con flecha ▲▼» — but the arrow follows Anexo C's verdict,
      // not the raw sign. A +1 against a 5-point threshold is ESTABLE, and the
      // screen has to say so: «por debajo del umbral, reporta "estable"».
      const { diff, veredicto } = r.cambio
      const Flecha = veredicto === 'MEJORA' ? ArrowUp : veredicto === 'DETERIORO' ? ArrowDown : Minus
      const dicho = {
        SIN_COMPARACION: { es: 'sin medición previa', en: 'no previous reading' },
        ESTABLE: { es: 'estable', en: 'stable' },
        MEJORA: { es: 'mejoría', en: 'improvement' },
        DETERIORO: { es: 'deterioro', en: 'deterioration' },
        SIN_UMBRAL: { es: 'sin umbral publicado', en: 'no published threshold' },
      }[veredicto]
      return (
        <div className="flex flex-wrap gap-2 items-center">
          <span className="font-display font-semibold text-[16px] text-ink tabular-nums">{r.actual.score}/100</span>
          <span className="inline-flex items-center gap-1 text-[12px] text-brand-muted">
            <Flecha className="w-3.5 h-3.5" />
            {diff != null && <span className="tabular-nums">{diff > 0 ? `+${diff}` : diff}</span>}
            {t(dicho, lang)}
          </span>
          {diff != null && (
            <span className="text-[11px] text-brand-muted">
              {lang === 'en'
                ? `Anexo C threshold: ${r.umbral} points`
                : `Umbral Anexo C: ${r.umbral} puntos`}
            </span>
          )}
        </div>
      )
    }


    default:
      return null
  }
}

export default function ContextoPrecargado({ bloque, residentId }) {
  const { lang } = useLanguage()
  // Stamped once when the block mounts: the 7-day and cycle windows must not
  // drift while the specialist reads, and the render body stays pure.
  const [ahora] = useState(ahoraMs)

  // Every source is read once, here, and handed to the pure resolvers. Hooks
  // cannot be called conditionally, so gathering beats per-row fetching.
  // status:'ALL': Bloque 1 is clinical history — «Caídas desde la última
  // visita» includes falls nursing already resolved.
  const { incidents, isLoading: cargaInc, isError: errInc } = useIncidents({ residentId, status: 'ALL', enabled: !!residentId })
  const { medications, isLoading: cargaMed, isError: errMed } = useResidentMedications(residentId)
  const { entries: meals, isLoading: cargaMeals, isError: errMeals } = useMealAdherence(residentId, !!residentId)
  const { latest: vitalesUltimos, isLoading: cargaVit, isError: errVit } = useLatestVitals(residentId)
  const { byType: vitalesSerie, isLoading: cargaSerie, isError: errSerie } = useVitalSeries(residentId)
  const { notes, isLoading: cargaNotas, isError: errNotas } = useResidentNotes(residentId)
  const { assessments: barthel, isLoading: cargaBar, isError: errBar } = useResidentAssessments(residentId, 'BARTHEL')
  // F-03's row publishes «GDS-15 de las visitas anteriores, con gráfica», so it
  // needs the series, not the latest-per-type map.
  const { assessments: gds, isLoading: cargaGds, isError: errGds } = useResidentAssessments(residentId, 'GDS')
  const { latest: escalasUltimas, isLoading: cargaEsc } = useLatestAssessments(residentId)
  const tarjetas = useTarjetas(residentId)
  // La bitácora diaria de enfermería que cuatro filas declaran como fuente: son
  // las capturas por turno de F-06, en este mismo dispositivo. No hay consulta
  // de red que pueda fallar, así que no entra en FUENTE_DE.
  const bitacora = useBitacora(residentId)

  const cargando = cargaInc || cargaMed || cargaMeals || cargaVit || cargaSerie || cargaNotas || cargaBar || cargaGds || cargaEsc

  const datos = {
    incidents,
    medications,
    meals,
    vitalesUltimos,
    vitalesSerie,
    notes,
    barthel,
    gds,
    escalasUltimas,
    tarjetas,
    bitacora,
    ahora,
  }

  /**
   * Which bundle each live source reads, so a failed query silences exactly the
   * rows that depend on it. Resolving over a default empty array would render
   * an API outage as «Sin caídas registradas» — a clinical false negative.
   */
  const FUENTE_DE = {
    CAIDAS: errInc, EVENTOS: errInc,
    MEDICACION: errMed, MEDICACION_SIN_CLASIFICAR: errMed,
    CHAROLA: errMeals,
    PESO: errVit || errSerie, SIGNOS_7D: errVit || errSerie,
    NOTAS: errNotas, BARTHEL: errBar, GDS: errGds,
  }
  const fallo = (fila) => Boolean(fila.vivo && FUENTE_DE[fila.vivo])
  const resuelve = (fila) => (cargando || fallo(fila) ? null : resolverFila(fila, datos))

  const filas = bloque?.filas ?? []
  const vivas = filas.filter((f) => resuelve(f) != null).length

  return (
    <div className="space-y-2">
      {filas.map((fila, i) => {
        const r = resuelve(fila)
        return (
          <Row key={i} fila={fila} resuelto={r} cargando={cargando && !!fila.vivo}>
            {fallo(fila) && !cargando ? (
              <div className="flex items-start gap-1.5 text-[11.5px] text-red-700">
                <CircleAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                {lang === 'en'
                  ? 'This source could not be read right now (network or server error). What it holds is unknown — not empty.'
                  : 'No se pudo leer esta fuente ahora mismo (error de red o del servidor). Lo que contiene se desconoce — no está vacía.'}
              </div>
            ) : (
              r && <Valor vivo={fila.vivo} r={r} lang={lang} />
            )}
          </Row>
        )
      })}

      {!cargando && (
        <p className="text-[11.5px] text-brand-muted pt-1">
          {lang === 'en'
            ? `${vivas} of the ${filas.length} published rows are read from the platform. The rest state what they will carry and what they wait on — the specialist captures nothing in this block.`
            : `${vivas} de las ${filas.length} filas publicadas se leen de la plataforma. Las demás dicen qué llevarán y qué esperan — el especialista no captura nada en este bloque.`}
        </p>
      )}
    </div>
  )
}
