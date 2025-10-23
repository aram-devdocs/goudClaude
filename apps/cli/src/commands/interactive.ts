import * as clack from '@clack/prompts';
import chalk from 'chalk';
import { nanoid } from 'nanoid';
import type { Ticket } from '@goudclaude/types';
import { Orchestrator } from '@goudclaude/core';
import { SessionStore } from '@goudclaude/session';
import { TelemetryTracker, CostCalculator } from '@goudclaude/telemetry';
import { displayProgress } from '../ui/progress.js';
import { getApiKey, loadConfig } from '../utils/config.js';

/**
 * Run interactive CLI session
 */
export async function runInteractive(): Promise<void> {
  console.clear();

  clack.intro(chalk.bgCyan.black(' goudClaude '));

  // Get API key from config
  const apiKey = getApiKey();
  if (!apiKey) {
    clack.outro(chalk.red('Error: API key not found. Run "goudclaude setup" first.'));
    process.exit(1);
  }

  // Load config for other settings
  const config = loadConfig();

  // Get ticket details from user
  const ticketTitle = await clack.text({
    message: 'What is the ticket title?',
    placeholder: 'Add user authentication feature',
    validate: (value) => {
      if (!value) return 'Title is required';
      return undefined;
    },
  });

  if (clack.isCancel(ticketTitle)) {
    clack.cancel('Operation cancelled');
    process.exit(0);
  }

  const ticketDescription = await clack.text({
    message: 'Paste the ticket description:',
    placeholder: 'Implement OAuth2 authentication with Google and GitHub providers...',
    validate: (value) => {
      if (!value) return 'Description is required';
      return undefined;
    },
  });

  if (clack.isCancel(ticketDescription)) {
    clack.cancel('Operation cancelled');
    process.exit(0);
  }

  const acceptanceCriteriaInput = await clack.text({
    message: 'Acceptance criteria (optional, comma-separated):',
    placeholder: 'Users can log in with Google, GitHub OAuth works, Tests pass',
  });

  if (clack.isCancel(acceptanceCriteriaInput)) {
    clack.cancel('Operation cancelled');
    process.exit(0);
  }

  const acceptanceCriteria = acceptanceCriteriaInput
    ? (acceptanceCriteriaInput as string).split(',').map((s) => s.trim())
    : undefined;

  // Create ticket
  const ticket: Ticket = {
    id: nanoid(),
    title: ticketTitle as string,
    description: ticketDescription as string,
    acceptanceCriteria,
    createdAt: new Date(),
  };

  // Confirm before starting
  const shouldContinue = await clack.confirm({
    message: 'Start orchestrating agents to complete this ticket?',
  });

  if (clack.isCancel(shouldContinue) || !shouldContinue) {
    clack.cancel('Operation cancelled');
    process.exit(0);
  }

  const spinner = clack.spinner();
  spinner.start('Initializing orchestrator...');

  try {
    // Initialize services
    const orchestrator = new Orchestrator({
      apiKey,
      workingDirectory: config?.workingDirectory || process.cwd(),
      maxParallelAgents: config?.maxParallelAgents || 3,
      verbose: true,
    });

    const sessionStore = new SessionStore();
    const session = await orchestrator.startSession(ticket);
    const telemetry = new TelemetryTracker(session.id);

    spinner.stop('Orchestrator initialized');

    // Set up event listeners
    orchestrator.on((event) => {
      telemetry.recordEvent(event.type as any, event.data as any);

      // Display progress updates
      displayProgress(event, orchestrator.getProgress());
    });

    // Decompose ticket into tasks
    spinner.start('Analyzing ticket and creating task plan...');
    const tasks = await orchestrator.decomposeTicket(ticket);
    spinner.stop(`Created ${tasks.length} tasks`);

    // Show task plan
    console.log(chalk.bold('\nTask Plan:'));
    tasks.forEach((task, i) => {
      const prefix =
        task.type === 'plan'
          ? '[PLAN]'
          : task.type === 'implement'
            ? '[IMPL]'
            : task.type === 'test'
              ? '[TEST]'
              : task.type === 'review'
                ? '[REVW]'
                : '[DBUG]';
      console.log(
        `  ${i + 1}. ${prefix} ${chalk.cyan(task.title)} ${chalk.dim(`(${task.priority})`)}`
      );
      console.log(`     ${chalk.gray(task.description)}`);
    });

    const confirmExecution = await clack.confirm({
      message: '\nProceed with task execution?',
    });

    if (clack.isCancel(confirmExecution) || !confirmExecution) {
      clack.cancel('Operation cancelled');
      sessionStore.saveSession(session);
      process.exit(0);
    }

    // Execute tasks
    spinner.start('Executing tasks with specialized agents...');
    await orchestrator.executeTasks();
    spinner.stop('All tasks completed!');

    // Save session
    const finalSession = orchestrator.getSession();
    if (finalSession) {
      sessionStore.saveSession(finalSession);
    }

    // Show summary
    const summary = telemetry.getSessionSummary();
    console.log(chalk.bold('\nSession Summary:'));
    console.log(`  Session ID: ${chalk.cyan(session.id)}`);
    console.log(
      `  Total Tokens: ${chalk.yellow(CostCalculator.formatTokens(summary.totalTokenUsage?.total || 0))}`
    );
    console.log(`  Duration: ${chalk.yellow(Math.round((summary.totalDurationMs || 0) / 1000))}s`);
    console.log(`  API Calls: ${chalk.yellow(summary.apiCalls || 0)}`);

    clack.outro(chalk.green('Ticket completed successfully'));
  } catch (error) {
    spinner.stop('Error occurred');
    clack.log.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
    clack.outro(chalk.red('Failed to complete ticket'));
    process.exit(1);
  }
}
