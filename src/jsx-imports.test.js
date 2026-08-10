import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Todo componente que una pantalla usa está importado o definido en su archivo.
 *
 * Suena a lo que hace un linter, y no lo hace: `no-undef` de ESLint trabaja
 * sobre el análisis de ámbitos, y `eslint-scope` no cuenta un JSXIdentifier
 * como referencia. Por eso existe la regla `react/jsx-no-undef` en
 * eslint-plugin-react, que este proyecto no tiene instalado. El resultado es
 * que `<AlertTriangle />` sin su import pasa el lint entero, pasa el build de
 * Vite —que no resuelve identificadores— y revienta en el navegador con
 * «AlertTriangle is not defined», dejando en blanco el bloque completo del
 * formato. Ocurrió exactamente así en el Bloque 6 de F-01, y lo cazó un script
 * de Playwright, no la suite.
 *
 * Esta comprobación es estática y no añade dependencias: recoge lo que cada
 * archivo importa o define, y lo compara contra lo que su JSX usa.
 */

const SRC = new URL('.', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

function jsxFiles(dir, out = []) {
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre)
    if (statSync(ruta).isDirectory()) jsxFiles(ruta, out)
    else if (nombre.endsWith('.jsx')) out.push(ruta)
  }
  return out
}

/** Nombres que el archivo trae de fuera o declara dentro. */
function disponibles(src) {
  const n = new Set()
  // import X, {A as B, C} from '…'  ·  import * as NS from '…'
  for (const m of src.matchAll(/import\s+([^'"]+?)\s+from\s*['"]/g)) {
    for (const parte of m[1].replace(/[{}]/g, ',').split(',')) {
      const p = parte.trim()
      if (!p) continue
      const alias = p.match(/(?:\bas\s+)?([A-Za-z_$][\w$]*)\s*$/)
      if (alias) n.add(alias[1])
    }
  }
  for (const m of src.matchAll(/^\s*(?:export\s+(?:default\s+)?)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/gm)) n.add(m[1])
  for (const m of src.matchAll(/^\s*(?:export\s+)?(?:const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm)) n.add(m[1])
  // desestructuraciones: const { Icon } = …  ·  const [A, B] = …
  for (const m of src.matchAll(/^\s*(?:export\s+)?(?:const|let|var)\s*[[{]([^\]}]*)[\]}]/gm)) {
    for (const parte of m[1].split(',')) {
      const alias = parte.trim().match(/(?:[:=]\s*)?([A-Za-z_$][\w$]*)\s*$/)
      if (alias) n.add(alias[1])
    }
  }
  // Parámetros desestructurados de componentes. Incluye el renombrado, que es
  // como se recibe un icono: `function Tile({ icon: Icon, value })` liga
  // `Icon`, no `icon`, así que hay que quedarse con lo que va DESPUÉS de los
  // dos puntos. Sin eso, nueve pantallas perfectamente correctas salían como
  // rotas y el barrido habría acabado desactivado por ruidoso.
  for (const m of src.matchAll(/\(\s*\{([^}]*)\}\s*(?:=[^)]*)?\)/g)) {
    for (const parte of m[1].split(',')) {
      const alias = parte.trim().match(/([A-Za-z_$][\w$]*)\s*(?:=[^,]*)?$/)
      if (alias) n.add(alias[1])
    }
  }
  return n
}

/** Componentes que el JSX usa: <Algo …>, <Algo.Sub …>, <Algo/> */
function usados(src) {
  const u = new Set()
  for (const m of src.matchAll(/<([A-Z][\w$]*)(?:\.[\w$]+)*[\s/>]/g)) u.add(m[1])
  return u
}

describe('ningún componente se usa sin importarlo', () => {
  const archivos = jsxFiles(SRC)

  it('encuentra archivos jsx, para que el barrido no sea vacuo', () => {
    expect(archivos.length).toBeGreaterThan(30)
  })

  it.each(archivos.map((f) => [f.slice(SRC.length), f]))('%s', (_rel, ruta) => {
    const src = readFileSync(ruta, 'utf8')
    const tengo = disponibles(src)
    const faltan = [...usados(src)].filter((n) => !tengo.has(n))
    expect(faltan).toEqual([])
  })
})

/**
 * Ninguna pantalla deja texto castellano sin su versión en inglés.
 *
 * La app es bilingüe y el conmutador ES/EN está en la barra superior, así que
 * una cadena escrita directa en el JSX no se traduce nunca: se queda en español
 * con el idioma en inglés. Se habían acumulado ocho en el banco de componentes
 * del §4, una en el tamizaje de seguridad —el único bloque que dispara alerta
 * roja— y una en la vista previa de formatos.
 *
 * Esto NO es una regla de Dirección: los nueve documentos están en español y no
 * dicen nada del inglés. Es una convención de la plataforma, anterior a este
 * módulo, y por eso lo que se comprueba es la consistencia con ella, no una
 * exigencia del cuadernillo. El texto clínico publicado sigue siendo el del
 * cuadernillo en los dos idiomas, con el aviso «Provisional» que ya lo advierte.
 */
describe('la interfaz no deja castellano sin traducir', () => {
  const archivos = jsxFiles(SRC)

  /**
   * Texto suelto entre etiquetas, o pegado a una expresión dentro de una.
   *
   * La comprobación es ESTRUCTURAL, no lingüística: no intenta adivinar en qué
   * idioma está la cadena —el primer intento marcaba «Mandatory at every visit»
   * y «Obligatorio en cada visita» por igual, porque las dos son texto suelto y
   * son las dos ramas de la MISMA traducción—. Lo que mira es si la cadena está
   * dentro del alcance de un selector de idioma.
   *
   * Es deliberadamente permisiva: una cadena sin traducir escrita justo al lado
   * de un ternario se le escapa. A cambio no tiene falsos positivos, que es lo
   * que hace que un guardia acabe desactivado.
   */
  const ALCANCE = 400
  const sueltas = (src) => {
    const out = []
    for (const m of src.matchAll(/(?:>|\})\s*([A-Za-zÁÉÍÓÚÑáéíóúñ][a-záéíóúñü ,;:.«»()0-9-]{16,})\s*(?:<|\{)/g)) {
      const txt = m[1].trim()
      // `}` cierra tanto una expresión JSX como un bloque de código, así que el
      // patrón también engancha líneas como «for (const bl of bloques)». Una
      // frase de pantalla no empieza por una palabra clave de JavaScript.
      if (/^(for|if|else|return|const|let|var|while|switch|function|import|export|await|new|typeof)\b/.test(txt)) continue
      const contexto = src.slice(Math.max(0, m.index - ALCANCE), m.index + m[0].length + ALCANCE)
      if (/lang === 'en'|lang === 'es'|\bt\(\{/.test(contexto)) continue
      out.push(txt)
    }
    return out
  }

  it.each(archivos.map((f) => [f.slice(SRC.length), f]))('%s', (_rel, ruta) => {
    expect(sueltas(readFileSync(ruta, 'utf8'))).toEqual([])
  })
})
