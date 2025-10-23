import * as clack from '@clack/prompts';
import chalk from 'chalk';
import { SessionStore } from '@goudclaude/session';
import { CostCalculator } from '@goudclaude/telemetry';

/**
 * List all sessions
 */
export function listSessions(limit: number): void {
  const store = new SessionStore();
  const sessions = store.listSessions(limit);

  if (sessions.length === 0) {
    clack.log.info('No sessions found');
    return;
  }

  console.log(chalk.bold('\nSessions:\n'));

  sessions.forEach((session, i) => {
    const statusColor =
      session.status === 'completed'
        ? chalk.green
        : session.status === 'failed'
          ? chalk.red
          : session.status === 'active'
            ? chalk.yellow
            : chalk.gray;

    const date = session.createdAt.toLocaleDateString();
    const time = session.createdAt.toLocaleTimeString();

    console.log(`${i + 1}. ${chalk.cyan(session.id)}`);
    console.log(`   ${chalk.bold(session.ticketTitle)}`);
    console.log(`   Status: ${statusColor(session.status)}`);
    console.log(`   Created: ${chalk.dim(`${date} ${time}`)}`);
    console.log(`   Tokens: ${chalk.yellow(CostCalculator.formatTokens(session.totalTokensUsed))}`);
    console.log(`   Cost: ${chalk.green(CostCalculator.formatCost(session.totalCost))}`);
    console.log('');
  });

  store.close();
}
