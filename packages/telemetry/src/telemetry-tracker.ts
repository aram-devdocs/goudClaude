import type { TelemetryEvent, TelemetryEventType, SessionTelemetry } from '@goudclaude/types';
import { nanoid } from 'nanoid';

/**
 * Tracks telemetry events and aggregates metrics
 */
export class TelemetryTracker {
  private events: TelemetryEvent[] = [];
  private sessionId: string;

  constructor(sessionId: string) {
    this.sessionId = sessionId;
  }

  /**
   * Record a telemetry event
   */
  recordEvent(type: TelemetryEventType, data: Record<string, unknown>): void {
    const event: TelemetryEvent = {
      id: nanoid(),
      sessionId: this.sessionId,
      type,
      timestamp: new Date(),
      data,
    };

    this.events.push(event);
  }

  /**
   * Get all events
   */
  getEvents(): TelemetryEvent[] {
    return [...this.events];
  }

  /**
   * Get events by type
   */
  getEventsByType(type: TelemetryEventType): TelemetryEvent[] {
    return this.events.filter((e) => e.type === type);
  }

  /**
   * Calculate session telemetry summary
   */
  getSessionSummary(): Partial<SessionTelemetry> {
    const agentCompletedEvents = this.getEventsByType('agent_completed');
    const apiCallEvents = this.getEventsByType('api_call');

    let totalInputTokens = 0;
    let totalDuration = 0;

    for (const event of agentCompletedEvents) {
      const data = event.data as any;
      if (data.tokensUsed) {
        totalInputTokens += data.tokensUsed;
      }
      if (data.durationMs) {
        totalDuration += data.durationMs;
      }
    }

    return {
      sessionId: this.sessionId,
      totalTokenUsage: {
        inputTokens: totalInputTokens,
        outputTokens: 0,
        total: totalInputTokens,
      },
      totalDurationMs: totalDuration,
      apiCalls: apiCallEvents.length,
    };
  }

  /**
   * Clear all events
   */
  clear(): void {
    this.events = [];
  }
}
