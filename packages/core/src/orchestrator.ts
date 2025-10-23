import Anthropic from '@anthropic-ai/sdk';
import type { Ticket, Task, AgentResult, AgentRole, Session } from '@goudclaude/types';
import { nanoid } from 'nanoid';
import { AgentFactory } from './agent-factory.js';
import { TaskQueue } from './task-queue.js';

/**
 * Orchestrator configuration
 */
export interface OrchestratorConfig {
  apiKey: string;
  workingDirectory: string;
  maxParallelAgents?: number;
  verbose?: boolean;
}

/**
 * Event emitted by the orchestrator
 */
export interface OrchestratorEvent {
  type:
    | 'task_created'
    | 'task_started'
    | 'task_completed'
    | 'task_failed'
    | 'agent_spawned'
    | 'agent_completed'
    | 'session_updated';
  data: unknown;
  timestamp: Date;
}

/**
 * Main orchestrator class that coordinates all agents
 */
export class Orchestrator {
  private client: Anthropic;
  private config: OrchestratorConfig;
  private agentFactory: AgentFactory;
  private taskQueue: TaskQueue;
  private session: Session | null = null;
  private eventListeners: ((event: OrchestratorEvent) => void)[] = [];

  constructor(config: OrchestratorConfig) {
    this.config = config;
    this.client = new Anthropic({ apiKey: config.apiKey });
    this.agentFactory = new AgentFactory();
    this.taskQueue = new TaskQueue();
  }

  /**
   * Subscribe to orchestrator events
   */
  on(listener: (event: OrchestratorEvent) => void): void {
    this.eventListeners.push(listener);
  }

  /**
   * Emit an event to all listeners
   */
  private emit(type: OrchestratorEvent['type'], data: unknown): void {
    const event: OrchestratorEvent = {
      type,
      data,
      timestamp: new Date(),
    };
    this.eventListeners.forEach((listener) => listener(event));
  }

  /**
   * Start a new session with a ticket
   */
  async startSession(ticket: Ticket): Promise<Session> {
    this.session = {
      id: nanoid(),
      ticket,
      status: 'active',
      tasks: [],
      activeAgents: [],
      agentResults: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      totalTokensUsed: 0,
      totalCost: 0,
    };

    this.emit('session_updated', this.session);
    return this.session;
  }

  /**
   * Decompose ticket into tasks using orchestrator agent
   */
  async decomposeTicket(ticket: Ticket): Promise<Task[]> {
    if (!this.session) {
      throw new Error('No active session. Call startSession first.');
    }

    // Create orchestrator prompt
    const prompt = `Analyze this ticket and break it down into discrete, actionable tasks.

TICKET:
Title: ${ticket.title}
Description: ${ticket.description}
${ticket.acceptanceCriteria ? `Acceptance Criteria:\n${ticket.acceptanceCriteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}` : ''}

Create a list of tasks with:
- Task type (plan/implement/test/review/debug/build)
- Clear title and description
- Priority level
- Dependencies between tasks

Format as JSON array of tasks.`;

    // For MVP, we'll use a simple prompt response
    // In production, this would use the Agent SDK's query/stream functions
    await this.client.messages.create({
      model: 'claude-opus-4-20250514',
      max_tokens: 4096,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    // Parse response and create tasks
    // For MVP, we'll create a basic task structure
    const tasks = this.createDefaultTasks(ticket);

    tasks.forEach((task) => {
      this.emit('task_created', task);
    });

    this.session.tasks = tasks;
    this.session.updatedAt = new Date();
    this.emit('session_updated', this.session);

    return tasks;
  }

  /**
   * Create default task structure for MVP
   */
  private createDefaultTasks(ticket: Ticket): Task[] {
    const planTask = this.taskQueue.createTask({
      type: 'plan',
      title: 'Plan implementation approach',
      description: `Create architectural plan for: ${ticket.title}`,
      priority: 'high',
    });

    const implementTask = this.taskQueue.createTask({
      type: 'implement',
      title: 'Implement feature',
      description: ticket.description,
      priority: 'high',
      dependencies: [planTask.id],
    });

    const testTask = this.taskQueue.createTask({
      type: 'test',
      title: 'Run tests and verify build',
      description: 'Execute test suite and verify build completes successfully',
      priority: 'critical',
      dependencies: [implementTask.id],
    });

    const reviewTask = this.taskQueue.createTask({
      type: 'review',
      title: 'Code review',
      description: 'Review code quality and best practices',
      priority: 'medium',
      dependencies: [testTask.id],
    });

    return [planTask, implementTask, testTask, reviewTask];
  }

  /**
   * Execute all tasks in the queue
   */
  async executeTasks(): Promise<void> {
    if (!this.session) {
      throw new Error('No active session');
    }

    while (!this.taskQueue.allTasksCompleted()) {
      const availableTasks = this.taskQueue.getAvailableTasks();

      if (availableTasks.length === 0) {
        // Check if there are any in-progress tasks
        const inProgress = this.taskQueue.getTasksByStatus('in_progress');
        if (inProgress.length > 0) {
          // Wait for in-progress tasks
          await new Promise((resolve) => setTimeout(resolve, 1000));
          continue;
        }

        // No tasks available and none in progress - check for failures
        const failed = this.taskQueue.getTasksByStatus('failed');
        if (failed.length > 0) {
          throw new Error(`Tasks failed: ${failed.map((t) => t.title).join(', ')}`);
        }

        break;
      }

      // Execute tasks in parallel (up to max limit)
      const maxParallel = this.config.maxParallelAgents || 3;
      const tasksToExecute = availableTasks.slice(0, maxParallel);

      await Promise.all(tasksToExecute.map((task) => this.executeTask(task)));
    }

    this.session.status = 'completed';
    this.session.completedAt = new Date();
    this.emit('session_updated', this.session);
  }

  /**
   * Execute a single task with an appropriate agent
   */
  private async executeTask(task: Task): Promise<void> {
    if (!this.session) return;

    // Determine agent role based on task type
    const roleMap: Record<Task['type'], AgentRole> = {
      plan: 'architect',
      implement: 'builder',
      test: 'tester',
      review: 'reviewer',
      debug: 'debugger',
      build: 'tester',
    };

    const role = roleMap[task.type];

    // Assign and start task
    this.taskQueue.assignTask(task.id, role);
    this.taskQueue.startTask(task.id);
    this.emit('task_started', task);

    // Create agent config
    const config = this.agentFactory.createConfig(role);
    const agentState = this.agentFactory.createState(config);
    agentState.status = 'working';
    agentState.currentTask = task.title;

    this.session.activeAgents.push(agentState);
    this.emit('agent_spawned', agentState);

    try {
      // Execute task (simplified for MVP)
      const result = await this.executeAgentTask(config, task);

      // Update task and agent state
      this.taskQueue.completeTask(task.id, result.summary);
      agentState.status = 'completed';
      agentState.completedAt = new Date();

      this.session.agentResults.push(result);
      this.session.totalTokensUsed += result.tokensUsed;
      this.session.updatedAt = new Date();

      this.emit('task_completed', task);
      this.emit('agent_completed', result);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.taskQueue.failTask(task.id, errorMsg);
      agentState.status = 'failed';
      agentState.error = errorMsg;
      this.emit('task_failed', { task, error: errorMsg });
    } finally {
      // Remove from active agents
      this.session.activeAgents = this.session.activeAgents.filter((a) => a.id !== agentState.id);
    }
  }

  /**
   * Execute a task with an agent (simplified for MVP)
   */
  private async executeAgentTask(
    config: AgentResult['role'] extends infer R
      ? { role: R; model: string; systemPrompt: string }
      : never,
    task: Task
  ): Promise<AgentResult> {
    const startTime = Date.now();

    // Placeholder implementation - would use Agent SDK in production
    const response = await this.client.messages.create({
      model: config.model,
      max_tokens: 4096,
      system: config.systemPrompt,
      messages: [
        {
          role: 'user',
          content: `Execute this task:\n\nTitle: ${task.title}\nDescription: ${task.description}`,
        },
      ],
    });

    const summary =
      response.content[0].type === 'text'
        ? response.content[0].text.slice(0, 500)
        : 'Task completed';

    return {
      agentId: nanoid(),
      role: config.role,
      success: true,
      summary,
      tokensUsed: response.usage.input_tokens + response.usage.output_tokens,
      durationMs: Date.now() - startTime,
    };
  }

  /**
   * Get current session
   */
  getSession(): Session | null {
    return this.session;
  }

  /**
   * Get task progress
   */
  getProgress() {
    return this.taskQueue.getProgress();
  }
}
