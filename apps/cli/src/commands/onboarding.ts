import * as clack from '@clack/prompts';
import chalk from 'chalk';
import { saveConfig, hasConfig } from '../utils/config.js';

/**
 * Run onboarding flow for first-time users
 */
export async function runOnboarding(): Promise<boolean> {
  console.clear();

  clack.intro(chalk.bgCyan.black(' Welcome to goudClaude! '));

  console.log(chalk.dim('\ngoudClaude is an orchestrator agent that manages complex tickets'));
  console.log(chalk.dim('by coordinating multiple Claude Code instances.\n'));

  // Explain what's needed
  const shouldContinue = await clack.confirm({
    message: 'Would you like to set up goudClaude now?',
  });

  if (clack.isCancel(shouldContinue) || !shouldContinue) {
    clack.cancel('Setup cancelled. Run "goudclaude setup" when ready.');
    return false;
  }

  // Get API key
  console.log(chalk.cyan('\nStep 1: API Key'));
  console.log(chalk.dim('You need an Anthropic API key to use goudClaude.'));
  console.log(chalk.dim('Get one at: ') + chalk.underline('https://console.anthropic.com/'));

  const apiKey = await clack.text({
    message: 'Enter your Anthropic API key:',
    placeholder: 'sk-ant-...',
    validate: (value) => {
      if (!value) return 'API key is required';
      if (!value.startsWith('sk-ant-')) {
        return 'API key should start with "sk-ant-"';
      }
      return undefined;
    },
  });

  if (clack.isCancel(apiKey)) {
    clack.cancel('Setup cancelled');
    return false;
  }

  // Optional: working directory
  console.log(chalk.cyan('\nStep 2: Configuration (Optional)'));

  const configureAdvanced = await clack.confirm({
    message: 'Configure advanced settings?',
    initialValue: false,
  });

  let maxParallelAgents = 3;

  if (!clack.isCancel(configureAdvanced) && configureAdvanced) {
    const parallelAgentsInput = await clack.text({
      message: 'Maximum parallel agents:',
      placeholder: '3',
      initialValue: '3',
      validate: (value) => {
        const num = parseInt(value);
        if (isNaN(num) || num < 1 || num > 10) {
          return 'Please enter a number between 1 and 10';
        }
        return undefined;
      },
    });

    if (!clack.isCancel(parallelAgentsInput)) {
      maxParallelAgents = parseInt(parallelAgentsInput as string);
    }
  }

  // Save configuration
  const spinner = clack.spinner();
  spinner.start('Saving configuration...');

  try {
    saveConfig({
      apiKey: apiKey as string,
      maxParallelAgents,
    });

    spinner.stop('Configuration saved!');

    console.log(chalk.green('\nSetup complete'));
    console.log(
      chalk.dim('\nYour configuration is saved in: ') + chalk.cyan('~/.goudclaude/config.json')
    );
    console.log(chalk.dim('\nYou can now run:'));
    console.log(chalk.cyan('  goudclaude start') + chalk.dim(' - Start a new session'));
    console.log(chalk.cyan('  goudclaude list') + chalk.dim('  - List all sessions'));
    console.log(chalk.cyan('  goudclaude config') + chalk.dim(' - Update your configuration'));

    clack.outro(chalk.green('Ready to orchestrate'));

    return true;
  } catch (error) {
    spinner.stop('Error saving configuration');
    clack.log.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
    return false;
  }
}

/**
 * Run setup/config update flow
 */
export async function runSetup(): Promise<void> {
  const alreadyConfigured = hasConfig();

  if (alreadyConfigured) {
    console.clear();
    clack.intro(chalk.bgCyan.black(' goudClaude Configuration '));

    const action = await clack.select({
      message: 'What would you like to do?',
      options: [
        { value: 'update', label: 'Update API key' },
        { value: 'reset', label: 'Reset all settings' },
        { value: 'cancel', label: 'Cancel' },
      ],
    });

    if (clack.isCancel(action) || action === 'cancel') {
      clack.cancel('Configuration unchanged');
      return;
    }

    if (action === 'reset') {
      const confirm = await clack.confirm({
        message: 'Are you sure you want to reset all settings?',
      });

      if (clack.isCancel(confirm) || !confirm) {
        clack.cancel('Configuration unchanged');
        return;
      }

      // Delete and re-run onboarding
      const { deleteConfig } = await import('../utils/config.js');
      deleteConfig();
      await runOnboarding();
      return;
    }

    if (action === 'update') {
      const apiKey = await clack.text({
        message: 'Enter your new Anthropic API key:',
        placeholder: 'sk-ant-...',
        validate: (value) => {
          if (!value) return 'API key is required';
          if (!value.startsWith('sk-ant-')) {
            return 'API key should start with "sk-ant-"';
          }
          return undefined;
        },
      });

      if (clack.isCancel(apiKey)) {
        clack.cancel('Configuration unchanged');
        return;
      }

      const { updateConfig } = await import('../utils/config.js');
      updateConfig({ apiKey: apiKey as string });

      clack.outro(chalk.green('API key updated'));
    }
  } else {
    await runOnboarding();
  }
}
