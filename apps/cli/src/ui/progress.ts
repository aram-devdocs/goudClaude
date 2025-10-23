import chalk from 'chalk';
import type { OrchestratorEvent } from '@goudclaude/core';

/**
 * Display progress updates based on orchestrator events
 */
export function displayProgress(
  event: OrchestratorEvent,
  progress: { total: number; completed: number; inProgress: number; percentComplete: number }
): void {
  switch (event.type) {
    case 'task_created': {
      const task = event.data as any;
      console.log(chalk.dim(`  + Created task: ${task.title}`));
      break;
    }

    case 'task_started': {
      const task = event.data as any;
      console.log(chalk.blue(`  ▶ Started: ${task.title}`));
      break;
    }

    case 'task_completed': {
      const task = event.data as any;
      console.log(chalk.green(`  ✓ Completed: ${task.title}`));
      break;
    }

    case 'task_failed': {
      const data = event.data as any;
      console.log(chalk.red(`  ✗ Failed: ${data.task.title}`));
      console.log(chalk.red(`    Error: ${data.error}`));
      break;
    }

    case 'agent_spawned': {
      const agent = event.data as any;
      console.log(chalk.cyan(`  [AGENT] Spawned ${agent.role} agent`));
      break;
    }

    case 'agent_completed': {
      const result = event.data as any;
      console.log(chalk.gray(`     ${result.role}: ${result.summary.slice(0, 80)}...`));
      break;
    }

    case 'session_updated': {
      // Show progress bar
      const barLength = 30;
      const filled = Math.round((progress.percentComplete / 100) * barLength);
      const empty = barLength - filled;
      const bar = '█'.repeat(filled) + '░'.repeat(empty);

      console.log(
        chalk.gray(`  [${bar}] ${progress.percentComplete}% `) +
          chalk.dim(`(${progress.completed}/${progress.total})`)
      );
      break;
    }
  }
}
