import { nanoid } from 'nanoid';
import type { Task, TaskType, TaskPriority, TaskStatus, AgentRole } from '@goudclaude/types';

/**
 * Task queue manager for organizing and prioritizing work
 */
export class TaskQueue {
  private tasks: Map<string, Task> = new Map();

  /**
   * Create a new task
   */
  createTask(params: {
    type: TaskType;
    title: string;
    description: string;
    priority?: TaskPriority;
    dependencies?: string[];
  }): Task {
    const task: Task = {
      id: nanoid(),
      type: params.type,
      title: params.title,
      description: params.description,
      priority: params.priority || 'medium',
      status: 'pending',
      dependencies: params.dependencies,
      createdAt: new Date(),
    };

    this.tasks.set(task.id, task);
    return task;
  }

  /**
   * Get a task by ID
   */
  getTask(id: string): Task | undefined {
    return this.tasks.get(id);
  }

  /**
   * Get all tasks
   */
  getAllTasks(): Task[] {
    return Array.from(this.tasks.values());
  }

  /**
   * Get tasks by status
   */
  getTasksByStatus(status: TaskStatus): Task[] {
    return this.getAllTasks().filter((task) => task.status === status);
  }

  /**
   * Get available tasks (pending with no blocked dependencies)
   */
  getAvailableTasks(): Task[] {
    return this.getAllTasks().filter((task) => {
      if (task.status !== 'pending') return false;

      // Check if all dependencies are completed
      if (task.dependencies && task.dependencies.length > 0) {
        return task.dependencies.every((depId) => {
          const dep = this.tasks.get(depId);
          return dep?.status === 'completed';
        });
      }

      return true;
    });
  }

  /**
   * Assign a task to an agent
   */
  assignTask(taskId: string, agentRole: AgentRole): void {
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new Error(`Task ${taskId} not found`);
    }

    task.assignedTo = agentRole;
    task.status = 'assigned';
  }

  /**
   * Mark a task as in progress
   */
  startTask(taskId: string): void {
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new Error(`Task ${taskId} not found`);
    }

    task.status = 'in_progress';
    task.startedAt = new Date();
  }

  /**
   * Mark a task as completed
   */
  completeTask(taskId: string, result?: string): void {
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new Error(`Task ${taskId} not found`);
    }

    task.status = 'completed';
    task.completedAt = new Date();
    task.result = result;
  }

  /**
   * Mark a task as failed
   */
  failTask(taskId: string, error: string): void {
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new Error(`Task ${taskId} not found`);
    }

    task.status = 'failed';
    task.completedAt = new Date();
    task.error = error;
  }

  /**
   * Check if all tasks are completed
   */
  allTasksCompleted(): boolean {
    return this.getAllTasks().every((task) => task.status === 'completed');
  }

  /**
   * Get progress summary
   */
  getProgress(): {
    total: number;
    completed: number;
    failed: number;
    inProgress: number;
    pending: number;
    percentComplete: number;
  } {
    const all = this.getAllTasks();
    const total = all.length;
    const completed = all.filter((t) => t.status === 'completed').length;
    const failed = all.filter((t) => t.status === 'failed').length;
    const inProgress = all.filter((t) => t.status === 'in_progress').length;
    const pending = all.filter((t) => t.status === 'pending').length;

    return {
      total,
      completed,
      failed,
      inProgress,
      pending,
      percentComplete: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  }
}
