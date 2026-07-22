/**
 * Copilot service — picks the provider and guarantees an answer.
 *
 * Provider selection is a pure function of configuration: Claude when
 * ANTHROPIC_API_KEY is present, the grounded deterministic explainer otherwise.
 * On a Claude error (network, rate limit, spend) we fall back to the
 * deterministic answer rather than failing the request — the copilot is a
 * decision-support surface and must never go dark on the user.
 */
import { env } from '../../config/env.js'
import { logger } from '../../lib/logger.js'
import { AnthropicProvider } from './anthropic-provider.js'
import { DeterministicProvider } from './deterministic-provider.js'
import type { CopilotAnswer, CopilotContext, CopilotProvider } from './types.js'

const deterministic = new DeterministicProvider()

export function selectProvider(): CopilotProvider {
  if (env.ANTHROPIC_API_KEY) return new AnthropicProvider(env.ANTHROPIC_API_KEY, env.AI_MODEL_FAST)
  return deterministic
}

/** Which provider WOULD answer, without running it (for /health-style reporting). */
export function activeProviderName(): 'deterministic' | 'claude' {
  return env.ANTHROPIC_API_KEY ? 'claude' : 'deterministic'
}

export async function answerQuestion(question: string, ctx: CopilotContext): Promise<CopilotAnswer> {
  const provider = selectProvider()
  if (provider.name === 'deterministic') return provider.answer(question, ctx)

  try {
    return await provider.answer(question, ctx)
  } catch (err) {
    logger.warn({ err }, 'copilot: Claude failed, falling back to deterministic explainer')
    const fallback = await deterministic.answer(question, ctx)
    return { ...fallback, degraded: true }
  }
}
