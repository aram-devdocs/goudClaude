import type { AgentRole, ClaudeModel } from './agent.js';

/**
 * Token usage statistics
 */
export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  cacheCreationTokens?: number;
  cacheReadTokens?: number;
  total: number;
}

/**
 * Cost breakdown for a single API call
 */
export interface CostBreakdown {
  inputCost: number;
  outputCost: number;
  cacheCreationCost?: number;
  cacheReadCost?: number;
  totalCost: number;
  currency: 'USD';
}

/**
 * Telemetry event types
 */
export type TelemetryEventType =
  | 'agent_started'
  | 'agent_completed'
  | 'agent_failed'
  | 'task_created'
  | 'task_assigned'
  | 'task_completed'
  | 'task_failed'
  | 'api_call'
  | 'session_started'
  | 'session_completed';

/**
 * Generic telemetry event
 */
export interface TelemetryEvent {
  id: string;
  sessionId: string;
  type: TelemetryEventType;
  timestamp: Date;
  data: Record<string, unknown>;
}

/**
 * Agent-specific telemetry
 */
export interface AgentTelemetry {
  agentId: string;
  role: AgentRole;
  model: ClaudeModel;
  tokenUsage: TokenUsage;
  cost: CostBreakdown;
  durationMs: number;
  apiCalls: number;
}

/**
 * Session-level telemetry summary
 */
export interface SessionTelemetry {
  sessionId: string;
  totalTokenUsage: TokenUsage;
  totalCost: CostBreakdown;
  totalDurationMs: number;
  agentTelemetry: AgentTelemetry[];
  apiCalls: number;
}

/**
 * Pricing per model (as of Jan 2025)
 * Prices in USD per million tokens
 */
export interface ModelPricing {
  model: ClaudeModel;
  inputPricePerMToken: number;
  outputPricePerMToken: number;
  cacheCreationPricePerMToken?: number;
  cacheReadPricePerMToken?: number;
}

/**
 * Current Claude API pricing
 */
export const CLAUDE_PRICING: Record<ClaudeModel, ModelPricing> = {
  'claude-opus-4': {
    model: 'claude-opus-4',
    inputPricePerMToken: 15.0,
    outputPricePerMToken: 75.0,
    cacheCreationPricePerMToken: 18.75,
    cacheReadPricePerMToken: 1.5,
  },
  'claude-sonnet-4.5': {
    model: 'claude-sonnet-4.5',
    inputPricePerMToken: 3.0,
    outputPricePerMToken: 15.0,
    cacheCreationPricePerMToken: 3.75,
    cacheReadPricePerMToken: 0.3,
  },
  'claude-haiku-4.5': {
    model: 'claude-haiku-4.5',
    inputPricePerMToken: 1.0,
    outputPricePerMToken: 5.0,
    cacheCreationPricePerMToken: 1.25,
    cacheReadPricePerMToken: 0.1,
  },
};
