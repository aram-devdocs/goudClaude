/**
 * Agent role types for specialized subagents
 */
export type AgentRole =
  | 'orchestrator' // Main coordinator agent (Opus 4)
  | 'architect' // Plans architecture and design
  | 'builder' // Implements features
  | 'tester' // Runs tests and verifies
  | 'reviewer' // Code review and quality checks
  | 'debugger'; // Fixes bugs and errors

/**
 * Claude model types
 */
export type ClaudeModel = 'claude-opus-4' | 'claude-sonnet-4.5' | 'claude-haiku-4.5';

/**
 * Agent status during execution
 */
export type AgentStatus = 'idle' | 'planning' | 'working' | 'waiting' | 'completed' | 'failed';

/**
 * Configuration for spawning an agent
 */
export interface AgentConfig {
  role: AgentRole;
  model: ClaudeModel;
  description: string;
  systemPrompt: string;
  tools?: string[];
  maxTokens?: number;
}

/**
 * Runtime state of an active agent
 */
export interface AgentState {
  id: string;
  role: AgentRole;
  model: ClaudeModel;
  status: AgentStatus;
  currentTask?: string;
  startedAt: Date;
  completedAt?: Date;
  error?: string;
}

/**
 * Result returned by an agent after task completion
 */
export interface AgentResult {
  agentId: string;
  role: AgentRole;
  success: boolean;
  summary: string; // Concise summary for orchestrator
  detailedOutput?: string; // Full output (stored but not loaded into context)
  tokensUsed: number;
  durationMs: number;
  error?: string;
}
