import { createContext, useContext, useState, useCallback, useEffect } from 'react'

const LanguageContext = createContext()

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => localStorage.getItem('longevai-lang') || 'es')

  // Keep <html lang> in sync for a11y / correct browser behavior
  useEffect(() => { document.documentElement.lang = lang }, [lang])

  const setLang = useCallback((newLang) => {
    setLangState(newLang)
    localStorage.setItem('longevai-lang', newLang)
  }, [])

  // Resolve a translation. Accepts a plain string (returned as-is) or a
  // { es, en } object. Falls back so a partial object never renders as
  // "[object Object]".
  const t = useCallback((translations) => {
    if (translations == null) return ''
    if (typeof translations === 'string') return translations
    if (typeof translations === 'object') return translations[lang] ?? translations.es ?? translations.en ?? ''
    return String(translations)
  }, [lang])

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider')
  return ctx
}
