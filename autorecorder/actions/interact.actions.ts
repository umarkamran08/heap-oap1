/**
 * ✅ pages whose promise only shows when the page is used after the first reply (owner 2026-12-23):
 * close and reopen the chat, open an older thread, change a value and ask again, click the card, use the
 * generated component. Every chat message costs an API call: UI clicks where they are enough, no re-sends.
 */
import { type Locator, type Page } from 'playwright';
import { runStandardAction, sendPrompt } from '../core/actions';
import { glideClick, glideTo, visibleWithin, waitForText } from '../core/glide-click';
import { sleep } from '../core/overlays/cursor';
import { ensureOverlays } from '../core/overlays/taskbar';
import { typedPrompt } from '../core/prompt-style';
import { runEnded, waitForUiOrRunEnd } from '../core/run-watch';
import { checkpoint, logAction, mark, probeText } from '../core/timeline';
import { type ActionContext, type PageActionHandler } from '../core/types';
import { moveInspectorOff, runKeyboardSendAction, sendAndAwaitRun } from './openai-agents.actions';

const ASSISTANT = '[data-testid="copilot-assistant-message"]';
const USER = '[data-testid="copilot-user-message"]';
const lastWithText = (page: Page, selector: string) => page.locator(selector).filter({ hasText: /\S/ }).last();

/** Sidebar / popup: one reply, close the chat, reopen it with the launcher; the conversation is still there. */
const closeAndReopen = (kind: 'sidebar' | 'popup'): PageActionHandler => async (page, config, root, ctx) => {
  await runStandardAction(page, { ...config, waitAfterPromptMs: 2000 }, root, ctx);
  const launcher = page.locator('[data-testid="copilot-chat-toggle"]').first();
  // The open sidebar covers its launcher, so it is closed with the x in its header.
  const closer = kind === 'sidebar' ? page.locator('[data-testid="copilot-close-button"]').first() : launcher;
  const isState = (state: 'open' | 'closed') =>
    page.locator(`[data-testid="copilot-chat-toggle"][data-state="${state}"]`).first()
      .waitFor({ state: 'attached', timeout: 10000 }).then(() => true).catch(() => false);

  if (kind === 'sidebar') await moveInspectorOff(page, closer, ctx);
  mark('click', `close the ${kind}`);
  await glideClick(page, closer);
  const closed = await isState('closed');
  void checkpoint('close', `the ${kind} closes`, async () => closed);
  if (!closed) {
    ctx.fail(`The ${kind} did not close.`);
    return;
  }
  await sleep(2500);
  mark('click', `reopen the ${kind}`);
  await glideClick(page, launcher);
  const back = (await isState('open')) && (await visibleWithin(lastWithText(page, ASSISTANT), 10000));
  void checkpoint('reopen', `the launcher reopens the ${kind} with the conversation`, async () => back);
  if (!back) ctx.fail(`The launcher did not reopen the ${kind} with its conversation.`);
  await sleep(3500);
};

/** Headless UI (complete example), the page's own check: the weather card and the reply render in the page's own bubble. */
const headlessToolCard: PageActionHandler = async (page, config, root, ctx) => {
  await runKeyboardSendAction(page, config, root, ctx);
  const bubble = '[data-testid="headless-message-assistant"]';
  const card = page.locator(`${bubble} [data-testid="headless-weather-card"]`).last();
  // While loading, or when the result has no data, the card shows a dash instead of the temperature.
  const hasData = (text: string) => /tokyo/i.test(text) && /\d\s*°F/.test(text);
  const shown = await visibleWithin(card, 15000);
  const filled = shown && hasData(await waitForText(card, hasData, 15000));
  void checkpoint('tool-card', 'the weather card inside the assistant bubble shows Tokyo and a temperature', () => probeText(card), { ok: () => filled });
  if (!shown) ctx.warn('No weather card is on screen inside the assistant bubble.');
  else if (!filled) ctx.warn('The weather card is on screen, but without Tokyo and a temperature.');
  if (shown) await glideTo(page, card, 4000);

  // The text bubble itself (its class in message-assistant.tsx), so a card's own text never counts as the reply.
  const reply = page.locator(`${bubble} div.rounded-tl-sm`).filter({ hasText: /\S/ }).last();
  const replied = await visibleWithin(reply, 15000);
  void checkpoint('bubble-reply', "the agent's text reply shows in the page's own bubble", () => probeText(reply), { ok: () => replied });
  if (!replied) {
    ctx.warn("No text reply from the agent is on screen in the page's own bubble.");
    return;
  }
  await glideTo(page, reply, 4000);
};

/** Headless Threads: chat once, then click an older thread in the list; the chat loads that conversation. */
const openOlderThread: PageActionHandler = async (page, config, root, ctx) => {
  await runKeyboardSendAction(page, config, root, ctx);
  const rows = page.locator('div:has(> button:text-is("Rename")) > button:first-child');
  const listed = await visibleWithin(rows.first(), 30000);
  void checkpoint('thread', 'the useThreads list shows the saved threads', async () => `${await rows.count()} row(s)`, { ok: () => listed });
  if (!listed) {
    ctx.fail('The chat replied, but the useThreads sidebar lists no threads.');
    return;
  }
  await sleep(3000); // the new thread's row and its name fill in
  // Earlier takes all asked to "say hi", so a loaded one is told apart from the conversation just sent.
  const hi = rows.filter({ hasText: /say hi/i });
  const older = (await hi.count()) > 0 ? hi.first() : rows.nth(1);
  if ((await older.count()) === 0) {
    ctx.warn('Only the new thread is listed: there was no older conversation to open.');
    return;
  }
  mark('click', 'open an older thread');
  await glideClick(page, older);
  const loaded = await page
    .waitForFunction(
      ({ user, bot, sent }) => {
        const mine = Array.from(document.querySelectorAll(user)).map((e) => (e.textContent ?? '').trim().toLowerCase());
        const replies = Array.from(document.querySelectorAll(bot)).filter((e) => (e.textContent ?? '').trim());
        return mine.length > 0 && replies.length > 0 && !mine.some((t) => t.includes(sent));
      },
      { user: USER, bot: ASSISTANT, sent: config.prompt.toLowerCase() },
      { timeout: 20000, polling: 500 },
    )
    .then(() => true).catch(() => false);
  void checkpoint('replay', 'the chat shows the older conversation', () => probeText(lastWithText(page, USER)), { ok: () => loaded });
  if (!loaded) ctx.warn('Clicking an older thread did not show a different conversation in the chat.');
  await sleep(1000);
  await glideTo(page, lastWithText(page, ASSISTANT), 4000);
};

/** Surfaces: the agent swaps the page's row, then "show the featured products again" brings the app's own row back. */
const swapAndRestore: PageActionHandler = async (page, config, root, ctx) => {
  await runKeyboardSendAction(page, config, root, ctx);
  const own = page.getByText(/Classic Tee/).first();
  const swapped = (await visibleWithin(page.getByText(/AeroRun/i).first(), 15000)) && !(await own.isVisible().catch(() => false));
  void checkpoint('swap', 'the generated products replace the page\'s own row', async () => swapped);
  if (!swapped) {
    ctx.fail('The featured products row was not replaced by the generated products.');
    return;
  }
  await sleep(1500);
  await sendAndAwaitRun(page, typedPrompt('Show the featured products again.', config), 90000);
  const restored = await visibleWithin(own, 10000);
  void checkpoint('restore', 'the page\'s own row is back (Classic Tee)', () => probeText(own), { ok: () => restored });
  if (!restored) ctx.warn('The page\'s own row did not come back after asking for the featured products again.');
  else await glideTo(page, own, 1500);
  await sleep(3000);
};

/** Shared State, both ways: the agent's note shows in the app, then a preference clicked in the app reaches the agent. */
const sharedStateBothWays: PageActionHandler = async (page, config, root, ctx) => {
  const sentAt = Date.now();
  await runStandardAction(page, { ...config, waitAfterPromptMs: 1000 }, root, ctx);
  const note = page.locator('[data-testid="note-item"]').first();
  const noted = await visibleWithin(note, 30000);
  void checkpoint('note', 'the note the agent saved shows in the app', () => probeText(note), { ok: () => noted });
  if (!noted) {
    ctx.fail('The agent replied, but its note never showed in the app.');
    return;
  }
  await runEnded(page, sentAt, 30000); // a run still going could overwrite the click below with its own state
  await glideTo(page, note, 2000);
  mark('click', 'Cooking');
  await glideClick(page, page.getByRole('button', { name: 'Cooking', exact: true }).first());
  const stored = await waitForText(page.locator('[data-testid="pref-state-json"]'), (t) => t.includes('Cooking'), 5000);
  void checkpoint('preference', 'the clicked interest is in the shared state', async () => stored, { ok: () => stored.includes('Cooking') });
  await sleep(1500);
  await runStandardAction(page, { ...config, waitAfterPromptMs: 1000, prompt: typedPrompt('Which interest did I pick in the app?', config) }, root, ctx);
  await expectReply(page, /cooking/i, 'the agent names the interest picked in the app (Cooking)', ctx);
};

/** Agent read-only context, the page's "Try it": ask the name, change it in the app, ask again. */
const renameAndAskAgain: PageActionHandler = async (page, config, root, ctx) => {
  await runStandardAction(page, { ...config, waitAfterPromptMs: 1000 }, root, ctx);
  await expectReply(page, /atai/i, 'the agent answers with the name in the app (Atai)', ctx);
  const name = page.locator('#ctx-name-input');
  mark('click', 'change the name');
  await glideClick(page, name);
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Maria', { delay: 110 });
  logAction('type', '#ctx-name-input', 'ok', { text: 'Maria' });
  await sleep(1500);
  await runStandardAction(page, { ...config, waitAfterPromptMs: 1000 }, root, ctx);
  await expectReply(page, /maria/i, 'the answer follows the change (Maria)', ctx);
};

/** The last reply must match; a miss is a warning, never a pass. */
async function expectReply(page: Page, want: RegExp, expect: string, ctx: ActionContext): Promise<void> {
  const reply = lastWithText(page, ASSISTANT);
  const text = await waitForText(reply, (t) => want.test(t), 15000);
  const ok = want.test(text);
  void checkpoint('answer', expect, async () => text, { ok: () => ok });
  if (!ok) ctx.warn(`Not seen: ${expect}. Last reply: ${JSON.stringify(text.slice(0, 120))}`);
  await glideTo(page, reply, 3000);
}

/** Human in the loop: click the card's button, then the agent carries on with that decision. */
const decideOnCard = (selector: string, want: RegExp, expect: string): PageActionHandler => async (page, config, _root, ctx) => {
  const sentAt = Date.now();
  await sendPrompt(page, config.prompt, { timeoutMs: 15000 });
  const btn = page.locator(selector).first();
  const { ui } = await waitForUiOrRunEnd(page, btn, { timeoutMs: 90000, sinceT: sentAt });
  void checkpoint('card', 'the card with its buttons renders', async () => Boolean(ui));
  if (!ui) {
    ctx.fail(`No card to click rendered (${selector}).`);
    return;
  }
  await sleep(2500);
  const messages = page.locator(ASSISTANT);
  const before = await messages.count();
  mark('click', (await probeText(btn)) ?? selector);
  const clickedAt = Date.now();
  await glideClick(page, btn);
  await runEnded(page, clickedAt, 90000);
  let text = '';
  for (const until = Date.now() + 15000; Date.now() < until && !text; await sleep(500)) {
    text = (await messages.allInnerTexts().catch(() => [] as string[])).slice(before).map((t) => t.trim()).filter(Boolean).pop() ?? '';
  }
  mark('result');
  void checkpoint('reply', expect, async () => text || null, { ok: () => want.test(text) });
  if (!text) ctx.fail('The agent never replied after the click on the card.');
  else if (!want.test(text)) ctx.warn(`Not seen: ${expect}. Reply: ${JSON.stringify(text.slice(0, 160))}`);
  await glideTo(page, lastWithText(page, ASSISTANT), 4000);
};

// ---------------------------------------------------------------------------------------------
// Standard catalog: ask for the component, then use it.
// ---------------------------------------------------------------------------------------------
type UseIt = (page: Page, el: Locator, ctx: ActionContext) => Promise<void>;

const useComponent = (selector: string, use: UseIt): PageActionHandler => async (page, config, root, ctx) => {
  await runStandardAction(page, { ...config, waitAfterPromptMs: 1500 }, root, ctx);
  const el = page.locator(selector).last();
  const shown = await visibleWithin(el, 15000);
  void checkpoint('component', `the component is drawn: ${selector}`, async () => shown);
  if (!shown) {
    ctx.fail(`The component never rendered (${selector}).`);
    return;
  }
  await use(page, el, ctx);
};

/**
 * Click something that opens a new tab. The video records one tab only, so once the click really opened the
 * URL, the recorded tab goes to that same URL to show what the reader lands on.
 */
const opensNewTab = (host: string): UseIt => async (page, el, ctx) => {
  await glideTo(page, el, 1200);
  const opening = page.context().waitForEvent('page', { timeout: 10000 }).catch(() => null);
  mark('click', `opens ${host}`);
  await glideClick(page, el);
  const tab = await opening;
  await tab?.waitForURL((u) => u.protocol.startsWith('http'), { waitUntil: 'commit', timeout: 15000 }).catch(() => {});
  const url = tab?.url() ?? '';
  const ok = url.includes(host);
  void checkpoint('new-tab', `the click opens ${host} in a new tab`, async () => url || null, { ok: () => ok });
  if (tab) {
    const video = tab.video();
    await tab.close().catch(() => {});
    await video?.delete().catch(() => {}); // the second tab's own recording is not a clip
  }
  if (!ok) {
    ctx.warn(`The click did not open ${host} in a new tab (${url || 'no tab opened'}).`);
    return;
  }
  await sleep(800);
  // The site's own errors are not the app's: the take's collectors stop here (as in showDocEvidence).
  page.removeAllListeners('pageerror');
  page.removeAllListeners('console');
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => ctx.warn(`${url} did not load.`));
  await ensureOverlays(page, 'chrome').catch(() => {});
  await sleep(4000);
};

const showTooltip: UseIt = async (page, el, ctx) => {
  mark('click', 'point at the badge');
  await glideTo(page, el, 800);
  const tip = page.locator('[role="tooltip"]').filter({ hasText: /experimental/i }).last();
  const shown = await visibleWithin(tip, 5000);
  void checkpoint('tooltip', 'pointing at the trigger shows the content', () => probeText(tip), { ok: () => shown });
  if (!shown) ctx.fail('Pointing at the badge did not show the tooltip.');
  await sleep(4000);
};

/** `copy` button: the click copies the text (check icon), then it is pasted into the composer, not sent. */
const copyAndPaste: UseIt = async (page, el, ctx) => {
  // A real Chrome tab may write the clipboard on a click; the automated one has to be told so.
  await page.context().grantPermissions(['clipboard-write'], { origin: new URL(page.url()).origin }).catch(() => {});
  await glideTo(page, el, 1000);
  mark('click', 'the button');
  await glideClick(page, el);
  const copied = await page.locator('button[data-a2ui-copied]').first()
    .waitFor({ state: 'attached', timeout: 3000 }).then(() => true).catch(() => false);
  void checkpoint('copied', 'the click copies the text (check icon)', async () => copied);
  await sleep(1500);
  const input = page.locator('textarea:visible').first();
  await glideClick(page, input);
  await page.keyboard.press('Control+V');
  await sleep(500);
  const pasted = await input.inputValue().catch(() => '');
  void checkpoint('pasted', 'the copied text pastes into the message box', async () => pasted || null, { ok: () => /save10/i.test(pasted) });
  if (!copied || !/save10/i.test(pasted)) ctx.warn(`The button did not copy its text (check icon: ${copied}, pasted: ${JSON.stringify(pasted)}).`);
  await sleep(3500);
};

const typeInto = async (page: Page, el: Locator, text: string): Promise<string> => {
  mark('click', 'type into the field');
  await glideClick(page, el);
  await page.keyboard.type(text, { delay: 95 });
  logAction('type', 'generated field', 'ok', { text });
  await sleep(1500);
  return el.inputValue().catch(() => '');
};

const typeAndKeep: UseIt = async (page, el, ctx) => {
  const value = await typeInto(page, el, 'Maria Lopez');
  void checkpoint('typed', 'the field keeps what was typed', async () => value || null, { ok: () => value === 'Maria Lopez' });
  if (value !== 'Maria Lopez') ctx.fail(`The TextField did not keep the typed text (holds ${JSON.stringify(value)}).`);
  await sleep(3500);
};

/** Fill in the form and submit it: onSubmit goes to the agent as a visible message, and the agent answers. */
const fillAndSubmit: UseIt = async (page, el, ctx) => {
  const value = await typeInto(page, el, 'alex@example.com');
  void checkpoint('typed', 'the field keeps what was typed', async () => value || null, { ok: () => value === 'alex@example.com' });
  const users = page.locator(USER);
  const before = await users.count();
  const replies = await page.locator(ASSISTANT).count();
  const at = Date.now();
  mark('click', 'submit the form');
  await glideClick(page, page.locator('form button[type="submit"][data-a2ui-input]').last());
  const sent = await visibleWithin(users.nth(before), 10000);
  void checkpoint('submit', 'submitting sends the form\'s event as a message', () => probeText(users.last()), { ok: () => sent });
  if (!sent) {
    ctx.warn('Submitting the form sent nothing visible to the agent.');
    await sleep(3000);
    return;
  }
  await runEnded(page, at, 60000);
  const answer = page.locator(ASSISTANT).nth(replies);
  const answered = await visibleWithin(answer, 10000);
  void checkpoint('submit-reply', 'the agent answers the submit', () => probeText(lastWithText(page, ASSISTANT)), { ok: () => answered });
  if (!answered) ctx.warn('The form was submitted, but no answer from the agent showed.');
  await sleep(4000);
};

/**
 * Theming: one message draws the card in light mode, then the system colour scheme goes dark. The page's
 * script (the doc's own, "Dark mode") puts the `dark` class on <html>, so nothing reloads or is sent again.
 */
const cardInDarkMode: PageActionHandler = async (page, config, root, ctx) => {
  await runKeyboardSendAction(page, config, root, ctx);
  const surface = page.locator('[data-generative-ui-surface], .a2ui-surface').last();
  const button = surface.locator('button').last();
  const shown = await visibleWithin(button, 15000);
  void checkpoint('card', 'the themed card with its button is drawn', () => probeText(surface), { ok: () => shown });
  if (!shown) {
    ctx.fail('The themed card with a button never rendered.');
    return;
  }
  await glideTo(page, surface, 2500);
  const look = () => surface.evaluate((el) => {
    const buttons = Array.from(el.querySelectorAll('button'));
    const last = buttons[buttons.length - 1];
    const rest = [el, ...Array.from(el.querySelectorAll('*'))].filter((e) => e.tagName !== 'STYLE' && !e.closest('button'));
    const words = rest.find((e) => Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent?.trim()));
    return {
      text: words ? getComputedStyle(words).color : '',
      button: last ? getComputedStyle(last).backgroundColor : '',
      panel: getComputedStyle(el.querySelector('[data-a2ui-std]') ?? el).getPropertyValue('--a2ui-color-panel').trim(),
      backgrounds: rest.map((e) => getComputedStyle(e).backgroundColor).filter((c) => c !== 'rgba(0, 0, 0, 0)'),
    };
  }).catch(() => ({ text: '', button: '', panel: '', backgrounds: [] as string[] }));
  const light = await look();
  mark('click', 'switch the system to dark mode');
  await page.emulateMedia({ colorScheme: 'dark' });
  logAction('select', 'system colour scheme', 'ok', { value: 'dark' });
  await sleep(1500); // colour transitions end
  const dark = await look();
  // #1f2937 / #111827: the page's own `dark` values for the panel and the surface.
  const ok = !!dark.text && dark.text !== light.text && dark.panel === '#1f2937' && light.panel !== '#1f2937';
  mark('result');
  void checkpoint('dark', 'the same card switches to its dark look', async () => `text ${light.text} -> ${dark.text}, button ${light.button} -> ${dark.button}, panel variable ${light.panel || 'unset'} -> ${dark.panel}`, { ok: () => ok });
  if (!ok) ctx.fail(`The card did not switch to dark mode (text ${light.text} -> ${dark.text}, panel variable ${dark.panel || 'unset'}).`);
  // A Card without a background of its own paints neither variable, so the theme's dark colours can stay unseen.
  else if (!dark.backgrounds.some((c) => c === 'rgb(31, 41, 55)' || c === 'rgb(17, 24, 39)')) {
    ctx.warn("The card is dark, but nothing in it paints the theme's own dark panel or surface colour.");
  }
  await sleep(4500);
};

export const ACTIONS_INTERACT: Record<string, PageActionHandler> = {
  'prebuilt-sidebar': closeAndReopen('sidebar'),
  'prebuilt-popup': closeAndReopen('popup'),
  'headless-ui': headlessToolCard,
  'headless-threads': openOlderThread,
  'components-surfaces': swapAndRestore,
  'components-theming': cardInDarkMode,
  'shared-state': sharedStateBothWays,
  'agent-readonly': renameAndAskAgain,
  'human-in-the-loop': decideOnCard(
    'button[data-testid="time-picker-slot"]:enabled:has-text("Tomorrow 10:00 AM")',
    /10(:00)?\s*a\.?m|tomorrow|booked|scheduled|confirmed/i,
    'the agent carries on with the picked time',
  ),
  'governed-actions': decideOnCard(
    'button:text-is("Reject")',
    /\bnot\b|n['’]t\b|reject|declin|cancel/i,
    'the agent says it did not send the email',
  ),
  'stdcat-link': useComponent('a[target="_blank"][href*="docs.copilotkit.ai"]', opensNewTab('docs.copilotkit.ai')),
  'stdcat-pressable': useComponent('div[role="button"][data-a2ui-input]', opensNewTab('copilotkit.ai')),
  'stdcat-tooltip': useComponent('[data-a2ui-tooltip-trigger]', showTooltip),
  'stdcat-button': useComponent('button[data-a2ui-input]', copyAndPaste),
  'stdcat-text-field': useComponent('input[data-a2ui-input]', typeAndKeep),
  'stdcat-form': useComponent('form input[data-a2ui-input]', fillAndSubmit),
};
