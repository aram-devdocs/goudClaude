import type { TokenUsage, CostBreakdown, ClaudeModel, ModelPricing } from '@goudclaude/types';
import { CLAUDE_PRICING } from '@goudclaude/types';

/**
 * Calculate cost for token usage
 */
export class CostCalculator {
  /**
   * Calculate cost for a given model and token usage
   */
  static calculateCost(model: ClaudeModel, usage: TokenUsage): CostBreakdown {
    const pricing = CLAUDE_PRICING[model];

    const inputCost = (usage.inputTokens / 1_000_000) * pricing.inputPricePerMToken;
    const outputCost = (usage.outputTokens / 1_000_000) * pricing.outputPricePerMToken;

    let cacheCreationCost = 0;
    let cacheReadCost = 0;

    if (usage.cacheCreationTokens && pricing.cacheCreationPricePerMToken) {
      cacheCreationCost =
        (usage.cacheCreationTokens / 1_000_000) * pricing.cacheCreationPricePerMToken;
    }

    if (usage.cacheReadTokens && pricing.cacheReadPricePerMToken) {
      cacheReadCost = (usage.cacheReadTokens / 1_000_000) * pricing.cacheReadPricePerMToken;
    }

    const totalCost = inputCost + outputCost + cacheCreationCost + cacheReadCost;

    return {
      inputCost,
      outputCost,
      cacheCreationCost: cacheCreationCost > 0 ? cacheCreationCost : undefined,
      cacheReadCost: cacheReadCost > 0 ? cacheReadCost : undefined,
      totalCost,
      currency: 'USD',
    };
  }

  /**
   * Format cost for display
   */
  static formatCost(cost: number, showCents = true): string {
    if (showCents) {
      return `$${cost.toFixed(4)}`;
    }
    return `$${cost.toFixed(2)}`;
  }

  /**
   * Format token count for display
   */
  static formatTokens(tokens: number): string {
    if (tokens >= 1_000_000) {
      return `${(tokens / 1_000_000).toFixed(2)}M`;
    }
    if (tokens >= 1_000) {
      return `${(tokens / 1_000).toFixed(1)}K`;
    }
    return tokens.toString();
  }

  /**
   * Get pricing for a model
   */
  static getPricing(model: ClaudeModel): ModelPricing {
    return CLAUDE_PRICING[model];
  }
}
