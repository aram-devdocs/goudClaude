import type { AgentRole } from './agent.js';

/**
 * Task priority levels
 */
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

/**
 * Task status in the execution pipeline
 */
export type TaskStatus =
  | 'pending' // Not started yet
  | 'assigned' // Assigned to an agent
  | 'in_progress' // Agent working on it
  | 'completed' // Successfully done
  | 'failed' // Failed with errors
  | 'blocked'; // Waiting on dependencies

/**
 * Type of task to be performed
 */
export type TaskType =
  | 'plan' // Architectural planning
  | 'implement' // Code implementation
  | 'test' // Run tests
  | 'review' // Code review
  | 'debug' // Fix bugs/errors
  | 'build'; // Build verification

/**
 * A discrete unit of work
 */
export interface Task {
  id: string;
  type: TaskType;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  assignedTo?: AgentRole;
  dependencies?: string[]; // Task IDs that must complete first
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  result?: string;
  error?: string;
}

/**
 * A ticket/issue to be processed by goudClaude
 */
export interface Ticket {
  id: string;
  title: string;
  description: string;
  acceptanceCriteria?: string[];
  labels?: string[];
  estimatedComplexity?: 'simple' | 'medium' | 'complex';
  createdAt: Date;
}

/**
 * Task decomposition result from orchestrator
 */
export interface TaskDecomposition {
  ticketId: string;
  tasks: Task[];
  estimatedDuration?: string;
  suggestedApproach?: string;
}
