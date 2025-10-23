#!/usr/bin/env node

import { Command } from 'commander';
import { hasConfig } from './utils/config.js';
import { runOnboarding, runSetup } from './commands/onboarding.js';
import { runInteractive } from './commands/interactive.js';
import { listSessions } from './commands/list.js';
import { resumeSession } from './commands/resume.js';

const program = new Command();

program
  .name('goudclaude')
  .description(
    'Orchestrator agent for Claude Code - manage complex tickets with multi-agent coordination'
  )
  .version('0.1.0');

program
  .command('start')
  .description('Start an interactive session with a new ticket')
  .action(async () => {
    // Check if configured
    if (!hasConfig()) {
      const configured = await runOnboarding();
      if (!configured) {
        process.exit(1);
      }
      console.log('\n'); // Add spacing before starting
    }
    await runInteractive();
  });

program.command('setup').description('Configure or update goudClaude settings').action(runSetup);

program
  .command('config')
  .description('Configure or update goudClaude settings (alias for setup)')
  .action(runSetup);

program
  .command('list')
  .description('List all sessions')
  .option('-l, --limit <number>', 'Limit number of results', '20')
  .action((options) => {
    listSessions(parseInt(options.limit));
  });

program
  .command('resume <sessionId>')
  .description('Resume a previous session')
  .action((sessionId: string) => {
    resumeSession(sessionId);
  });

program.parse();
