import { useMutation } from '@tanstack/react-query'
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
