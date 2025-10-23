import * as clack from '@clack/prompts';
import chalk from 'chalk';
import { SessionStore } from '@goudclaude/session';

/**
 * Resume a previous session
 */
export function resumeSession(sessionId: string): void {
  const store = new SessionStore();
  const session = store.loadSession(sessionId);

  if (!session) {
    clack.log.error(chalk.red(`Session ${sessionId} not found`));
    store.close();
    return;
  }

  console.log(chalk.bold('\nSession Details:\n'));
  console.log(`ID: ${chalk.cyan(session.id)}`);
  console.log(`Ticket: ${chalk.bold(session.ticket.title)}`);
  console.log(`Status: ${chalk.yellow(session.status)}`);
  console.log(`\nTasks (${session.tasks.length}):`);

  session.tasks.forEach((task) => {
    const status =
      task.status === 'completed'
        ? '[DONE]'
        : task.status === 'in_progress'
          ? '[WORK]'
          : task.status === 'failed'
            ? '[FAIL]'
            : '[PEND]';

    console.log(`  ${status} ${task.title} ${chalk.dim(`(${task.status})`)}`);
  });

  console.log(chalk.dim('\nNote: Resume functionality will be implemented in next version'));

  store.close();
}
