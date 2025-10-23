import { nanoid } from 'nanoid';
import type { AgentConfig, AgentRole, AgentState, ClaudeModel } from '@goudclaude/types';
import { getAgentPrompt } from './agent-prompts.js';

/**
 * Default model selection based on agent role
 */
const DEFAULT_MODELS: Record<AgentRole, ClaudeModel> = {
  orchestrator: 'claude-opus-4', // Best reasoning for coordination
  architect: 'claude-sonnet-4.5', // Good balance for planning
  builder: 'claude-sonnet-4.5', // Fast and cost-effective
  tester: 'claude-sonnet-4.5', // Fast test execution
  reviewer: 'claude-sonnet-4.5', // Good for code analysis
  debugger: 'claude-sonnet-4.5', // Fast debugging iterations
};

/**
 * Agent factory for creating configured agents
 */
export class AgentFactory {
  /**
   * Create an agent configuration
   */
  createConfig(
    role: AgentRole,
    options: {
      model?: ClaudeModel;
      description?: string;
      tools?: string[];
      maxTokens?: number;
    } = {}
  ): AgentConfig {
    const model = options.model || DEFAULT_MODELS[role];
    const systemPrompt = getAgentPrompt(role);

    return {
      role,
      model,
      description: options.description || `${role} agent`,
      systemPrompt,
      tools: options.tools,
      maxTokens: options.maxTokens,
    };
  }

  /**
   * Create initial agent state
   */
  createState(config: AgentConfig): AgentState {
    return {
      id: nanoid(),
      role: config.role,
      model: config.model,
      status: 'idle',
      startedAt: new Date(),
    };
  }

  /**
   * Create a pre-configured orchestrator agent
   */
  createOrchestrator(): AgentConfig {
    return this.createConfig('orchestrator', {
      description: 'Main orchestrator agent for coordinating subagents',
      maxTokens: 16000,
    });
  }

  /**
   * Create a pre-configured architect agent
   */
  createArchitect(): AgentConfig {
    return this.createConfig('architect', {
      description: 'Design architecture and technical specifications',
    });
  }

  /**
   * Create a pre-configured builder agent
   */
  createBuilder(): AgentConfig {
    return this.createConfig('builder', {
      description: 'Implement features and write code',
    });
  }

  /**
   * Create a pre-configured tester agent
   */
  createTester(): AgentConfig {
    return this.createConfig('tester', {
      description: 'Run tests and verify builds',
    });
  }

  /**
   * Create a pre-configured reviewer agent
   */
  createReviewer(): AgentConfig {
    return this.createConfig('reviewer', {
      description: 'Review code quality and best practices',
    });
  }

  /**
   * Create a pre-configured debugger agent
   */
  createDebugger(): AgentConfig {
    return this.createConfig('debugger', {
      description: 'Debug and fix issues',
    });
  }
}
