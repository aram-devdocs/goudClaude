import type { Ticket, Task } from './task.js';
import type { AgentState, AgentResult } from './agent.js';

/**
 * Session status
 */
export type SessionStatus =
  | 'active' // Currently running
  | 'paused' // Paused by user
  | 'completed' // Successfully finished
  | 'failed' // Failed with errors
  | 'cancelled'; // Cancelled by user

/**
 * A work session for processing a ticket
 */
export interface Session {
  id: string;
  ticket: Ticket;
  status: SessionStatus;
  tasks: Task[];
  activeAgents: AgentState[];
  agentResults: AgentResult[];
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
  totalTokensUsed: number;
  totalCost: number;
}

/**
 * Session metadata for listing/searching
 */
export interface SessionMetadata {
  id: string;
  ticketTitle: string;
  status: SessionStatus;
  createdAt: Date;
  completedAt?: Date;
  totalTokensUsed: number;
  totalCost: number;
}

/**
 * Checkpoint for resuming a session
 */
export interface SessionCheckpoint {
  sessionId: string;
  timestamp: Date;
  pendingTasks: Task[];
  activeAgents: AgentState[];
  context: string; // Serialized context for orchestrator
}
