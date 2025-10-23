import Database from 'better-sqlite3';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import type {
  Session,
  SessionMetadata,
  SessionCheckpoint,
  Task,
  AgentResult,
  Ticket,
} from '@goudclaude/types';
import { SCHEMA } from './schema.js';

/**
 * SQLite-based session persistence store
 */
export class SessionStore {
  private db: Database.Database;

  constructor(dbPath?: string) {
    const path = dbPath || join(process.cwd(), '.goudclaude', 'sessions.db');

    // Ensure directory exists
    const dir = join(path, '..');
    mkdirSync(dir, { recursive: true });

    this.db = new Database(path);
    this.db.pragma('journal_mode = WAL');
    this.db.exec(SCHEMA);
  }

  /**
   * Save a session to the database
   */
  saveSession(session: Session): void {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO sessions (
        id, ticket_id, ticket_title, ticket_description, ticket_data,
        status, created_at, updated_at, completed_at,
        total_tokens_used, total_cost
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      session.id,
      session.ticket.id,
      session.ticket.title,
      session.ticket.description,
      JSON.stringify(session.ticket),
      session.status,
      session.createdAt.getTime(),
      session.updatedAt.getTime(),
      session.completedAt?.getTime() || null,
      session.totalTokensUsed,
      session.totalCost
    );

    // Save tasks
    this.saveTasks(session.id, session.tasks);

    // Save agent results
    this.saveAgentResults(session.id, session.agentResults);
  }

  /**
   * Load a session by ID
   */
  loadSession(sessionId: string): Session | null {
    const stmt = this.db.prepare(`
      SELECT * FROM sessions WHERE id = ?
    `);

    const row = stmt.get(sessionId) as any;
    if (!row) return null;

    const ticket: Ticket = JSON.parse(row.ticket_data);
    const tasks = this.loadTasks(sessionId);
    const agentResults = this.loadAgentResults(sessionId);

    return {
      id: row.id,
      ticket,
      status: row.status,
      tasks,
      activeAgents: [], // Active agents not persisted
      agentResults,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      completedAt: row.completed_at ? new Date(row.completed_at) : undefined,
      totalTokensUsed: row.total_tokens_used,
      totalCost: row.total_cost,
    };
  }

  /**
   * List all sessions
   */
  listSessions(limit = 50): SessionMetadata[] {
    const stmt = this.db.prepare(`
      SELECT
        id, ticket_title, status, created_at, completed_at,
        total_tokens_used, total_cost
      FROM sessions
      ORDER BY created_at DESC
      LIMIT ?
    `);

    const rows = stmt.all(limit) as any[];

    return rows.map((row) => ({
      id: row.id,
      ticketTitle: row.ticket_title,
      status: row.status,
      createdAt: new Date(row.created_at),
      completedAt: row.completed_at ? new Date(row.completed_at) : undefined,
      totalTokensUsed: row.total_tokens_used,
      totalCost: row.total_cost,
    }));
  }

  /**
   * Delete a session
   */
  deleteSession(sessionId: string): void {
    const stmt = this.db.prepare('DELETE FROM sessions WHERE id = ?');
    stmt.run(sessionId);
  }

  /**
   * Save tasks for a session
   */
  private saveTasks(sessionId: string, tasks: Task[]): void {
    // Clear existing tasks
    this.db.prepare('DELETE FROM tasks WHERE session_id = ?').run(sessionId);

    const stmt = this.db.prepare(`
      INSERT INTO tasks (
        id, session_id, type, title, description, priority, status,
        assigned_to, dependencies, created_at, started_at, completed_at,
        result, error
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const task of tasks) {
      stmt.run(
        task.id,
        sessionId,
        task.type,
        task.title,
        task.description,
        task.priority,
        task.status,
        task.assignedTo || null,
        task.dependencies ? JSON.stringify(task.dependencies) : null,
        task.createdAt.getTime(),
        task.startedAt?.getTime() || null,
        task.completedAt?.getTime() || null,
        task.result || null,
        task.error || null
      );
    }
  }

  /**
   * Load tasks for a session
   */
  private loadTasks(sessionId: string): Task[] {
    const stmt = this.db.prepare(`
      SELECT * FROM tasks WHERE session_id = ? ORDER BY created_at
    `);

    const rows = stmt.all(sessionId) as any[];

    return rows.map((row) => ({
      id: row.id,
      type: row.type,
      title: row.title,
      description: row.description,
      priority: row.priority,
      status: row.status,
      assignedTo: row.assigned_to,
      dependencies: row.dependencies ? JSON.parse(row.dependencies) : undefined,
      createdAt: new Date(row.created_at),
      startedAt: row.started_at ? new Date(row.started_at) : undefined,
      completedAt: row.completed_at ? new Date(row.completed_at) : undefined,
      result: row.result,
      error: row.error,
    }));
  }

  /**
   * Save agent results for a session
   */
  private saveAgentResults(sessionId: string, results: AgentResult[]): void {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO agent_results (
        id, session_id, agent_id, role, success, summary, detailed_output,
        tokens_used, duration_ms, error, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const result of results) {
      stmt.run(
        `${sessionId}-${result.agentId}`,
        sessionId,
        result.agentId,
        result.role,
        result.success ? 1 : 0,
        result.summary,
        result.detailedOutput || null,
        result.tokensUsed,
        result.durationMs,
        result.error || null,
        Date.now()
      );
    }
  }

  /**
   * Load agent results for a session
   */
  private loadAgentResults(sessionId: string): AgentResult[] {
    const stmt = this.db.prepare(`
      SELECT * FROM agent_results WHERE session_id = ? ORDER BY created_at
    `);

    const rows = stmt.all(sessionId) as any[];

    return rows.map((row) => ({
      agentId: row.agent_id,
      role: row.role,
      success: row.success === 1,
      summary: row.summary,
      detailedOutput: row.detailed_output,
      tokensUsed: row.tokens_used,
      durationMs: row.duration_ms,
      error: row.error,
    }));
  }

  /**
   * Save a checkpoint for resuming later
   */
  saveCheckpoint(checkpoint: SessionCheckpoint): void {
    const stmt = this.db.prepare(`
      INSERT INTO checkpoints (
        session_id, timestamp, pending_tasks, active_agents, context
      ) VALUES (?, ?, ?, ?, ?)
    `);

    stmt.run(
      checkpoint.sessionId,
      checkpoint.timestamp.getTime(),
      JSON.stringify(checkpoint.pendingTasks),
      JSON.stringify(checkpoint.activeAgents),
      checkpoint.context
    );
  }

  /**
   * Load latest checkpoint for a session
   */
  loadCheckpoint(sessionId: string): SessionCheckpoint | null {
    const stmt = this.db.prepare(`
      SELECT * FROM checkpoints
      WHERE session_id = ?
      ORDER BY timestamp DESC
      LIMIT 1
    `);

    const row = stmt.get(sessionId) as any;
    if (!row) return null;

    return {
      sessionId: row.session_id,
      timestamp: new Date(row.timestamp),
      pendingTasks: JSON.parse(row.pending_tasks),
      activeAgents: JSON.parse(row.active_agents),
      context: row.context,
    };
  }

  /**
   * Close the database connection
   */
  close(): void {
    this.db.close();
  }
}
