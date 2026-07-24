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
import { AnthropicProvider, EmptyClaudeResponseError, COPILOT_PROMPT_VERSION } from './anthropic-provider.js'
import { DeterministicProvider } from './deterministic-provider.js'
import { isOverMonthlyCap, recordSpend } from './spend.js'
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

export interface AnswerOptions {
  /** True when the resident(s) in scope lack an active INTL_TRANSFER_AI consent
   *  — their data must NOT be sent to Anthropic, so we stay deterministic. */
  aiTransferBlocked?: boolean
}

export async function answerQuestion(
  question: string,
  ctx: CopilotContext,
  opts: AnswerOptions = {},
): Promise<CopilotAnswer> {
  const provider = selectProvider()

  // Compliance gate: without consent to the international transfer, the resident
  // data in `ctx` may never reach Claude — answer with the local explainer.
  if (provider.name === 'deterministic' || opts.aiTransferBlocked) {
    if (opts.aiTransferBlocked && provider.name === 'claude') {
      logger.info('copilot: INTL_TRANSFER_AI consent missing — using deterministic explainer')
    }
    return deterministic.answer(question, ctx)
  }

  // Spend gate: at/over the monthly USD cap, stop spending — answer locally.
  // FAIL CLOSED: if the cap can't be read (DB error), do NOT call Claude — an
  // outage must not let spend blow past the cap — and keep the assistant alive
  // on the deterministic explainer rather than 500-ing (the 'never go dark'
  // invariant above).
  let overCap: boolean
  try {
    overCap = await isOverMonthlyCap(ctx.orgId, env.AI_MONTHLY_SPEND_CAP_USD)
  } catch (err) {
    logger.warn({ err, orgId: ctx.orgId }, 'copilot: spend-cap check failed — failing closed to deterministic')
    const safe = await deterministic.answer(question, ctx)
    return { ...safe, degraded: true }
  }
  if (overCap) {
    logger.warn({ orgId: ctx.orgId, capUsd: env.AI_MONTHLY_SPEND_CAP_USD }, 'copilot: monthly AI spend cap reached — using deterministic explainer')
    const capped = await deterministic.answer(question, ctx)
    return { ...capped, degraded: true }
  }

  try {
    const answer = await provider.answer(question, ctx)
    // Record the spend (best-effort: a ledger write must never fail the answer).
    if (answer.usage) {
      recordSpend(ctx.orgId, answer.model ?? 'unknown', answer.usage.inputTokens, answer.usage.outputTokens, answer.promptVersion ?? 'unknown').catch(
        (err) => logger.warn({ err }, 'copilot: failed to record AI spend'),
      )
    }
    return answer
  } catch (err) {
    // A billed-but-empty 200 (usage, no text) still cost money — record it so the
    // cap accounts for spend that actually happened, even though we now degrade.
    if (err instanceof EmptyClaudeResponseError) {
      recordSpend(ctx.orgId, err.model, err.usage.inputTokens, err.usage.outputTokens, COPILOT_PROMPT_VERSION).catch(
        (e) => logger.warn({ err: e }, 'copilot: failed to record AI spend'),
      )
    }
    logger.warn({ err }, 'copilot: Claude failed, falling back to deterministic explainer')
    const fallback = await deterministic.answer(question, ctx)
    return { ...fallback, degraded: true }
  }
}
