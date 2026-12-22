# Findings: CopilotKit docs, OpenAI Agents (Python) + React

Open doc defects for https://docs.copilotkit.ai/openai-agents-python (React pages), found by following each page verbatim in this harness.

Stack: `@copilotkit/react-core` 1.93.1, `@copilotkit/runtime` 1.93.1 (npm latest, CI 2026-12-21), `@ag-ui/client` 1.0.6 (npm latest; the doc pins 1.0.2), Next.js 16.4.5, React 19.3.0 · `openai-agents` 0.28.0, `ag-ui-openai-agents` 0.2.0, FastAPI 0.165.2 · Node 26.7.0, npm 11, Python 3.13.15 · Microsoft Windows 11 Pro · docs snapshot 2026-12-09 (webmcp and inspector synced; no other drift). CI installs npm `latest` CopilotKit / AG-UI each run (`VERSIONS.md`).

## Dev blockers

### [A2UI](https://docs.copilotkit.ai/openai-agents-python/generative-ui/a2ui)

**#4** The surface never renders with the agent from the Dynamic Schema page's Code tab (the A2UI page itself gives no agent).
- **Doc:** "The middleware finds tool results that contain A2UI operations. It renders them as surfaces in the chat." The agent is the one in the Dynamic Schema Code tab (`a2ui_dynamic.py`, `ag_ui_a2ui_toolkit`), used as is.
- **Not tested:** the page's recommended default path, where a catalog on the provider injects the A2UI tool. Our runtime sets `injectA2UITool: false`, because the Dynamic Schema Code tab's agent brings its own `generate_a2ui`.
- **Error (CI run 47693613492):** `A2UI render error: Cannot read properties of undefined (reading 'map')`.
- **Likely cause (tested only against the library offline, not in a run):** `npm install zod` gives Zod 4 today (4.6.7), while `@a2ui/web_core` 0.15.0 is built on Zod 3 (3.25.76). Its `PayloadValidator` reads `error.errors`, which Zod 4 doesn't have (only `error.issues`), so a prop that fails validation (e.g. a `{ path }` binding where the schema says string) throws "Cannot read properties of undefined (reading 'map')". The same input with Zod 3 schemas gives a normal validation message, so the component would still be rejected. The catalog's props are also missing from the component schemas built from a Zod 4 catalog.

### [Dynamic Schema A2UI](https://docs.copilotkit.ai/openai-agents-python/generative-ui/a2ui/dynamic-schema)

**#5** Following the Code tab's OpenAI Agents agent (`a2ui_dynamic.py` with `ag_ui_a2ui_toolkit`), `generate_a2ui` runs and returns the surface, but it never renders.
- **Doc:** "The A2UI middleware intercepts the stream and renders cards progressively as data items arrive."
- **Error (CI run 47693613492):** `A2UI render error: Cannot read properties of undefined (reading 'map')` / `Unable to display this surface: Cannot read properties of undefined (reading 'map')`.
- **Likely cause (tested only against the library offline, not in a run):** the Zod 4 validation problem described in #4.

### [Fixed Schema A2UI](https://docs.copilotkit.ai/openai-agents-python/generative-ui/a2ui/fixed-schema)

**#30** The flight card renders empty: no airports, airline or price, only "Flight Details", "1-stop · economy", a blank TOTAL and "Book flight".
- **Doc:** "The flight card renders in the chat with the two airports, the airline, and the price." The prompt is the page's own.
- **Result (CI runs 50749123265, 51010979494 and 51022729899):** the agent says the flight is displayed above, and the card has none of the values.
- **Likely cause (tested only against the library offline, not in a run):** the Zod 4 / Zod 3 mismatch described in #4; with a Zod 4 props schema the binder doesn't resolve the `{ path }` bindings.

### [Render agent state in your app](https://docs.copilotkit.ai/openai-agents-python/shared-state/rendering-in-app)

**#31** The page is frontend only: nothing tells the OpenAI Agents agent how to add a task to the list.
- **Doc:** "Ask the agent to add a task called "Write the launch post". A new item appears in the canvas list." / "Every time the agent mutates its state, whether from a tool call, node transition, or streamed update, ..."
- **Result:** the page shows only `Canvas.tsx`, `page.tsx` and a `toggleItem` handler. No agent tool, state setup or OpenAI Agents code that writes `items`. The linked Shared State page's only tool, `set_notes`, writes `notes` for another demo, so the reader has to write the agent side themselves.

## Minor notes

- **#1** Render agent state in your app: `useAgent()` with no id and the provider default to the `default` agent, the quickstart registers `openai_agent`; add `agent="openai_agent"` to the provider.
- **#2** Headless Threads: `server.ts` registers the agent as `default` while the quickstart provider targets `openai_agent` (one-string rename); `agent` / `verifyAppSession` are never defined.
- **#6** Fixed Schema A2UI: the agent and `flight_schema.json` are in the Code tab; `demo_agents._common` and the agent server are only in the linked showcase repo (`src/demo_agents/_common.py`, `src/agent_server.py`), not on the page.
- **#7** Hashbrown: the agent and its prompt are in the Code tab; `demo_agents._common` is only in the linked showcase repo (`src/demo_agents/_common.py`), not on the page.
- **#24** JSON Render: the agent and its prompt are in the Code tab; `demo_agents._common` is only in the linked showcase repo (`src/demo_agents/_common.py`), not on the page.
- **#29** A2UI / Dynamic Schema: the `ag-ui-a2ui-toolkit` install the Code-tab agent imports is not on the page; it is only in the linked showcase repo's `requirements.txt`.
- **#8** `demo_agents._common` (`MODEL`, `chat_settings`) is imported on HITL, Sub-agents, Components as Tools, Frontend Tools and Fixed Schema A2UI; it is only in the linked showcase repo (`src/demo_agents/_common.py`), not on the pages.
- **#9** Shared State: step 1's agent lists `tools=[set_notes]`, defined only in step 2.
- **#12** Programmatic Control: `agent_server.py` uses `AGENTS` and `lifespan` without defining them.
- **#13** Reasoning / Reasoning Messages: the agent is in the Code tab (`reasoning.py`), but its `REASONING_MODEL` and `reasoning_settings` come from the unshown `demo_agents._common`.
- **#25** Slots: `CustomToolbar` and `CustomCopyButton` are never defined (the other custom slots are in the Code tab's `slot-wrappers.tsx` or inline).
- **#26** Markdown: the `.my-link` / `.my-heading` styles are never defined (harness style block added).
- **#27** Threads Drawer: the Intelligence runtime setup is not on the page, only on the linked Headless Threads page (`server.ts`); harness points `runtimeUrl` at it.
- **#15** Open Generative UI: `VISUALIZATION_DESIGN_SKILL` is not on the page, only in the linked showcase source (`demos/open-gen-ui/design-skill.ts`). Adopt from A2UI: `Airport` / `Arrow` renderers never shown. Surfaces: `Product` / `ProductRow` never defined.
- **#16** WebMCP: `searchOrders` and `deleteOrder` are never defined. Governed actions: no page/provider shown; the only agent is LangGraph Python (interrupt path).
- **#17** HITL overview steps 4–5 point to `useInterrupt`, whose page says "Use useHumanInTheLoop on this framework".
- **#18** Voice (level 4): `AGENT_URL` is a base URL on Voice (`${AGENT_URL}/voice`) but a full endpoint on the Quickstart's existing-agent route (fallback `…/agent`).
- **#19** Headless UI logs `[langgraph-python:headless-simple]` (wrong framework label).
- **#20** Chat controls: `analytics` undefined.
- **#32** Chat controls: with the `CopilotSidebar` open, the dev Inspector button covers its close (x) button until you drag it away.

## Standard catalog (Built-in Agent): the owner's share of the team split (2026-12-14)

The 10 per-component pages Code, Markdown, Math, ShimmerText, Link, Tooltip, Button, Pressable, Form and TextField (default-framework docs, `https://docs.copilotkit.ai/generative-ui/components/standard-catalog/<slug>`) run on a Built-in Agent hosted here (`frontend/app/api/copilotkit-builtin-catalog`, HARNESS), set up as the Components and surfaces page (Built-in Agent, React) shows.
- **Setup, Components and surfaces page (not one of the 10):** the install step `npm install @copilotkit/react-core @copilotkit/runtime @tanstack/ai @tanstack/ai-openai` fails today with `ETARGET No matching version found for @tanstack/ai@^1.14.0`: `@tanstack/ai-openai` 1.3.0 pulls `@tanstack/openai-base` 1.3.0, which needs an unpublished `@tanstack/ai` 1.14.0 (latest 1.13.1). One local run so far. Harness install: `"overrides": { "@tanstack/openai-base": "1.2.1" }` in `frontend/package.json` (HARNESS; JSON has no comments).
- **Setup, Components and surfaces page:** the runtime's `chat({...})` has no `threadId`; `@tanstack/ai` throws "chat() needs a threadId". Harness adds `threadId: input.threadId` (HARNESS, level 3).
- Tooltip lists slots only, no props table.
