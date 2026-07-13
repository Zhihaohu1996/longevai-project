# LongevAi — i18n (ES/EN) — convención

Idioma por defecto: **español** (`es`). Toggle ES/EN en el chrome (LanguageSelector).

## Cómo funciona

- El estado de idioma vive en [`src/i18n/LanguageContext.jsx`](src/i18n/LanguageContext.jsx)
  (`LanguageProvider` + hook `useLanguage()`), persistido en `localStorage['longevai-lang']`
  y sincronizado con `<html lang>`.
- Toda cadena visible se resuelve con el helper **reactivo** `t`:

  ```jsx
  const { t } = useLanguage()
  <h2>{t({ es: 'Revisión semanal', en: 'Weekly Review' })}</h2>
  ```

- `t` acepta un string (lo devuelve tal cual) o un objeto `{ es, en }`. Si falta un
  idioma hace fallback (nunca renderiza `[object Object]`).

## Reglas (obligatorias)

1. **Usa SIEMPRE el `t` del hook** (`const { t } = useLanguage()`), nunca un helper
   `t` a nivel de módulo. Un `t` de módulo se resuelve **una sola vez** al importar y
   **no reacciona** al cambio de idioma → es un bug. (Ya se eliminaron.)
2. **Datos a nivel de módulo** (config, arreglos mock) que contienen texto visible:
   guarda el texto como objeto `{ es, en }` y resuélvelo en el render con `t(...)`.

   ```jsx
   // datos (módulo)
   const STATUS = { stable: { label: { es: 'Estable', en: 'Stable' }, color: '...' } }
   // render (dentro del componente, con el hook t)
   {t(STATUS[s].label)}
   ```

   Al convertir un campo a `{ es, en }`, **envuelve TODOS sus usos con `t(...)`**
   (si se renderiza el objeto crudo, React lanza "Objects are not valid as a React child").
3. **No traducir**: nombres de personas, números de habitación, nombres de medicamentos,
   correos, cédulas/licencias, acrónimos clínicos (GDS, WHOQOL, Barthel, TUG, SpO2, BMI/IMC,
   EPOC, DM2), la marca **LongevAi**, "Amatista Life", ni valores usados como **claves,
   comparaciones o lógica** (`status === 'urgent'`, keys de objetos, rutas).
4. **Español natural y profesional** (registro clínico, México). Sentence case.
5. **Sin emojis** (solo iconos lucide).

## Estado

Todo `src/` cumple la convención; el toggle ES/EN traduce el 100% de la UI y los datos.
