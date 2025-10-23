# goudClaude

A meta-orchestrator for Claude that manages complex development tickets through multi-agent coordination.

## Overview

goudClaude decomposes tickets into discrete tasks and delegates them to specialized Claude agents (architect, builder, tester, reviewer, debugger), managing context and coordinating execution in parallel.

## Architecture

**Monorepo Structure**

```
goudclaude/
├── apps/cli/              # Interactive CLI application
├── packages/
│   ├── types/             # Shared TypeScript types
│   ├── core/              # Orchestration engine
│   ├── session/           # SQLite persistence
│   └── telemetry/         # Cost tracking
```

**Agent Hierarchy**

- **Orchestrator** (Claude Opus 4): Coordinates all agents, manages task queue
- **Workers** (Claude Sonnet 4.5): Specialized agents for specific tasks

## Prerequisites

- Node.js >= 20
- pnpm >= 9
- Anthropic API key

## Installation

```bash
# Clone and install
git clone <repo-url> goudclaude
cd goudclaude
pnpm install

# Build all packages
pnpm build

# First-time setup
cd apps/cli
pnpm start setup
```

The setup wizard will prompt for your Anthropic API key and save it to `~/.goudclaude/config.json`.

## Usage

### Start a Session

```bash
cd apps/cli
pnpm start start
```

Follow the prompts to:

1. Enter ticket title and description
2. Add acceptance criteria (optional)
3. Review the generated task plan
4. Execute tasks with specialized agents

### List Sessions

```bash
pnpm start list
```

### Update Configuration

```bash
pnpm start config
```

## Development

### Build

```bash
pnpm build      # Build all packages
pnpm dev        # Watch mode
```

### Code Quality

```bash
pnpm lint       # Run ESLint
pnpm format     # Format with Prettier
pnpm type-check # TypeScript type checking
pnpm validate   # Run all checks
```

### Git Hooks

- **Pre-commit**: Auto-formats and lints staged files
- **Pre-push**: Runs type-check, lint, format-check, and build

## Technology Stack

- **TypeScript**: Type-safe development
- **Turbo**: Monorepo build system
- **Anthropic SDK**: Claude API integration
- **SQLite**: Session persistence
- **Clack**: Interactive CLI prompts

## Configuration

Configuration is stored in `~/.goudclaude/config.json`:

```json
{
  "apiKey": "sk-ant-...",
  "maxParallelAgents": 3
}
```

Environment variable override for CI/CD:

```bash
ANTHROPIC_API_KEY=sk-ant-... pnpm start start
```

## License

MIT
