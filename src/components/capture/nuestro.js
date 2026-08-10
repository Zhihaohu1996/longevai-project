/**
 * What each aspect of `item.nuestro` means on screen.
 *
 * The standing rule on this project is that we build Dirección's content, not
 * our own — so anything we did author has to be legible as ours to the
 * clinician validating the form, not just to a reader of the source.
 *
 * It lives in its own module, away from the component, so a test can assert
 * that every key any form declares has a translation here. The fallback in
 * CaptureItem prints the raw key, which put `clavesDeOpcion` on a clinician's
 * screen once already.
 */
export const NUESTRO = {
  id: { es: 'identificador', en: 'field id' },
  rango: { es: 'rango permitido', en: 'allowed range' },
  frases: { es: 'frases sugeridas', en: 'suggested phrases' },
  opciones: { es: 'opciones', en: 'options' },
  // The labels can be the booklet's while their machine keys are ours: the Guía
  // general fixes only the reactivo identifier as the database field name.
  clavesDeOpcion: { es: 'claves de opción', en: 'option keys' },
  puntajes: { es: 'puntajes', en: 'scores' },
  bandas: { es: 'bandas de color', en: 'colour bands' },
}
