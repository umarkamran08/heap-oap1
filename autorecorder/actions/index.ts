/**
 * Page id -> action. Pages not listed run the standard prompt-and-reply take.
 * OpenAI Agents (Python) + React. Finding pages end with doc evidence + Notepad (AUTORECORDER.md §2).
 */
import { type ActionContext, type PageActionHandler, type PageRecordConfig } from '../core/types';
import { runStandardAction } from '../core/actions';
import { type Page } from 'playwright';

import { waitForPageReady } from '../core/page-ready';
import {
  runA2uiDynamicFindingAction,
  runA2uiFixedFindingAction,
  runAgentTriggerAction,
  runChatControlsAction,
  runDocumentStreamAction,
  runGenuiAction,
  runKeyboardSendAction,
  runOpenGenUiAction,
  runPromptOrError,
  runStateActionsAction,
  runThreadsDrawerAction,
  runVoiceMicAction,
  SCRIPTED,
} from './openai-agents.actions';
import { ACTIONS_INTERACT } from './interact.actions';
import { runWebmcpDevtoolsAction } from './webmcp-devtools';

/** Keys are page ids from `config/pages.config.ts`. Doctor flags any orphans. */
export const ACTION_MAP: Record<string, PageActionHandler> = {
  voice: runVoiceMicAction, // spoken through the fake mic (fakeMicWav)
  'components-state-actions': runStateActionsAction, // ✅ since 2026-12-22: clicks "Add to cart" and checks the cart
  // ❌ finding pages (level 1 full clips)
  components: runGenuiAction, // ✅: surface renders (2/2 CI takes 2026-11-20)
  a2ui: runA2uiDynamicFindingAction, // #4
  'a2ui-dynamic': runA2uiDynamicFindingAction, // #5
  'a2ui-fixed': runA2uiFixedFindingAction, // #30
  // ✅ since 2026-11-20 (minor notes only)
  hashbrown: runKeyboardSendAction,
  // ✅ pages with a page-specific take
  'chat-controls': runChatControlsAction, // opens and closes the sidebar, then thumbs up on a reply
  'prebuilt-components-copilot-threads-drawer': runThreadsDrawerAction,
  // Slots: the recorder's send-button click never submitted on the slot-marked composer (CI probes
  // 2026-11-29, 3 runs incl. committed lockfiles, "composer still holds the text"); type + Enter.
  slots: runKeyboardSendAction,
  'json-render': runKeyboardSendAction,
  'components-catalogs': runKeyboardSendAction,
  'components-theming': runKeyboardSendAction,
  'components-standard-catalog': runKeyboardSendAction,
  'components-from-a2ui': runKeyboardSendAction,
  'components-markdown-mode': runKeyboardSendAction,
  'components-transports': runKeyboardSendAction,
  'open-generative-ui': runOpenGenUiAction,
  'programmatic-control': runAgentTriggerAction,
  'state-streaming': runDocumentStreamAction,
  'state-rendering': runDocumentStreamAction,
  webmcp: runWebmcpDevtoolsAction, // Chrome DevTools' WebMCP pane lists and runs searchOrders; no chat message
  'mcp-apps': runPromptOrError,
  'tool-based': runPromptOrError,
  // Scripted takes (agent-config selects, multimodal attach) override the entries above.
  ...SCRIPTED,
  // Pages used after the first reply: close/reopen, older thread, change and ask again, click the card or component.
  ...ACTIONS_INTERACT,
};

export async function executePageAction(
  page: Page,
  config: PageRecordConfig,
  rootPath: string,
  ctx: ActionContext,
): Promise<void> {
  if (!config.docOnly) await waitForPageReady(page, { label: config.id });

  const handler = ACTION_MAP[config.id] ?? runStandardAction;
  await handler(page, config, rootPath, ctx);
}
