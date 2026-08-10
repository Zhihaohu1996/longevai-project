import { describe, it, expect } from 'vitest'
import { F01 } from './f01-fisioterapia'
import { F02 } from './f02-nutricion'
import { F03 } from './f03-psicologia'
import { F04 } from './f04-medico-familiar'
import { F05 } from './f05-geriatria'
import { F06 } from './f06-enfermeria'
import { NUESTRO } from '../components/capture/nuestro'
import { CONTROLS } from '../components/forms/controls'
import { getScale } from '../scales'
import { FUENTES } from '../components/forms/contexto'

/**
 * Cross-cutting checks over every reactivo of the six formats.
 *
 * Both rules below already failed silently in production once, which is why
 * they are asserted here rather than trusted: a `nuestro` key with no entry
 * printed «✚ clavesDeOpcion» on a clinician's screen, and a `tipo` with no
 * control renders a red error card that nobody would notice until a pilot did.
 */

const FORMATOS = [F01, F02, F03, F04, F05, F06]

/** Every reactivo of a format, wherever a block chose to nest it. */
function reactivosDe(form) {
  const out = []
  const recorrer = (nodo) => {
    if (Array.isArray(nodo)) return nodo.forEach(recorrer)
    if (!nodo || typeof nodo !== 'object') return
    if (nodo.id && nodo.tipo) out.push({ form: form.clave, ...nodo })
    for (const v of Object.values(nodo)) if (v && typeof v === 'object') recorrer(v)
  }
  recorrer(form.bloques)
  return out
}

const TODOS = FORMATOS.flatMap(reactivosDe)

describe('the six formats, swept end to end', () => {
  it('finds reactivos in every format, so the sweep is not vacuous', () => {
    for (const f of FORMATOS) expect(reactivosDe(f).length, f.clave).toBeGreaterThan(0)
    expect(TODOS.length).toBeGreaterThan(100)
  })

  it('never shows a raw `nuestro` key to a clinician', () => {
    // CaptureItem falls back to the key itself, so a missing entry is not a
    // crash — it is a chip reading «✚ clavesDeOpcion» on a clinical screen.
    for (const r of TODOS) {
      for (const k of r.nuestro ?? []) {
        expect(NUESTRO[k], `${r.form} · ${r.id} → nuestro:${k}`).toBeTruthy()
        expect(NUESTRO[k].es, `${r.form} · ${r.id} → nuestro:${k}`).toBeTypeOf('string')
        expect(NUESTRO[k].en, `${r.form} · ${r.id} → nuestro:${k}`).toBeTypeOf('string')
      }
    }
  })

  it('renders every reactivo with a real control, or says why it cannot', () => {
    // Two composites are drawn by the form rather than by one of Manual §4's
    // eight controls, because the spec requires their fields together: META is
    // the cycle goal (indicador + valor + semana, FIS-JUI-02) and DOMINIO is a
    // row of F-05's quantitative battery, rendered by BateriaCuantitativa.
    // Everything else maps to a control or declares why it could not be built.
    // FECHA_DERIVADA la calcula el sistema del calendario publicado (§11) y del
    // ciclo del residente — el cuadernillo la marca «autocalculada», así que no
    // es una pregunta y no lleva control de captura.
    // ENUNCIADO es la línea impresa que introduce a un grupo de campos —
    // PSI-PLAN-04 «Guion breve para enfermería…» y debajo «Situación:», «Qué
    // hacer:», «Qué evitar:». Tampoco captura nada: los tres campos que
    // introduce sí llevan su control.
    const COMPUESTOS = ['META', 'DOMINIO', 'FECHA_DERIVADA', 'ENUNCIADO']
    for (const r of TODOS) {
      const servido = Boolean(CONTROLS[r.tipo]) || COMPUESTOS.includes(r.tipo) || Boolean(r.bloqueado)
      expect(servido, `${r.form} · ${r.id} → tipo ${r.tipo}`).toBe(true)
    }
  })

  it('gives every blocked reactivo a bilingual reason', () => {
    const bloqueados = TODOS.filter((r) => r.bloqueado)
    expect(bloqueados.length).toBeGreaterThan(0)
    for (const r of bloqueados) {
      expect(r.bloqueado.motivo?.es, `${r.form} · ${r.id}`).toBeTypeOf('string')
      expect(r.bloqueado.motivo?.en, `${r.form} · ${r.id}`).toBeTypeOf('string')
    }
  })

  it('keeps FIS-ENT-05b blocked, with the booklet’s six options transcribed', () => {
    // The cuadernillo publishes these six; the Manual defines a «silueta
    // tocable» that no document draws. Building the silhouette would be us
    // settling a contradiction between two leadership documents.
    const mapa = TODOS.find((r) => r.id === 'FIS-ENT-05b')
    expect(mapa.tipo).toBe('BODY_MAP')
    expect(mapa.bloqueado).toBeTruthy()
    expect(CONTROLS.BODY_MAP).toBeUndefined()
    expect(mapa.opciones.map((o) => o.label.es)).toEqual([
      'Cadera',
      'Rodilla',
      'Espalda baja',
      'Hombro',
      'Pie',
      'Otro',
    ])
    expect(mapa.bloqueado.motivo.es).toMatch(/Silueta tocable, marca el punto y el lado/)
    // The old reason named a taxonomy decision that appears in none of the nine
    // documents, and in none of Manual §12.1's ten blocking decisions.
    expect(mapa.bloqueado.motivo.es).not.toMatch(/taxonomía/i)
  })
})

describe('the grey score is only for reactivos the booklet scores', () => {
  /**
   * Manual §4 scopes the «Opción única grande» to «Todo reactivo con puntaje»
   * and says it «Muestra el puntaje en gris a la derecha». OptionSingle prints
   * that number whenever an option's key is numeric — and `op(valor, es, en)`
   * always fills `valor`, so a machine key of 0/1/2 became a visible score.
   *
   * Verified by glyph coordinates: F-01 p.4 (FIS-ENT-01…04), F-03 p.4/p.5
   * (PSI-SEG-01/02/03) and F-04 pp.3-5 print option LABELS with no digits,
   * while SPPB, Tinetti, GDS-15's siblings and Anexos A/B do print them. The
   * worst case was the safety screening: «No 0 · A veces 1 · Sí, con
   * frecuencia 2» implied a graded suicide-risk scale nobody published, in the
   * one block that raises an immediate red alert.
   *
   * The rule below: a standalone reactivo in a FORM carries text keys. Scored
   * instruments live in src/scales/definitions and keep their published
   * numbers — those are content, not machine keys.
   */
  // What matters is what the SCREEN shows, not what the machine stores.
  // OptionSingle prints the number only when the reactivo declares `puntuado`,
  // so a numeric key is fine as long as it stays a key.
  const muestranPuntaje = TODOS.filter(
    (r) => r.tipo === 'OPTION_SINGLE' && r.puntuado === true,
  )

  it('los dos reactivos de IDDSI muestran su nivel, y sus cuadernillos lo imprimen', () => {
    // Los DOS reactivos de textura publican el nivel IDDSI junto a cada opción.
    // 02_02 p.9, y=597.75 NUT-PLAN-01 «…tamaño bocado 6 · …y húmedo 5 · Puré 4»
    // y y=570.00 NUT-PLAN-02 «Normal 0 · Ligeramente espeso 1 · Poco espeso 2 ·
    // Moderadamente espeso 3», con «Extremadamente espeso 4» en y=540.75.
    //
    // Esta aserción decía que NUT-PLAN-02 no imprime número. Salía de leer la
    // línea sin recuperar los glifos que el extractor desprende a una línea
    // residual al pie: el «0» de «Normal» es uno de ellos y aparece en el
    // content-stream entre «Normal» y la «L» de «Ligeramente». Reconstruido por
    // vecindad de content-stream, los cinco niveles están impresos.
    expect(muestranPuntaje.map((r) => `${r.form} · ${r.id}`)).toEqual([
      'F-02 · NUT-PLAN-01',
      'F-02 · NUT-PLAN-02',
    ])
  })

  it('the reactivos whose booklet prints no number carry no numeric key either', () => {
    // Belt and braces for the nominal ones: FIS-JUI-03 «Favorable 0 ·
    // Reservado 1 · Desfavorable 2» turned four unordered categories into an
    // ordinal gradient, which a text key cannot do even by accident.
    const nominales = ['FIS-JUI-03', 'PSI-SEG-01', 'PSI-SEG-02', 'PSI-SEG-03', 'MED-10', 'MED-08']
    for (const id of nominales) {
      const r = TODOS.find((x) => x.id === id)
      expect(r, id).toBeTruthy()
      for (const o of r.opciones) expect(typeof (o.clave ?? o.valor), `${id} → ${o.label.es}`).toBe('string')
    }
  })

  it('and the scales keep the numbers that ARE published', () => {
    // The guard must not push anyone into stripping SPPB or Tinetti, whose
    // per-option scores the booklet prints beside every option.
    const sppb = getScale('SPPB')
    expect(sppb.reactivos[0].opciones.every((o) => typeof o.valor === 'number')).toBe(true)
    expect(getScale('BARTHEL').reactivos[0].opciones.some((o) => o.valor === 10)).toBe(true)
  })
})

describe('published content the screens had quietly dropped', () => {
  /**
   * Each of these is verbatim from a cuadernillo, recovered by glyph
   * coordinates. None of them is a new feature: they are lines Dirección
   * printed that our screens had stopped showing.
   */
  const reactivo = (id) => TODOS.find((r) => r.id === id)

  it('FIS-SPPB-04 carries the third field the booklet prints', () => {
    // 01_01 p.3, y=2479: «Tiempo del intento 1 __ s | Tiempo del intento 2 __ s
    // | Auxiliar usado: ___». Without the aid, 4 metres walked with a frame and
    // 4 metres walked unaided are the same number across visits.
    const sppb = getScale('SPPB').reactivos.find((r) => r.id === 'FIS-SPPB-04')
    expect(sppb.intentos).toBe(2)
    expect(sppb.campoLibre?.clave).toBe('auxiliarUsado')
    expect(sppb.campoLibre.label.es).toBe('Auxiliar usado')
  })

  it('F-01’s Bloque 6 keeps the parenthetical the booklet titles it with', () => {
    // 01_01 p.10, y=8763 — «Plan ejecutable (se convierte en tarjetas de
    // enfermería)». The parenthetical is what tells the physiotherapist their
    // plan leaves this screen.
    const plan = F01.bloques.find((b) => b.clave === 'PLAN')
    expect(plan.titulo.es).toBe('Plan ejecutable (se convierte en tarjetas de enfermería)')
    expect(plan.titulo.en).toMatch(/nursing cards/)
  })

  it('FIS-JUI-02 keeps all THREE published examples', () => {
    // 01_01 p.9, y=8436/8454. The missing one was the functional goal —
    // «Bipedestación asistida en barras paralelas en la semana 6» — the only
    // one of the three that is not a score.
    const meta = reactivo('FIS-JUI-02')
    expect(meta.ayuda.es).toMatch(/SPPB de 5 a 7 en la semana 14/)
    expect(meta.ayuda.es).toMatch(/Bipedestación asistida en barras paralelas en la semana 6/)
    expect(meta.ayuda.es).toMatch(/Cero caídas durante el ciclo/)
    // The English help had been truncated to the rule, dropping the examples.
    expect(meta.ayuda.en).toMatch(/week 6/)
  })
})

describe('«Fecha de la próxima visita programada» dejó de estar bloqueada', () => {
  // §11 publica las semanas de cada disciplina y el ciclo del residente da la
  // fecha de inicio: la fecha es aritmética sobre dos datos publicados. Estaba
  // bloqueada en los cinco formatos «hasta que Dirección cierre el calendario»,
  // y eso era pasarse de prudente.
  const cierre = (id) => TODOS.find((r) => r.id === id)

  it('la derivan los cuatro formatos cuyas semanas están publicadas y firmes', () => {
    for (const id of ['FIS-CIERRE-01', 'PSI-CIERRE-01', 'MED-CIERRE-01', 'GER-CIERRE-01']) {
      const r = cierre(id)
      expect(r, id).toBeTruthy()
      expect(r.bloqueado, id).toBeUndefined()
      expect(r.derivado, id).toBe('PROXIMA_VISITA')
    }
  })

  it('F-02 sigue bloqueada: su frecuencia ES la decisión pendiente 1', () => {
    // «nutrición (cada 6 semanas) no cabe en múltiplos exactos de 16» — el
    // Manual propone cada 8 y la decisión sigue en Dirección Clínica.
    const r = cierre('NUT-CIERRE-01')
    expect(r.bloqueado).toBeTruthy()
    expect(r.derivado).toBeUndefined()
    expect(r.bloqueado.motivo.es).toMatch(/decisión pendiente 1/)
  })
})

describe('los títulos publicados, verbatim', () => {
  /**
   * Recuperados por coordenadas de glifo de cada cuadernillo. Los paréntesis
   * que se habían perdido no son adorno: dicen quién llena el bloque, cuánto
   * dura, si es sólo lectura y cuándo se aplica — «(siempre se aplica)» frente
   * a «(sólo si se activa el disparador)» es la diferencia entre una batería
   * obligatoria y una condicional.
   */
  const bloque = (form, clave) => form.bloques.find((b) => b.clave === clave)
  const seccion = (form, claveBloque, prefijo) =>
    bloque(form, claveBloque)?.secciones?.find((s) => s.titulo?.es.startsWith(prefijo))

  it('F-01 · los cinco bloques y las secciones que llevan paréntesis', () => {
    expect(bloque(F01, 'IDENTIFICACION').titulo.es).toBe('Identificación (autollenado por el sistema)')
    expect(bloque(F01, 'CONTEXTO').titulo.es).toBe('Contexto precargado (sólo lectura, 0 minutos)')
    expect(bloque(F01, 'PRIORIDADES').titulo.es).toBe('Problema(s) asignado(s) por Geriatría (sólo lectura)')
    expect(bloque(F01, 'BATERIA').titulo.es).toBe('Batería núcleo (siempre se aplica)')
    expect(bloque(F01, 'PLAN').titulo.es).toBe('Plan ejecutable (se convierte en tarjetas de enfermería)')
    expect(seccion(F01, 'BATERIA', '3.1').titulo.es).toBe('3.1 · SPPB — Batería Corta de Desempeño Físico (0 a 12 puntos)')
    expect(seccion(F01, 'BATERIA', '3.3').titulo.es).toMatch(/\(4 minutos\)$/)
  })

  it('F-02 y F-03 · el rango de puntos de cada cribado', () => {
    expect(seccion(F02, 'BATERIA', '3.2').titulo.es).toMatch(/\(0 a 14 puntos\)$/)
    expect(seccion(F02, 'BATERIA', '3.3').titulo.es).toMatch(/\(0 a 10 puntos\)$/)
    expect(seccion(F02, 'BATERIA', '3.4').titulo.es).toMatch(/\(0 a 40 puntos\)$/)
    expect(seccion(F03, 'BATERIA', '3.1').titulo.es).toMatch(/de Yesavage$/)
    // «obligatorio en cada visita» es la razón por la que este bloque no se
    // puede omitir; sin el paréntesis la pantalla no lo dice.
    expect(seccion(F03, 'BATERIA', '3.2').titulo.es).toBe('3.2 · Tamizaje de seguridad (obligatorio en cada visita)')
  })

  it('F-05 · el Cuadro de Prioridades lleva su aposición publicada', () => {
    expect(bloque(F05, 'CUADRO')?.titulo.es ?? bloque(F05, 'PRIORIDADES')?.titulo.es).toMatch(
      /la salida más importante de todo el sistema$/,
    )
  })

  it('la etiqueta del instrumento en F-05 es la del cuadernillo, sin ®', () => {
    // 05_05 no contiene el carácter ® en ninguna página: es «MNA-SF». El ®
    // sólo aparece en la tabla de licencias del Manual §10, otro documento.
    const json = JSON.stringify(F05)
    expect(json).not.toMatch(/MNA®/)
    expect(json).toMatch(/MNA-SF/)
  })

  it('los seis formatos llevan Identificación con su paréntesis', () => {
    for (const f of FORMATOS) {
      const b = bloque(f, 'IDENTIFICACION')
      if (!b) continue // F-06 no publica Bloque 0
      expect(b.titulo.es, f.clave).toBe('Identificación (autollenado por el sistema)')
    }
  })
})

describe('el orden de las filas del Bloque 1 es el de la tabla publicada', () => {
  /**
   * Leído por coordenadas de glifo. Estos son PDF ordinarios: el origen está
   * abajo a la izquierda, la y crece HACIA ARRIBA y el orden de lectura es y
   * DESCENDENTE — el tope de la página tiene la y más grande.
   *
   * Una nota anterior aquí afirmaba justo lo contrario y mandaba ordenar por y
   * ascendente. Los órdenes de abajo son correctos igualmente (verificados de
   * nuevo con la dirección buena: F-01 p.2 y=486.00→340.50, F-02 p.2
   * y=507.00→320.30, F-03 p.2 y=507.00→361.50), pero el método que la nota
   * enseñaba invertía cada página que tocaba. La prueba que zanja la dirección
   * es una frase partida en dos líneas base: en F-04 p.5, «…escala
   * automáticamente a Gerontología y después a» (y=353.30) continúa en
   * «Dirección Médica.» (y=339.80). La continuación está MÁS ABAJO y con y
   * MENOR. Un comando, y no se discute.
   *
   * F-01 y F-03 sí estaban reordenados: F-01 había subido «Resultados previos»
   * del último lugar al tercero, y F-03 había agrupado al principio sus tres
   * filas con fuente viva. Un especialista que compara la pantalla contra el
   * papel tiene que encontrar las filas donde el papel las pone.
   */
  const filasDe = (form) => (form.bloques.find((b) => b.clave === 'CONTEXTO')?.filas ?? []).map((f) => f.dato.es)

  it('F-01 · las siete, en el orden del cuadernillo', () => {
    expect(filasDe(F01)).toEqual([
      'Caídas desde la última visita',
      'Índice de Barthel actual y cambio',
      'Adherencia al plan anterior',
      'Auxiliar de marcha en uso',
      'Dolor reportado en la semana',
      'Fármacos que afectan la marcha',
      'Resultados previos de esta escala',
    ])
  })

  it('F-02 · ya estaba en orden, y sigue estándolo', () => {
    expect(filasDe(F02)).toEqual([
      'Curva de peso de 6 meses',
      'Porcentaje de charola consumido',
      'Líquidos ingeridos al día',
      'Patrón intestinal',
      'Diagnósticos y restricciones activas',
      'Estado dental y prótesis',
      'Eventos: caída, cirugía, hospitalización',
    ])
  })

  it('F-03 · las filas con fuente viva ya no se adelantan', () => {
    expect(filasDe(F03)).toEqual([
      'GDS-15 de las visitas anteriores, con gráfica',
      'Ánimo observado y calidad del sueño de la semana',
      'Participación en actividades (número por semana)',
      'Contactos familiares efectivos: llamadas y visitas',
      'Eventos: duelo, hospitalización, caída, cambio de cuarto',
      'Psicofármacos activos y cambios recientes',
      'Estado cognitivo documentado',
    ])
  })

  it('F-04 · el orden de la lista que imprime en prosa', () => {
    expect(filasDe(F04).slice(0, 2)).toEqual([
      'Signos vitales de los últimos 7 días con gráfica',
      'Eventos registrados',
    ])
    expect(filasDe(F04).at(-1)).toBe('Notas de los otros especialistas desde la última ronda')
  })
})

describe('lo que es nuestro va marcado; lo publicado, no', () => {
  /**
   * La regla del proyecto: el contenido que no publica Dirección lleva ✚, para
   * que el clínico que valida el formato distinga de un vistazo qué escribió
   * ella y qué escribimos nosotros.
   *
   * Los identificadores con sufijo de letra son casi todos nuestros — el
   * cuadernillo numera FIS-ENT-02 y nosotros derivamos FIS-ENT-02b para su
   * seguimiento. Casi: verificado por coordenadas de glifo, FIS-ENT-05b y
   * MED-03b SÍ están impresos, así que marcarlos sería la mentira opuesta.
   */
  const derivados = TODOS.filter((r) => /[a-z]$/.test(r.id))
  const PUBLICADOS = ['FIS-ENT-05b', 'MED-03b']

  it('encuentra los identificadores derivados, para que el barrido no sea vacuo', () => {
    expect(derivados.length).toBeGreaterThan(20)
  })

  it('marca ✚ todos los que inventamos', () => {
    const sinMarcar = derivados
      .filter((r) => !PUBLICADOS.includes(r.id))
      .filter((r) => !(r.nuestro ?? []).includes('id'))
      .map((r) => `${r.form} · ${r.id}`)
    expect(sinMarcar).toEqual([])
  })

  it('y NO marca los dos que el cuadernillo sí imprime', () => {
    for (const id of PUBLICADOS) {
      const r = TODOS.find((x) => x.id === id)
      expect(r, id).toBeTruthy()
      expect((r.nuestro ?? []).includes('id'), id).toBe(false)
    }
  })
})

describe('las opciones excluyentes van donde el cuadernillo las pone', () => {
  /**
   * No hay una regla única: F-04 y F-01 imprimen la excluyente PRIMERO
   * («Ninguno», «Íntegra», «Sin cambios», «Sin pendientes»), y F-03 la imprime
   * ÚLTIMA («Nadie fuera del personal», «Nada en particular»). El código las
   * había subido todas al primer lugar — cómodo, y distinto de lo publicado.
   *
   * Re-verificado con la dirección de lectura correcta (y DESCENDENTE, ver el
   * bloque del Bloque 1), porque estas posiciones se fijaron bajo una nota que
   * mandaba leer al revés y una página invertida convierte «primera» en
   * «última»:
   *   F-03 p.6 · PSI-ENT-04 y=417.00, sus opciones y=389.30, «Nadie fuera del
   *     personal» y=359.30 → última.  PSI-ENT-05 y=311.30, opciones y=283.50,
   *     «Nada en particular» y=253.50 → última.
   *   F-04 · MED-02 p.2 y=240.00 «Ninguno | Caída | Fiebre | …» → primera;
   *     MED-04 p.3 y=575.30 «Íntegra | …»; MED-05 p.3 y=449.30 «Sin cambios |
   *     …»; MED-09 p.4 y=440.30 «Sin pendientes | …».
   *   F-01 · FIS-PLAN-05 p.11 y=701.30 «Sin cambios | Andadera | …» → primera.
   */
  const opcionesDe = (id) => TODOS.find((r) => r.id === id)?.opciones ?? []
  const posExcluyente = (id) => opcionesDe(id).findIndex((o) => o.exclusivo)

  it('F-03 · última, como la imprime su cuadernillo', () => {
    for (const id of ['PSI-ENT-04', 'PSI-ENT-05', 'PSI-PLAN-05']) {
      expect(posExcluyente(id), id).toBe(opcionesDe(id).length - 1)
    }
  })

  it('F-04 y F-01 · primera, como las imprimen los suyos', () => {
    for (const id of ['MED-02', 'MED-04', 'MED-05', 'MED-09', 'FIS-PLAN-05']) {
      expect(posExcluyente(id), id).toBe(0)
    }
  })
})

describe('lo que una fila declara coincide con lo que la app hace', () => {
  /**
   * Dos avisos caducados sobrevivieron meses en pantalla, y los dos se
   * encontraron de casualidad, no buscándolos:
   *
   *   · «Adherencia al plan anterior» decía «Requiere el motor de planes
   *     (F-06)». El motor está en el Bloque 6 de F-01 —en el propio formato—,
   *     lleva funcionando desde que se escribió, y el resolvedor ADHERENCIA ya
   *     leía sus tarjetas.
   *   · La vista principal de F-06 decía en inglés que sólo funcionaba
   *     fisioterapia, cuando el español —correcto— decía que ya funcionaban
   *     tres formatos.
   *
   * Una fila que anuncia como pendiente algo que hace es tan dañina como una
   * que anuncia como disponible algo que no hace: en los dos casos el clínico
   * deja de saber qué puede esperar de la pantalla. «Casualidad» no es un
   * método, así que lo que se puede comprobar por estructura se comprueba aquí.
   */
  const filasDe = (form) => (form.bloques.find((b) => b.clave === 'CONTEXTO')?.filas ?? [])
  const TODAS = FORMATOS.flatMap((f) => filasDe(f).map((fila) => ({ ...fila, form: f.clave })))

  it('encuentra filas de contexto, para que el barrido no sea vacuo', () => {
    expect(TODAS.length).toBeGreaterThan(20)
  })

  it('ninguna fila con resolvedor se declara «no disponible»', () => {
    // Si hay resolvedor, la fila puede estar viva o parcial según lo que tenga
    // ese residente, pero no puede afirmar que la plataforma no puede servirla.
    const contradictorias = TODAS.filter((f) => f.vivo && FUENTES[f.vivo] && f.disponible === false).map(
      (f) => `${f.form} · ${f.dato.es} (vivo:${f.vivo})`,
    )
    expect(contradictorias).toEqual([])
  })

  it('ninguna fila sin resolvedor se declara disponible', () => {
    // El error simétrico: prometer un dato que nadie sabe de dónde sacar.
    const huecas = TODAS.filter((f) => !f.vivo && f.disponible === true).map((f) => `${f.form} · ${f.dato.es}`)
    expect(huecas).toEqual([])
  })

  it('toda fila que no está viva explica qué le falta, en los dos idiomas', () => {
    // Menos la de eventos, cuyo hueco depende de los tipos que pida cada fila y
    // lo redacta el resolvedor en tiempo de ejecución.
    const mudas = TODAS.filter((f) => f.disponible !== true && f.vivo !== 'EVENTOS')
      .filter((f) => !(f.falta?.es && f.falta?.en))
      .map((f) => `${f.form} · ${f.dato.es}`)
    expect(mudas).toEqual([])
  })

  it('un motivo de bloqueo dice lo mismo en español que en inglés', () => {
    // No se puede comparar el sentido, pero sí que ninguno de los dos se quede
    // atrás cuando el otro se reescribe: el inglés de F-06 se quedó a la mitad
    // de una frase que el español ya había corregido.
    const desiguales = []
    for (const f of FORMATOS) {
      for (const b of f.bloques) {
        if (!b.bloqueado) continue
        const { es, en } = b.bloqueado.motivo
        // Una diferencia de más del 40 % en longitud es casi siempre una de las
        // dos versiones sin actualizar, no una traducción más concisa.
        const r = Math.min(es.length, en.length) / Math.max(es.length, en.length)
        if (r < 0.6) desiguales.push(`${f.clave} · ${b.clave} — es:${es.length} en:${en.length}`)
      }
    }
    expect(desiguales).toEqual([])
  })
})
