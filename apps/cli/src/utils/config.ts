import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

/**
 * Configuration stored in user's home directory
 */
export interface GoudClaudeConfig {
  apiKey: string;
  workingDirectory?: string;
  maxParallelAgents?: number;
}

/**
 * Get the config directory path
 */
function getConfigDir(): string {
  return join(homedir(), '.goudclaude');
}

/**
 * Get the config file path
 */
function getConfigPath(): string {
  return join(getConfigDir(), 'config.json');
}

/**
 * Ensure config directory exists
 */
function ensureConfigDir(): void {
  const configDir = getConfigDir();
  if (!existsSync(configDir)) {
    mkdirSync(configDir, { recursive: true });
  }
}

/**
 * Check if config exists
 */
export function hasConfig(): boolean {
  return existsSync(getConfigPath());
}

/**
 * Load configuration from disk
 */
export function loadConfig(): GoudClaudeConfig | null {
  try {
    const configPath = getConfigPath();
    if (!existsSync(configPath)) {
      return null;
    }

    const content = readFileSync(configPath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    console.error('Error loading config:', error);
    return null;
  }
}

/**
 * Save configuration to disk
 */
export function saveConfig(config: GoudClaudeConfig): void {
  try {
    ensureConfigDir();
    const configPath = getConfigPath();
    writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error saving config:', error);
    throw error;
  }
}

/**
 * Update specific config values
 */
export function updateConfig(updates: Partial<GoudClaudeConfig>): void {
  const existing = loadConfig() || {};
  saveConfig({ ...existing, ...updates } as GoudClaudeConfig);
}

/**
 * Get API key from config or environment
 */
export function getApiKey(): string | null {
  // First check environment variable (for CI/CD)
  const envKey = process.env.ANTHROPIC_API_KEY;
  if (envKey) {
    return envKey;
  }

  // Then check saved config
  const config = loadConfig();
  return config?.apiKey || null;
}

/**
 * Delete configuration
 */
export function deleteConfig(): void {
  const configPath = getConfigPath();
  if (existsSync(configPath)) {
    const fs = require('fs');
    fs.unlinkSync(configPath);
  }
}
