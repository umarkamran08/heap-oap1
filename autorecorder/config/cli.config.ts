/**
 * CLI recordings: none yet for OpenAI Agents + React.
 *
 * The Quickstart's `npx copilotkit@latest init --framework openai-agents-python` is a valid command since the
 * CLI lists the framework (id `openai-agents-py`, `openai-agents-python` is an accepted alias). Checked
 * 2026-12-21 on CLI 5.1.0: the name is accepted, then init asks for a CopilotKit sign-in and an Intelligence
 * project. Not run past that point, so the scaffold itself is untested here. CLI 4.34.0 did not list it.
 * To film it: `npx copilotkit@latest login` once, then write the flow (2-shared/qa-kit/recorder/PORT-CLI.md).
 * The exports stay because cli-capture.ts, cli-render.ts and core/doctor.ts import them.
 */
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type DistributionConfig } from '../core/cli/distribute';
import { defineCliFlows, defineCliVideos } from '../core/cli/flow';

/** Unused: no flow here scaffolds an app to copy. */
export const CLI_DISTRIBUTION: DistributionConfig = {
  source: join(tmpdir(), 'oap-cli-unused'),
  targets: [],
  exclude: ['node_modules', '.next', '.git', '.turbo'],
  envFiles: [],
};

export const CLI_FLOWS = defineCliFlows([]);

export const REMEDIATED_FLOWS = new Set<string>([]);

export const PROVES_BROKEN = new Set<string>([]);

export const CLI_VIDEOS = defineCliVideos([]);
