import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '../lib/apiClient'
import { useLanguage } from '../i18n/LanguageContext'

/** Ask the AI Copilot. Grounded in live resident/alert data server-side; answers
 *  via the deterministic explainer until an ANTHROPIC_API_KEY makes it Claude.
 *  Pass a `residentId` to scope the question to one resident's chart. */
export function useCopilot() {
  const { lang } = useLanguage()
  return useMutation({
    mutationFn: ({ question, residentId }) =>
      api.post('/copilot/ask', { question, residentId, lang }),
  })
}

/** Auto-fetched AI clinical narrative for one resident — powers the drafted
 *  summary on the printable report. Same endpoint, resident-scoped, asks for
 *  prose. Deterministic today; live Claude once the key is set. */
export function useResidentNarrative(residentId) {
  const { lang } = useLanguage()
  return useQuery({
    queryKey: ['copilot-narrative', residentId, lang],
    enabled: !!residentId,
    staleTime: 60_000,
    queryFn: () =>
      api.post('/copilot/ask', {
        residentId,
        lang,
        question:
          lang === 'es'
            ? 'Redacta un resumen clínico breve del residente para el reporte'
            : 'Draft a brief clinical summary of the resident for the report',
      }),
  })
}
